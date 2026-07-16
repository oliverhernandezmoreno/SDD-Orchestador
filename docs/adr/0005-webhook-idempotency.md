# ADR 0005: Idempotencia del webhook

**Estado:** aceptada.

IDs externos únicos, IDs BullMQ deterministas y un lock por historia con token
de propiedad protegen respectivamente la recepción, la entrega y la
concurrencia. El hash normalizado permite detectar entradas sin cambios.
