# Componentes

| Componente             | Responsabilidad                                                      |
| ---------------------- | -------------------------------------------------------------------- |
| API NestJS             | Validar seguridad/entrada, aceptar webhook y exponer salud/consultas |
| Repositorios Prisma    | Persistir eventos, outbox, ejecuciones, especificaciones y auditoría |
| Dispatcher outbox      | Reclamar eventos pendientes y publicar jobs idempotentes             |
| BullMQ                 | Entrega asíncrona, retry y job IDs deterministas                     |
| Worker                 | Ejecutar el caso de uso y gestionar estados finales                  |
| Lock Redis             | Excluir procesamiento concurrente por historia                       |
| Adaptador Jira         | Leer contexto, comentar y transicionar historias                     |
| Evaluador DoR          | Determinar de forma reproducible si la historia está preparada       |
| Adaptador LLM          | Solicitar un JSON estructurado con datos no confiables acotados      |
| Validador/renderizador | Validar estructura/semántica y producir Markdown determinista        |
| Adaptador GitHub       | Reconciliar rama/PR y publicar documentación                         |
| Auditoría              | Registrar decisiones y efectos trazables                             |

La política de workflow reside en aplicación. Los detalles de protocolo y
persistencia permanecen en infraestructura.
