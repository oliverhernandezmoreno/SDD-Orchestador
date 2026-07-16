# Autenticación de GitHub

Crea una GitHub App limitada al repositorio objetivo con lectura de metadata y
lectura/escritura de Contents y Pull requests. Instálala solo en ese
repositorio.

El adaptador MVP recibe actualmente un token mediante `GITHUB_TOKEN`. Provee un
installation token efímero desde un sidecar o gestor de secretos; no confirmes
la clave privada en Git. Configura `GITHUB_OWNER`, `GITHUB_REPOSITORY`,
`GITHUB_BASE_BRANCH` y, opcionalmente, `GITHUB_REVIEWERS`.

Protege la rama base y exige revisión humana. La automatización crea
documentación y el pull request, pero no fusiona cambios ni genera código
funcional.
