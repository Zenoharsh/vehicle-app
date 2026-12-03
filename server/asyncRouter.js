const express = require("express");

// Express 4 ignores errors thrown inside async handlers, which leaves the
// request hanging. This router forwards them to the error handler in server.js.
function asyncRouter() {
  const router = express.Router();
  for (const method of ["get", "post", "put", "delete"]) {
    const original = router[method].bind(router);
    router[method] = (path, ...handlers) =>
      original(
        path,
        ...handlers.map((handler) => (req, res, next) =>
          Promise.resolve(handler(req, res, next)).catch(next)
        )
      );
  }
  return router;
}

module.exports = asyncRouter;
