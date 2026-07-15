# Distributed locking

Issue locks use `SET key token NX PX ttl`. Release and renewal are Lua
compare-and-delete/expire operations, so one owner cannot alter another owner's
lock. Orchestration renews every third of the TTL, clears the timer and releases
in `finally`. Redis Testcontainers verifies acquisition, exclusion, ownership,
expiry and renewal behavior.
