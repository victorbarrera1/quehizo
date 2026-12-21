import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { git } from '../src/git.js';
import { guardar, listar, protegerSecretos } from '../src/puntos.js';
import { carpeta, escribirArchivos } from './ayuda.js';

test('el primer guardado activa git y crea el punto', () => {
  const c = carpeta({ 'index.html': '<h1>hola</h1>\n' });
  const r = guardar(c, 'inicio');
  assert.equal(r.creadoRepo, true);
  assert.equal(r.guardado, true);
  const puntos = listar(c);
  assert.equal(puntos.length, 1);
  assert.deepEqual([puntos[0].tipo, puntos[0].nombre, puntos[0].numero], ['punto', 'inicio', 1]);
});

test('sin cambios no crea un punto nuevo', () => {
  const c = carpeta({ 'a.txt': 'a\n' });
  guardar(c, 'uno');
  assert.equal(guardar(c, 'dos').guardado, false);
  assert.equal(listar(c).length, 1);
});

test('una carpeta vacía igual puede tener su primer punto', () => {
  const c = carpeta();
  assert.equal(guardar(c, 'vacía').guardado, true);
});

test('los puntos se listan del más nuevo al más viejo', () => {
  const c = carpeta({ 'a.txt': '1\n' });
  guardar(c, 'uno');
  escribirArchivos(c, { 'a.txt': '2\n' });
  guardar(c, 'dos');
  assert.deepEqual(
    listar(c).map((p) => p.nombre),
    ['dos', 'uno'],
  );
});

test('los commits que no son puntos se muestran como commit', () => {
  const c = carpeta({ 'a.txt': '1\n' });
  guardar(c, 'uno');
  escribirArchivos(c, { 'a.txt': '2\n' });
  git(c, ['commit', '-qam', 'feat: algo del agente']);
  assert.deepEqual(
    listar(c).map((p) => p.tipo),
    ['commit', 'punto'],
  );
});

test('protege .env y node_modules agregándolos a .gitignore una sola vez', () => {
  const c = carpeta({ '.env': 'CLAVE=1\n', 'node_modules/x/index.js': '', 'a.txt': '' });
  git(c, ['init', '-q']);
  assert.deepEqual(protegerSecretos(c), ['.env', 'node_modules/']);
  assert.deepEqual(protegerSecretos(c), []);
  assert.equal(readFileSync(join(c, '.gitignore'), 'utf8'), '.env\nnode_modules/\n');
  guardar(c, 'inicio');
  const guardados = git(c, ['ls-files']).split('\n');
  assert.ok(!guardados.includes('.env'));
  assert.ok(!guardados.some((f) => f.startsWith('node_modules')));
});

test('respeta un .gitignore que ya ignora .env', () => {
  const c = carpeta({ '.env': 'x\n', '.gitignore': '*.log\n/.env\n' });
  git(c, ['init', '-q']);
  assert.deepEqual(protegerSecretos(c), []);
});
