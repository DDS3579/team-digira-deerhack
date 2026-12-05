const Module = require("node:module");
const path = require("node:path");

const compiledSrcRoot = path.resolve(
  __dirname,
  "../../frontend/.next/integration-test/frontend/src",
);

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (typeof request === "string" && request.startsWith("@/")) {
    const mapped = path.join(compiledSrcRoot, request.slice(2));
    return origResolve.call(this, mapped, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};
