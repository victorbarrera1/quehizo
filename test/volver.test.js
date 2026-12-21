import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { cambiosDesde, hayCambios } from '../src/cambios.js';
import { guardar, listar } from '../src/puntos.js';
import { volverA } from '../src/volver.js';
import { carpeta, escribirArchivos } from './ayuda.js';

test('vuelve al punto: restaura, quita lo nuevo y recupera lo borrado', () => {
  const c = carpeta({ 'a.txt': 'original\n', 'b.txt': 'b\n' });
  guardar(c, 'inicio');
  escribirArchivos(c, { 'a.txt': 'cambiado\n', 'nuevo.txt': 'n\n' });
  rmSync(join(c, 'b.txt'));
  const r = volverA(c, listar(c)[0]);
  assert.equal(r.respaldo, true);
  assert.equal(readFileSync(join(c, 'a.txt'), 'utf8'), 'original\n');
  assert.equal(existsSync(join(c, 'nuevo.txt')), false);
  assert.equal(readFileSync(join(c, 'b.txt'), 'utf8'), 'b\n');
  assert.equal(hayCambios(cambiosDesde(c)), false);
});

test('no se pierde nada: el respaldo permite deshacer el volver', () => {
  const c = carpeta({ 'a.txt': 'original\n' });
  guardar(c, 'inicio');
  escribirArchivos(c, { 'a.txt': 'trabajo del agente\n' });
  volverA(c, listar(c)[0]);
  const respaldo = listar(c).find((p) => p.tipo === 'respaldo');
  assert.ok(respaldo);
  volverA(c, respaldo);
  assert.equal(readFileSync(join(c, 'a.txt'), 'utf8'), 'trabajo del agente\n');
});

test('puede volver a un punto más viejo', () => {
  const c = carpeta({ 'a.txt': '1\n' });
  guardar(c, 'uno');
  escribirArchivos(c, { 'a.txt': '2\n', 'b.txt': 'b\n' });
  guardar(c, 'dos');
  escribirArchivos(c, { 'a.txt': '3\n' });
  guardar(c, 'tres');
  const uno = listar(c).find((p) => p.nombre === 'uno');
  const r = volverA(c, uno);
  assert.equal(r.respaldo, false, 'no había cambios sin guardar');
  assert.deepEqual(r.quitados, ['b.txt']);
  assert.equal(readFileSync(join(c, 'a.txt'), 'utf8'), '1\n');
  assert.equal(listar(c)[0].nombre, 'volví a: uno');
});
