# Configuración Docker

Requiere Docker Engine con acceso funcional para crear, detener y eliminar
contenedores. Verifica:

```bash
docker version
docker ps -a
docker network ls
```

Para levantar dependencias locales:

```bash
docker compose up -d postgres redis
```

Para levantar toda la composición:

```bash
docker compose up --build
```

El servicio API de Compose aplica migraciones antes de iniciar. La imagen
multi-stage ejecuta como usuario `app`. Testcontainers usa puertos dinámicos y
Ryuk; no desactives el resource reaper ni ocultes fugas mediante cleanup manual.

Construcción certificable:

```bash
docker build -t sdd-orchestrator:pilot .
```
