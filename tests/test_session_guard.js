"use strict";
const assert = require("node:assert/strict");
const guard = require("../static/session-guard.js");

assert.equal(guard.decision(200), "preserve", "a successful /me probe must preserve the session");
assert.equal(guard.decision(401), "logout", "only an explicit /me 401 confirms an expired session");
assert.equal(guard.decision(503), "preserve", "upstream throttle/unavailability must preserve the session");
assert.equal(guard.decision(502), "preserve", "gateway failures must preserve the session");
assert.equal(guard.decision(null), "preserve", "network errors must preserve the session");
assert.equal(guard.decision(undefined), "preserve", "missing probe results must preserve the session");
process.stdout.write("session guard: 6/6 passed\\n");
