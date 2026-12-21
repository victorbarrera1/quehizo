import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { avisos, cambiosDesde, hayCambios } from '../src/cambios.js';
import { git } from '../src/git.js';
import { guardar } from '../src/puntos.js';
import { carpeta, escribirArchivos } from './ayuda.js';

function preparado(archivos) {
  const c = carpeta(archivos);
  guardar(c, 'inicio');
  return c;
}

test('sin cambios no hay nada que mostrar', () => {
  const c = preparado({ 'a.txt': 'a\n' });
  assert.equal(hayCambios(cambiosDesde(c)), false);
});

test('reconoce archivos nuevos, cambiados y borrados con sus líneas', () => {
  const c = preparado({ 'a.txt': 'uno\ndos\n', 'b.txt': 'b\n', 'c.txt': '1\n2\n3\n' });
  escribirArchivos(c, { 'a.txt': 'uno\ndos\ntres\n', 'nuevo/n.txt': 'x\ny\n' });
  rmSync(join(c, 'c.txt'));
  const r = cambiosDesde(c);
  assert.deepEqual(r.nuevos, [{ ruta: 'nuevo/n.txt', lineas: 2 }]);
  assert.deepEqual(r.cambiados, [{ ruta: 'a.txt', mas: 1, menos: 0 }]);
  assert.deepEqual(r.borrados, [{ ruta: 'c.txt', lineas: 3 }]);
});

test('un archivo nuevo ya agregado a git también cuenta como nuevo', () => {
  const c = preparado({ 'a.txt': 'a\n' });
  escribirArchivos(c, { 'b.txt': 'b\n' });
  git(c, ['add', 'b.txt']);
  assert.deepEqual(cambiosDesde(c).nuevos, [{ ruta: 'b.txt', lineas: 1 }]);
});

test('reconoce un archivo movido', () => {
  const c = preparado({ 'viejo.txt': 'línea\n'.repeat(20) });
  git(c, ['mv', 'viejo.txt', 'nuevo.txt']);
  const r = cambiosDesde(c);
  assert.equal(r.renombrados.length, 1);
  assert.equal(r.renombrados[0].desde, 'viejo.txt');
  assert.equal(r.renombrados[0].ruta, 'nuevo.txt');
});

test('los archivos binarios no rompen el conteo', () => {
  const c = preparado({ 'a.txt': 'a\n' });
  writeFileSync(join(c, 'foto.png'), Buffer.from([137, 80, 78, 71, 0, 0, 1]));
  assert.deepEqual(cambiosDesde(c).nuevos, [{ ruta: 'foto.png', lineas: null }]);
});

test('avisa librerías nuevas en package.json', () => {
  const c = preparado({ 'package.json': '{"dependencies":{"vite":"^6"}}' });
  escribirArchivos(c, { 'package.json': '{"dependencies":{"vite":"^6","express":"^5"}}' });
  const lista = avisos(c, cambiosDesde(c));
  assert.match(lista.join('\n'), /librerías nuevas en package\.json: express/);
});

test('avisa .env, muchos archivos borrados y muchas líneas quitadas', () => {
  const c = preparado({
    'a.txt': 'x\n'.repeat(150),
    'b.txt': 'b\n',
    'c.txt': 'c\n',
    'd.txt': 'd\n',
    '.gitignore': 'nada\n',
  });
  rmSync(join(c, 'b.txt'));
  rmSync(join(c, 'c.txt'));
  rmSync(join(c, 'd.txt'));
  escribirArchivos(c, { 'a.txt': 'x\n', '.env.local': 'CLAVE=1\n' });
  const texto = avisos(c, cambiosDesde(c)).join('\n');
  assert.match(texto, /\.env/);
  assert.match(texto, /Borró 3 archivos/);
  assert.match(texto, /Quitó 149 líneas de a\.txt/);
});
