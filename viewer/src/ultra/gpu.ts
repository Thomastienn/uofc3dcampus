// Which GPU the browser draws with. On Windows and Linux a page cannot pick it, nor see that the computer has another one.

/** The GPU's name as the browser tells it; some browsers give a similar card's name, or none. */
export function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** A dedicated card, or a Mac's, which has no such setting. Not built-in ones under a like name: Radeon Graphics, RX Vega 8 to 11, Arc without a model number. */
const DEDICATED = /nvidia|geforce|apple|radeon(\(tm\))? (pro|vii|rx (?!vega (\d|1[01])\b))|\barc(\(tm\))? [ab]\d{3}/i;
/** Whether the GPU named can be expected to carry Ultra; a name that does not say counts as no. */
export const dedicated = (name: string) => DEDICATED.test(name);
