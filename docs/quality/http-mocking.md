# Simulación HTTP controlada

Las pruebas de integración de adaptadores usan `MockHttpServer`, un servidor
HTTP Node real ligado a un puerto efímero de loopback. Registra método, URL,
headers y cuerpo raw, y responde con estado, headers, JSON o demora definidos
por cada escenario.

Así se ejercitan serialización Axios, autenticación, timeouts, reintentos y
mapeo de errores sin sustituir las llamadas de los adaptadores por `vi.fn()`.
No debe exponerse fuera de la máquina de pruebas.
