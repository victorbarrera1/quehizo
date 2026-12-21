// Envoltorio pequeño sobre git para que el resto del código no tenga que
// saber cómo se llaman los comandos.
import { execFileSync } from 'node:child_process';

export class SinGit extends Error {}

export function git(carpeta, args, { permitirError = false } = {}) {
  try {
    return execFileSync('git', args, {
      cwd: carpeta,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    if (error.code === 'ENOENT') throw new SinGit('git no está instalado');
    if (permitirError) return null;
    throw error;
  }
}

export function hayGit() {
  try {
    execFileSync('git', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export function esRepo(carpeta) {
  const r = git(carpeta, ['rev-parse', '--show-toplevel'], { permitirError: true });
  return r !== null;
}

export function raiz(carpeta) {
  return git(carpeta, ['rev-parse', '--show-toplevel']).trim();
}

export function tieneCommits(carpeta) {
  return git(carpeta, ['rev-parse', '--verify', '-q', 'HEAD'], { permitirError: true }) !== null;
}

export function configurado(carpeta, clave) {
  const r = git(carpeta, ['config', clave], { permitirError: true });
  return r !== null && r.trim() !== '';
}
