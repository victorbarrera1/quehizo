import { avisos, cambiosDesde, hayCambios } from './cambios.js';
import { esRepo, git, hayGit, raiz, tieneCommits } from './git.js';
import { guardar, listar } from './puntos.js';
import { c, confirmar, escribir } from './terminal.js';
import { haceCuanto } from './tiempo.js';
import { volverA } from './volver.js';

export const VERSION = '0.1.1';

const AYUDA = `quehizo: mira qué cambió el agente y vuelve atrás sin saber git.

Uso:
  quehizo guardar "antes del login"   crea un punto de guardado (como en un videojuego)
  quehizo                             explica qué cambió desde el último punto
  quehizo ver ARCHIVO                 muestra las líneas que cambiaron en un archivo
  quehizo lista                       lista los puntos de guardado
  quehizo volver [N]                  vuelve al punto N (1 = el último) sin perder nada

Opciones:
  -C, --carpeta RUTA   trabaja en otra carpeta (por defecto, la actual)
  -s, --si             no pregunta antes de volver
  -h, --ayuda          muestra esta ayuda
  -v, --version        muestra la versión

Úsalo así: guarda un punto, pídele algo al agente, mira qué hizo y decide si te quedas con el cambio.`;

const INSTALAR_GIT = `Necesitas git, el programa que guarda el historial de tus archivos.
  Windows: descárgalo de https://git-scm.com/download/win o escribe: winget install Git.Git
  Mac:     escribe en la terminal: xcode-select --install
  Linux:   sudo apt install git  (o el gestor de tu sistema)`;

function fechaDelPunto(carpeta) {
  const linea = git(carpeta, ['log', '-1', '--format=%ct%x09%s']).trim();
  const [fecha, ...asunto] = linea.split('\t');
  return { fecha: Number(fecha), asunto: asunto.join('\t').replace(/^punto: /, '') };
}

function lineasTexto(item) {
  if (item.lineas === null || item.lineas === undefined) return c.tenue(' (archivo binario o muy grande)');
  return c.tenue(` (${item.lineas} ${item.lineas === 1 ? 'línea' : 'líneas'})`);
}

function masMenos(item) {
  if (item.mas === null) return c.tenue(' (archivo binario)');
  return ` ${c.verde(`+${item.mas}`)} ${c.rojo(`−${item.menos}`)}`;
}

function plural(n, uno, varios) {
  return `${n} ${n === 1 ? uno : varios}`;
}

function ver(carpeta) {
  if (!esRepo(carpeta) || !tieneCommits(carpeta)) {
    escribir('Todavía no hay ningún punto de guardado en esta carpeta.');
    escribir(`Crea el primero antes de pedirle algo al agente: ${c.negrita('quehizo guardar "inicio"')}`);
    return 1;
  }
  const r = raiz(carpeta);
  const cambios = cambiosDesde(r);
  const { fecha, asunto } = fechaDelPunto(r);
  if (!hayCambios(cambios)) {
    escribir(c.verde(`✓ Nada cambió desde "${asunto}" (${haceCuanto(fecha)}).`));
    return 0;
  }
  escribir(c.negrita(`Desde "${asunto}" (${haceCuanto(fecha)}):`));
  escribir('');
  if (cambios.nuevos.length) {
    escribir(`  ${c.verde('+')} ${plural(cambios.nuevos.length, 'archivo nuevo', 'archivos nuevos')}`);
    for (const x of cambios.nuevos) escribir(`      ${x.ruta}${lineasTexto(x)}`);
  }
  if (cambios.cambiados.length) {
    escribir(`  ${c.amarillo('~')} ${plural(cambios.cambiados.length, 'archivo cambiado', 'archivos cambiados')}`);
    for (const x of cambios.cambiados) escribir(`      ${x.ruta}${masMenos(x)}`);
  }
  if (cambios.renombrados.length) {
    escribir(`  ${c.cian('→')} ${plural(cambios.renombrados.length, 'archivo movido o renombrado', 'archivos movidos o renombrados')}`);
    for (const x of cambios.renombrados) escribir(`      ${x.desde} → ${x.ruta}`);
  }
  if (cambios.borrados.length) {
    escribir(`  ${c.rojo('−')} ${plural(cambios.borrados.length, 'archivo borrado', 'archivos borrados')}`);
    for (const x of cambios.borrados) escribir(`      ${x.ruta}${lineasTexto(x)}`);
  }
  const lista = avisos(r, cambios);
  if (lista.length) {
    escribir('');
    for (const a of lista) escribir(`  ${c.amarillo('!')} ${a}`);
  }
  escribir('');
  escribir(c.tenue('¿Te gusta?  quehizo guardar "lo que hizo"   ·   ¿No?  quehizo volver   ·   Detalle: quehizo ver ARCHIVO'));
  return 0;
}

function verArchivo(carpeta, archivo) {
  if (!esRepo(carpeta) || !tieneCommits(carpeta)) return ver(carpeta);
  const salida = git(carpeta, ['diff', 'HEAD', '--no-color', '--', archivo]);
  if (!salida.trim()) {
    const nuevo = git(carpeta, ['ls-files', '--others', '--exclude-standard', '--', archivo]).trim();
    if (nuevo) {
      escribir(c.verde(`${archivo} es nuevo: todo su contenido lo agregó el agente.`));
      return 0;
    }
    escribir(`${archivo} no cambió desde el último punto.`);
    return 0;
  }
  escribir(c.tenue('Líneas con + se agregaron, líneas con − se quitaron.'));
  for (const linea of salida.split('\n')) {
    if (/^(diff --git|index |--- |\+\+\+ )/.test(linea)) continue;
    if (linea.startsWith('@@')) escribir(c.cian('···'));
    else if (linea.startsWith('+')) escribir(c.verde(linea));
    else if (linea.startsWith('-')) escribir(c.rojo(`−${linea.slice(1)}`));
    else escribir(c.tenue(linea));
  }
  return 0;
}

function comandoGuardar(carpeta, nombre) {
  const r = guardar(carpeta, nombre || `punto del ${new Date().toLocaleString('es-CL')}`);
  if (r.creadoRepo) escribir(`${c.cian('i')} Activé el historial (git) en esta carpeta. No sube nada a internet.`);
  if (r.identidad) escribir(`${c.cian('i')} Git pide un nombre para firmar los cambios: usé "quehizo" solo en esta carpeta.`);
  if (r.protegidos.length) {
    escribir(`${c.cian('i')} Agregué ${r.protegidos.join(', ')} a .gitignore para no guardar claves ni librerías descargadas.`);
  }
  if (!r.guardado) {
    escribir(c.verde('✓ No hay cambios desde el último punto: no hacía falta guardar.'));
    return 0;
  }
  escribir(c.verde(`✓ Guardado: "${r.nombre}"`));
  escribir(c.tenue('Ahora pídele algo al agente. Después escribe quehizo para ver qué cambió.'));
  return 0;
}

function comandoLista(carpeta) {
  const puntos = esRepo(carpeta) ? listar(raiz(carpeta)) : [];
  if (!puntos.length) {
    escribir('Todavía no hay puntos de guardado. Crea uno con: quehizo guardar "inicio"');
    return 1;
  }
  escribir(c.negrita('Puntos de guardado') + c.tenue('  (volver con: quehizo volver N)'));
  for (const p of puntos) {
    const etiqueta = p.tipo === 'punto' ? '' : c.tenue(p.tipo === 'respaldo' ? ' [respaldo]' : ' [commit]');
    escribir(`  ${c.negrita(String(p.numero).padStart(2))}. ${p.nombre}${etiqueta}  ${c.tenue(haceCuanto(p.fecha))}`);
  }
  return 0;
}

async function comandoVolver(carpeta, numero, opciones) {
  const puntos = esRepo(carpeta) ? listar(raiz(carpeta), 200) : [];
  if (!puntos.length) {
    escribir('No hay puntos de guardado a los que volver.');
    return 1;
  }
  const punto = puntos[(numero || 1) - 1];
  if (!punto) {
    escribir(c.rojo(`No existe el punto ${numero}. Mira la lista con: quehizo lista`));
    return 1;
  }
  const r = raiz(carpeta);
  const pendientes = cambiosDesde(r);
  if (punto.numero === 1 && !hayCambios(pendientes)) {
    escribir(c.verde(`✓ Ya estás en "${punto.nombre}". No hay nada que deshacer.`));
    return 0;
  }
  escribir(`Vas a volver a ${c.negrita(`"${punto.nombre}"`)} (${haceCuanto(punto.fecha)}).`);
  escribir(c.tenue('No se pierde nada: antes guardo un respaldo con cómo está todo ahora.'));
  if (!opciones.si && !(await confirmar('¿Seguimos?', { porDefecto: false }))) {
    escribir('No cambié nada.');
    return 0;
  }
  const resultado = volverA(r, punto);
  if (resultado.respaldo) escribir(`${c.cian('i')} Guardé un respaldo: aparece en quehizo lista como [respaldo].`);
  if (resultado.quitados.length) escribir(`  ${c.rojo('−')} Quité ${plural(resultado.quitados.length, 'archivo', 'archivos')} que no existían entonces: ${resultado.quitados.join(', ')}`);
  escribir(c.verde(`✓ Listo: la carpeta está como en "${punto.nombre}".`));
  return 0;
}

export function leerArgumentos(argv) {
  const o = { resto: [], carpeta: process.cwd() };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '-C' || a === '--carpeta') o.carpeta = argv[++i];
    else if (a === '-s' || a === '--si') o.si = true;
    else if (a === '-h' || a === '--ayuda' || a === '--help') o.ayuda = true;
    else if (a === '-v' || a === '--version') o.version = true;
    else o.resto.push(a);
  }
  return o;
}

export async function main(argv) {
  const o = leerArgumentos(argv);
  if (o.version) {
    escribir(VERSION);
    return 0;
  }
  if (o.ayuda) {
    escribir(AYUDA);
    return 0;
  }
  if (!hayGit()) {
    escribir(c.rojo('No encontré git.'));
    escribir(INSTALAR_GIT);
    return 1;
  }
  const [comando, ...resto] = o.resto;
  switch (comando) {
    case undefined:
      return ver(o.carpeta);
    case 'ver':
      return resto.length ? verArchivo(o.carpeta, resto.join(' ')) : ver(o.carpeta);
    case 'guardar':
      return comandoGuardar(o.carpeta, resto.join(' ').trim());
    case 'lista':
      return comandoLista(o.carpeta);
    case 'volver':
      return comandoVolver(o.carpeta, Number.parseInt(resto[0], 10) || 1, o);
    default:
      escribir(c.rojo(`No conozco el comando "${comando}".`));
      escribir(AYUDA);
      return 1;
  }
}
