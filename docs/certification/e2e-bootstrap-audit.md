# Auditoría del bootstrap E2E

Fecha: 16 de julio de 2026.

## Alcance y entorno

La auditoría se limitó al arranque del PostgreSQL Testcontainer, migración
Prisma, propagación del entorno y teardown determinista de la suite E2E. No se
modificó comportamiento de negocio ni arquitectura productiva.

- Node.js 22.22.3 y npm 10.9.8.
- Docker Engine 29.6.1, API 1.55.
- Prisma y Prisma Client 6.19.3.
- Testcontainers 11.14.0.
- Imagen `postgres:16-alpine`.

Antes del baseline no había contenedores Docker y solo existían las redes
`bridge`, `host` y `none`.

## Baseline

El baseline obligatorio no reprodujo el `P1001` histórico:

- `npm run test:integration`: 28/28, exit code 0.
- `npm run test:e2e`: 15/15, exit code 0.

Por tanto, no es correcto atribuir aquel fallo a una causa única demostrada. La
auditoría sí encontró dos fragilidades:

1. PostgreSQL se consideraba listo únicamente por un mensaje del log. Eso prueba
   inicio del proceso, pero no una conexión SQL desde Prisma.
2. Las migraciones se lanzaban con `npx`, una resolución menos determinista que
   el binario Prisma local del repositorio.

La ventana es observable: después de que Testcontainers devolviera el
contenedor, el `SELECT 1` real necesitó tres intentos y entre 392 y 414 ms. Esto
respalda una hipótesis de carrera de inicio, pero no demuestra la causa exacta
del `P1001` histórico.

## Hardening aplicado

`startPostgres()` inicia el contenedor y devuelve host, puerto mapeado, base de
datos, URL e ID. El llamador publica esa `DATABASE_URL` exacta antes de cualquier
operación Prisma.

`preparePostgres()`:

1. Crea un Prisma Client temporal contra la URL mapeada.
2. Ejecuta `SELECT 1` con retry acotado a 15 segundos y backoff máximo de 500 ms.
3. Desconecta el cliente de readiness.
4. Ejecuta `node_modules/.bin/prisma migrate deploy` con `DATABASE_URL`
   explícita y el directorio del repositorio.

Es una comprobación SQL activa, no un sleep arbitrario. Un timeout o fallo de
migración aborta el bootstrap y conserva el error original. El diagnóstico solo
expone host, puerto dinámico, base de datos, ID truncado, intentos, duración y
comando local de migración.

El E2E registra únicamente las variables que modifica y restaura sus valores
originales. El cleanup se intenta en orden inverso para NestJS, mock HTTP, Redis
y PostgreSQL. Todos los pasos se ejecutan incluso si uno falla; al final se
agregan los errores.

## Evidencia observada

| Ejecución               | Puerto | Intentos SQL | Tiempo hasta SQL | Resultado |
| ----------------------- | -----: | -----------: | ---------------: | --------- |
| Workflow enfocado       |  32835 |            3 |           414 ms | 4/4       |
| Validación E2E completa |  32838 |            3 |           412 ms | 15/15     |
| Certificación limpia    |  32843 |            3 |           392 ms | 15/15     |

Todas las migraciones usaron Prisma local. Ryuk permaneció habilitado y se
eliminó autónomamente en aproximadamente 7,25 segundos; no hubo limpieza manual.
El inventario final tuvo cero contenedores y solo las redes estándar. Vitest
salió naturalmente, sin `--forceExit` ni `process.exit()`. El cierre NestJS
terminó worker, queue, Redis y conexiones Prisma.

## Conclusión

La secuencia reproducible es:

```text
contenedor iniciado -> URL mapeada publicada -> SQL disponible
-> migraciones aplicadas -> bootstrap NestJS -> tests -> teardown inverso
```

El entorno actual no reproduce `P1001`; todos los workflows terminaron sin
residuos Docker ni handles abiertos.
