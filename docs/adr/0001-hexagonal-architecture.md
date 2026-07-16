# ADR 0001: Arquitectura hexagonal

**Estado:** aceptada.

La política de dominio y aplicación depende de puertos. NestJS, Prisma y los
protocolos remotos permanecen como adaptadores. Esto permite pruebas
deterministas y sustituir proveedores sin cambiar el núcleo del negocio.
