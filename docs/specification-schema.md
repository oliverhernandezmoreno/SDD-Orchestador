# Specification schema

The versioned schema is implemented in
`src/domain/specification/generated-specification.schema.ts`. IDs use FR, AC,
BR, NFR, TS, TASK, RISK and Q prefixes. Semantic validation rejects duplicate
IDs, broken references, requirements without acceptance criteria or
traceability, criteria without tests, and issue-key mismatches. The validated
single JSON object is rendered into eleven controlled artifacts.
