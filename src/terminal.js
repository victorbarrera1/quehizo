// Ayudas para escribir en la terminal y hacer preguntas.
// Funciona igual con un teclado (TTY) que con respuestas enviadas por tubería,
// lo que permite probar todo sin intervención humana.
import { createInterface } from 'node:readline';
import { readFileSync } from 'node:fs';

// Si quien lee la salida se cierra antes (por ejemplo al usar "| head -3"),
// terminamos en silencio en vez de mostrar un error largo.
process.stdout.on('error', (error) => {
  if (error.code === 'EPIPE') process.exit(0);
  throw error;
});

const usaColor = () =>
  process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb';

const pinta = (codigo) => (texto) => (usaColor() ? `\x1b[${codigo}m${texto}\x1b[0m` : String(texto));

export const c = {
  negrita: pinta('1'),
  tenue: pinta('2'),
  rojo: pinta('31'),
  verde: pinta('32'),
  amarillo: pinta('33'),
  azul: pinta('34'),
  cian: pinta('36'),
};

export function escribir(texto = '') {
  process.stdout.write(`${texto}\n`);
}

let pendientes = null;

function respuestasPorTuberia() {
  if (pendientes === null) {
    let todo = '';
    try {
      todo = readFileSync(0, 'utf8');
    } catch {
      todo = '';
    }
    pendientes = todo.split(/\r?\n/);
  }
  return pendientes;
}

/**
 * Hace una pregunta y devuelve la respuesta sin espacios sobrantes.
 * Sin teclado, toma la siguiente línea de la entrada y la muestra en pantalla
 * para que la transcripción se lea como una conversación.
 */
export async function preguntar(pregunta, { porDefecto = '' } = {}) {
  const sufijo = porDefecto ? c.tenue(` (${porDefecto})`) : '';
  const texto = `${c.cian('?')} ${pregunta}${sufijo} `;
  if (!process.stdin.isTTY) {
    const linea = (respuestasPorTuberia().shift() ?? '').trim();
    process.stdout.write(`${texto}${linea}\n`);
    return linea || porDefecto;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const respuesta = await new Promise((resolver) => rl.question(texto, resolver));
  rl.close();
  return respuesta.trim() || porDefecto;
}

/** Pregunta de sí o no. Acepta s, si, sí, y, yes. */
export async function confirmar(pregunta, { porDefecto = false } = {}) {
  const r = await preguntar(`${pregunta} ${c.tenue(porDefecto ? '[S/n]' : '[s/N]')}`);
  if (!r) return porDefecto;
  return /^(s|si|sí|y|yes)$/i.test(r);
}

/** Pregunta con opciones numeradas. Devuelve el índice elegido (desde 0). */
export async function elegir(pregunta, opciones) {
  escribir(`${c.cian('?')} ${pregunta}`);
  opciones.forEach((op, i) => escribir(`  ${c.negrita(String(i + 1))}. ${op}`));
  for (let intento = 0; intento < 5; intento += 1) {
    const r = await preguntar('Escribe el número:');
    const n = Number.parseInt(r, 10);
    if (n >= 1 && n <= opciones.length) return n - 1;
    escribir(c.amarillo(`  Escribe un número del 1 al ${opciones.length}.`));
  }
  return 0;
}

/** Pausa hasta que la persona presione Enter. */
export async function seguir(texto = 'Presiona Enter para seguir') {
  await preguntar(c.tenue(texto));
}
