// Explica qué cambió desde el último punto de guardado.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { git } from './git.js';

function contarLineas(ruta) {
  try {
    if (statSync(ruta).size > 5 * 1024 * 1024) return null;
    const contenido = readFileSync(ruta);
    if (contenido.includes(0)) return null;
    const texto = contenido.toString('utf8');
    if (!texto) return 0;
    return texto.split('\n').length - (texto.endsWith('\n') ? 1 : 0);
  } catch {
    return null;
  }
}

function separarZ(salida) {
  return salida.split('\0').filter(Boolean);
}

/**
 * Compara la carpeta con un commit (por defecto el último).
 * Devuelve { nuevos, cambiados, borrados, renombrados } con { ruta, mas, menos, lineas }.
 */
export function cambiosDesde(carpeta, desde = 'HEAD') {
  const resultado = { nuevos: [], cambiados: [], borrados: [], renombrados: [] };
  // Archivos que git todavía no conoce: son nuevos.
  const sinSeguir = separarZ(git(carpeta, ['ls-files', '--others', '--exclude-standard', '-z']));
  // Cambios en archivos que git ya conoce, con líneas agregadas y quitadas.
  const numstat = git(carpeta, ['diff', desde, '--numstat', '-z', '-M']);
  const estado = git(carpeta, ['diff', desde, '--name-status', '-z', '-M']);

  const lineas = new Map();
  const partesNum = numstat.split('\0');
  for (let i = 0; i < partesNum.length; i += 1) {
    const p = partesNum[i];
    if (!p) continue;
    const [mas, menos, ruta] = p.split('\t');
    if (ruta === '') {
      // renombre: las dos rutas vienen en las siguientes posiciones
      const destino = partesNum[i + 2];
      lineas.set(destino, { mas, menos });
      i += 2;
    } else {
      lineas.set(ruta, { mas, menos });
    }
  }
  const numero = (v) => (v === '-' || v === undefined ? null : Number(v));

  const partes = separarZ(estado);
  for (let i = 0; i < partes.length; i += 1) {
    const letra = partes[i][0];
    if (letra === 'R' || letra === 'C') {
      const origen = partes[i + 1];
      const destino = partes[i + 2];
      i += 2;
      const l = lineas.get(destino) || {};
      resultado.renombrados.push({ ruta: destino, desde: origen, mas: numero(l.mas), menos: numero(l.menos) });
      continue;
    }
    const ruta = partes[i + 1];
    i += 1;
    const l = lineas.get(ruta) || {};
    if (letra === 'A') resultado.nuevos.push({ ruta, lineas: numero(l.mas) });
    else if (letra === 'D') resultado.borrados.push({ ruta, lineas: numero(l.menos) });
    else resultado.cambiados.push({ ruta, mas: numero(l.mas), menos: numero(l.menos) });
  }
  for (const ruta of sinSeguir) resultado.nuevos.push({ ruta, lineas: contarLineas(join(carpeta, ruta)) });
  for (const lista of Object.values(resultado)) lista.sort((a, b) => a.ruta.localeCompare(b.ruta));
  return resultado;
}

function leerJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

function dependencias(pkg) {
  if (!pkg) return new Set();
  return new Set([...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.devDependencies || {})]);
}

/** Avisos sobre cambios que merecen una segunda mirada. */
export function avisos(carpeta, cambios, desde = 'HEAD') {
  const lista = [];
  const todos = [...cambios.nuevos, ...cambios.cambiados, ...cambios.renombrados];
  const tocado = (nombre) => todos.some((c) => c.ruta === nombre || c.ruta.endsWith(`/${nombre}`));

  if (tocado('package.json')) {
    const antes = leerJson(git(carpeta, ['show', `${desde}:package.json`], { permitirError: true }) || '');
    let ahora = null;
    try {
      ahora = leerJson(readFileSync(join(carpeta, 'package.json'), 'utf8'));
    } catch {
      ahora = null;
    }
    const nuevas = [...dependencias(ahora)].filter((d) => !dependencias(antes).has(d));
    if (nuevas.length) {
      lista.push(`Agregó librerías nuevas en package.json: ${nuevas.join(', ')}. Pregúntale para qué sirve cada una.`);
    } else {
      lista.push('Cambió package.json: revisa que los comandos sigan siendo los que conoces.');
    }
  }
  for (const archivo of ['requirements.txt', 'pyproject.toml']) {
    if (tocado(archivo)) lista.push(`Cambió ${archivo}: puede haber agregado librerías de Python.`);
  }
  if (todos.some((c) => /(^|\/)\.env(\.|$)/.test(c.ruta))) {
    lista.push('Tocó un archivo .env: ahí suelen ir claves. Confirma que no lo vas a subir a internet.');
  }
  if (cambios.borrados.length >= 3) {
    lista.push(`Borró ${cambios.borrados.length} archivos. Si no se lo pediste, vuelve atrás con: quehizo volver`);
  }
  const grandes = cambios.cambiados.filter((c) => (c.menos || 0) >= 100);
  for (const g of grandes) lista.push(`Quitó ${g.menos} líneas de ${g.ruta}. Revisa que no haya borrado algo tuyo.`);
  return lista;
}

export function hayCambios(cambios) {
  return Object.values(cambios).some((lista) => lista.length > 0);
}
