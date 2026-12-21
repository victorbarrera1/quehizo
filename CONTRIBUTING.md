# Cómo contribuir a quehizo

Gracias por ayudar. quehizo explica en español simple qué cambió un agente de código y permite volver atrás sin saber git.

La contribución más valiosa es contarnos **dónde se confundió alguien que recién empieza**: un texto que no se entendió, un paso que faltó o un error que no supo resolver. Abre un issue con lo que pasó.

## Preparar el entorno

Necesitas Node 20 o más nuevo.

```bash
git clone https://github.com/victorbarrera1/quehizo
cd quehizo
npm test
node bin/quehizo.js --ayuda
```

No hay dependencias que instalar: solo la biblioteca estándar de Node.

## Ramas

El proyecto usa git flow:

- `main` guarda solo versiones publicadas, cada una con su tag (`v0.1.0`).
- `develop` es donde se junta el trabajo.
- El trabajo nuevo va en `feature/<nombre-corto>` desde `develop`, y el pull request apunta a `develop`.
- Las correcciones van en `fix/<nombre-corto>`.
- Las versiones se preparan en `release/<versión>`, se unen a `main` con su tag y vuelven a `develop`.

Las uniones usan `git merge --no-ff` para que cada rama quede visible en el historial.

## Commits

Commits pequeños, un tema por commit, con el formato `tipo(ámbito): descripción` en español. Por ejemplo: `fix(cli): acepta la opción --ayuda en cualquier posición`. Tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`. Cada commit deja las pruebas pasando.

## Reglas del código y de los textos

- Sin dependencias en tiempo de ejecución.
- Todo texto que vea la persona va en español simple. Si usas una palabra técnica, explícala la primera vez.
- Cada función nueva lleva su prueba en `test/`.

## Antes de abrir un pull request

```bash
npm test
```

Si cambias lo que muestra la terminal, vuelve a generar la demo con `pip install pillow && python scripts/demo_gif.py`.
