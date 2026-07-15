# Troubleshooting

- Startup Zod error: populate the named environment variable.
- Webhook 401: verify exact raw bytes, Unix-second timestamp and secret.
- Duplicate response: expected idempotency; inspect the original execution.
- Transition unavailable: add/permit a transition whose destination equals the
  configured status.
- Job stalled: inspect Redis health and lock TTL; workers renew/release only
  their own token.
- Branch conflict: preserve human changes and choose a new managed version.
