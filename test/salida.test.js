import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BIN = fileURLToPath(new URL('../bin/quehizo.js', import.meta.url));

test('termina sin error si quien lee la salida se cierra antes', async () => {
  const hijo = spawn(process.execPath, [BIN, '--ayuda'], { stdio: ['ignore', 'pipe', 'pipe'] });
  hijo.stdout.destroy();
  let errores = '';
  hijo.stderr.on('data', (d) => {
    errores += d;
  });
  const codigo = await new Promise((resolver) => hijo.on('close', resolver));
  assert.doesNotMatch(errores, /EPIPE/);
  assert.equal(codigo, 0);
});
