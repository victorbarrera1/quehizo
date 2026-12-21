// Vuelve la carpeta a como estaba en un punto, sin perder nada:
// antes guarda un respaldo con el estado actual.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { cambiosDesde, hayCambios } from './cambios.js';
import { git } from './git.js';
import { PREFIJO, PREFIJO_RESPALDO } from './puntos.js';

export function volverA(carpeta, punto) {
  const resultado = { respaldo: false, restaurados: 0, quitados: [] };
  const pendientes = cambiosDesde(carpeta);
  if (hayCambios(pendientes)) {
    git(carpeta, ['add', '-A']);
    git(carpeta, ['commit', '-q', '--no-verify', '-m', `${PREFIJO_RESPALDO}antes de volver a: ${punto.nombre}`]);
    resultado.respaldo = true;
  }
  // Archivos que existen ahora pero no existían en el punto: se quitan.
  const agregados = git(carpeta, ['diff', '--name-only', '-z', '--diff-filter=A', punto.hash, 'HEAD'])
    .split('\0')
    .filter(Boolean);
  for (const ruta of agregados) {
    rmSync(join(carpeta, ruta), { force: true });
    resultado.quitados.push(ruta);
  }
  // Archivos del punto: vuelven a su contenido de entonces.
  git(carpeta, ['checkout', punto.hash, '--', '.']);
  git(carpeta, ['add', '-A']);
  const diferencia = git(carpeta, ['status', '--porcelain']).trim();
  resultado.restaurados = diferencia ? diferencia.split('\n').length : 0;
  if (diferencia) {
    git(carpeta, ['commit', '-q', '--no-verify', '-m', `${PREFIJO}volví a: ${punto.nombre}`]);
  }
  return resultado;
}
