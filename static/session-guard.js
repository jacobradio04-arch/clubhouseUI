/* Pure session decision: only an explicit 401 from the /me probe may clear a session. */
(function (root) {
  "use strict";
  const guard = Object.freeze({
    decision(probeStatus) {
      return Number(probeStatus) === 401 ? "logout" : "preserve";
    }
  });
  if (typeof module !== "undefined" && module.exports) module.exports = guard;
  else root.CHSessionGuard = guard;
})(typeof window !== "undefined" ? window : globalThis);
