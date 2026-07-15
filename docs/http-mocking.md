# HTTP mocking

All adapter integration tests use `MockHttpServer`, a real local Node HTTP
server bound to an ephemeral loopback port. It records method, URL, headers and
raw request body and returns scenario-specific status, headers, JSON or delay.
This exercises Axios serialization, authentication, timeouts and mapping without
replacing adapter calls with `vi.fn()`.
