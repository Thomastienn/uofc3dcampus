// For tests: lets node import the modules written for vite (no extension on an import, `?url` files), which it cannot by itself,
// and stands in for the page they read as they load. Import this first, then the module with `await import()`.
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, context, next) {
    if (spec.endsWith("?url")) return { url: `data:text/javascript,export default ${encodeURIComponent(JSON.stringify(spec))}`, shortCircuit: true };
    try {
      return next(spec, context);
    } catch (e) {
      if (!spec.startsWith(".")) throw e;
      return next(`${spec}.ts`, context);
    }
  },
});

const el = () => ({ style: {}, dataset: {}, setAttribute() {}, append() {}, querySelector: el });
Object.assign(globalThis, {
  location: new URL("http://localhost/"),
  matchMedia: () => ({ matches: false }),
  document: { getElementById: el, createElement: el, addEventListener() {} },
  ProgressEvent: Event, // three's FileLoader makes one for each piece it reads
});
