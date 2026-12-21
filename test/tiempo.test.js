import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haceCuanto } from '../src/tiempo.js';

test('fechas relativas en español', () => {
  const ahora = 1_000_000;
  assert.equal(haceCuanto(ahora - 10, ahora), 'hace un momento');
  assert.equal(haceCuanto(ahora - 60, ahora), 'hace 1 minuto');
  assert.equal(haceCuanto(ahora - 600, ahora), 'hace 10 minutos');
  assert.equal(haceCuanto(ahora - 3600, ahora), 'hace 1 hora');
  assert.equal(haceCuanto(ahora - 86400 * 3, ahora), 'hace 3 días');
  assert.equal(haceCuanto(ahora - 86400 * 60, ahora), 'hace 2 meses');
});

test('una fecha en el futuro no da números negativos', () => {
  assert.equal(haceCuanto(2000, 1000), 'hace un momento');
});
