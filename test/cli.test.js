import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { carpeta, correr, escribirArchivos } from './ayuda.js';

test('ayuda y versión', () => {
  const c = carpeta();
  assert.match(correr(c, ['--ayuda']).salida, /quehizo guardar/);
  assert.match(correr(c, ['--version']).salida, /^\d+\.\d+\.\d+/);
  assert.equal(correr(c, ['volar']).codigo, 1);
});

test('sin puntos explica cómo empezar', () => {
  const c = carpeta({ 'a.txt': 'a\n' });
  const r = correr(c, []);
  assert.equal(r.codigo, 1);
  assert.match(r.salida, /quehizo guardar "inicio"/);
  assert.equal(correr(c, ['lista']).codigo, 1);
});

test('el ciclo completo: guardar, ver, ver archivo, lista y volver', () => {
  const c = carpeta({ 'index.html': '<h1>Hola</h1>\n', '.env': 'X=1\n' });
  const guardado = correr(c, ['guardar', 'antes del login']);
  assert.match(guardado.salida, /Activé el historial/);
  assert.match(guardado.salida, /Agregué \.env a \.gitignore/);
  assert.match(guardado.salida, /✓ Guardado: "antes del login"/);

  escribirArchivos(c, { 'index.html': '<h1>Hola</h1>\n<a>Entrar</a>\n', 'login.html': '<form></form>\n' });
  const visto = correr(c, []);
  assert.match(visto.salida, /Desde "antes del login"/);
  assert.match(visto.salida, /1 archivo nuevo\n\s+login\.html \(1 línea\)/);
  assert.match(visto.salida, /index\.html \+1 −0/);

  const detalle = correr(c, ['ver', 'index.html']);
  assert.match(detalle.salida, /^\+<a>Entrar<\/a>$/m);
  assert.match(correr(c, ['ver', 'login.html']).salida, /es nuevo/);

  const cancelado = correr(c, ['volver'], 'n\n');
  assert.match(cancelado.salida, /No cambié nada/);
  assert.ok(existsSync(join(c, 'login.html')));

  const vuelto = correr(c, ['volver', '--si']);
  assert.match(vuelto.salida, /Listo: la carpeta está como en "antes del login"/);
  assert.equal(existsSync(join(c, 'login.html')), false);
  assert.equal(readFileSync(join(c, 'index.html'), 'utf8'), '<h1>Hola</h1>\n');

  const lista = correr(c, ['lista']);
  assert.match(lista.salida, /\[respaldo\]/);
  assert.match(correr(c, []).salida, /Nada cambió/);
});

test('volver a un punto que no existe da error', () => {
  const c = carpeta({ 'a.txt': 'a\n' });
  correr(c, ['guardar', 'uno']);
  assert.equal(correr(c, ['volver', '9', '--si']).codigo, 1);
  assert.match(correr(c, ['volver', '--si']).salida, /Ya estás en "uno"/);
});
