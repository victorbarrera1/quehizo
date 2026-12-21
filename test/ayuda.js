// Utilidades para las pruebas: carpetas temporales con archivos.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BIN = fileURLToPath(new URL('../bin/quehizo.js', import.meta.url));

export function carpeta(archivos = {}) {
  const c = mkdtempSync(join(tmpdir(), 'quehizo-'));
  escribirArchivos(c, archivos);
  return c;
}

export function escribirArchivos(c, archivos) {
  for (const [ruta, texto] of Object.entries(archivos)) {
    mkdirSync(dirname(join(c, ruta)), { recursive: true });
    writeFileSync(join(c, ruta), texto);
  }
}

export function correr(c, args, entrada = '') {
  const r = spawnSync(process.execPath, [BIN, ...args], {
    cwd: c,
    input: entrada,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  return { codigo: r.status, salida: r.stdout + r.stderr };
}
