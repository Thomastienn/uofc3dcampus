// A worker of load.js: fetches a zipped part and sends back its bytes, so that unpacking does not hold up the page.
onmessage = async ({ data: url }) => {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    postMessage({ b }, [b]);
  } catch (e) {
    postMessage({ error: String(e?.message ?? e) });
  }
};
