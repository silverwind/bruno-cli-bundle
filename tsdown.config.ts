import {createRequire} from "node:module";
import {dirname} from "node:path";
import {nodeCli} from "tsdown-config-silverwind";

const cliRequire = createRequire(import.meta.resolve("@usebruno/cli/package.json"));
const requestsPath = cliRequire.resolve("@usebruno/requests/package.json");
const jsRequire = createRequire(cliRequire.resolve("@usebruno/js/package.json"));
const sandboxLibs = Object.keys(jsRequire("./package.json").dependencies).filter((name) => !/^(@|path$|quickjs-)/.test(name));
const quickjsPkg = createRequire(requestsPath).resolve("quickjs-emscripten/package.json");
const wasmPath = createRequire(quickjsPkg).resolve("@jitl/quickjs-wasmfile-release-sync/wasm");
const outputOptions = {keepNames: true}; // bruno looks up functions and classes by name

export default [nodeCli({
  url: import.meta.url,
  shims: true,
  alias: {
    // not hoisted to top-level node_modules, so resolve it via @usebruno/cli's copy
    "@usebruno/requests": dirname(requestsPath),
  },
  copy: [wasmPath],
  outputOptions,
  inputOptions: {
    // suppress warnings about eval() in @usebruno/requests
    onLog(level, log, defaultHandler) {
      if (log.code === "EVAL") return;
      defaultHandler(level, log);
    },
  },
}), nodeCli({
  // developer sandbox resolves these from disk at runtime
  url: import.meta.url,
  entry: Object.fromEntries(sandboxLibs.map((name) => [`${name}/index`, jsRequire.resolve(name)])),
  outDir: "dist/node_modules",
  format: "cjs",
  outExtensions: () => ({js: ".js"}),
  checks: {legacyCjs: false},
  outputOptions,
})];
