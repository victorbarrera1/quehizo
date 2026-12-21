// Puntos de guardado: commits de git con nombres simples.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { configurado, esRepo, git, raiz, tieneCommits } from './git.js';

export const PREFIJO = 'punto: ';
export const PREFIJO_RESPALDO = 'respaldo: ';

/** Agrega a .gitignore lo que nunca debería guardarse. Devuelve lo agregado. */
export function protegerSecretos(carpeta) {
  const agregados = [];
  const ignorar = join(carpeta, '.gitignore');
  const actual = existsSync(ignorar) ? readFileSync(ignorar, 'utf8') : '';
  const lineas = new Set(actual.split(/\r?\n/).map((l) => l.trim()));
  const candidatos = [
    ['.env', existsSync(join(carpeta, '.env'))],
    ['node_modules/', existsSync(join(carpeta, 'node_modules'))],
    ['.venv/', existsSync(join(carpeta, '.venv'))],
  ];
  for (const [patron, existe] of candidatos) {
    if (!existe) continue;
    const sinBarra = patron.replace(/\/$/, '');
    if (lineas.has(patron) || lineas.has(sinBarra) || lineas.has(`/${sinBarra}`)) continue;
    const ignorado = git(carpeta, ['check-ignore', '-q', sinBarra], { permitirError: true }) !== null;
    if (ignorado) continue;
    agregados.push(patron);
  }
  if (agregados.length) {
    const separador = actual && !actual.endsWith('\n') ? '\n' : '';
    appendFileSync(ignorar, `${separador}${agregados.join('\n')}\n`, 'utf8');
  }
  return agregados;
}

/**
 * Guarda el estado actual de la carpeta.
 * Devuelve { creadoRepo, identidad, protegidos, guardado, nombre }.
 */
export function guardar(carpeta, nombre) {
  const resultado = { creadoRepo: false, identidad: false, protegidos: [], guardado: false, nombre };
  if (!esRepo(carpeta)) {
    git(carpeta, ['init', '-q']);
    resultado.creadoRepo = true;
  }
  const r = raiz(carpeta);
  if (!configurado(r, 'user.email') || !configurado(r, 'user.name')) {
    git(r, ['config', 'user.name', 'quehizo']);
    git(r, ['config', 'user.email', 'quehizo@localhost']);
    resultado.identidad = true;
  }
  resultado.protegidos = protegerSecretos(r);
  git(r, ['add', '-A']);
  const pendiente = git(r, ['status', '--porcelain']).trim();
  if (!pendiente && tieneCommits(r)) return resultado;
  git(r, ['commit', '-q', '--allow-empty', '--no-verify', '-m', `${PREFIJO}${nombre}`]);
  resultado.guardado = true;
  return resultado;
}

/** Lista de puntos y commits, del más nuevo al más viejo. */
export function listar(carpeta, limite = 30) {
  if (!esRepo(carpeta) || !tieneCommits(carpeta)) return [];
  const salida = git(carpeta, ['log', `-${limite}`, '--format=%H%x09%ct%x09%s']).trim();
  if (!salida) return [];
  return salida.split('\n').map((linea, i) => {
    const [hash, fecha, ...asunto] = linea.split('\t');
    const texto = asunto.join('\t');
    let tipo = 'commit';
    let nombre = texto;
    if (texto.startsWith(PREFIJO)) {
      tipo = 'punto';
      nombre = texto.slice(PREFIJO.length);
    } else if (texto.startsWith(PREFIJO_RESPALDO)) {
      tipo = 'respaldo';
      nombre = texto.slice(PREFIJO_RESPALDO.length);
    }
    return { numero: i + 1, hash, fecha: Number(fecha), tipo, nombre };
  });
}
