import { defineConfig } from "vite";

// Serve ../data (campus.json, <ID>.json, layout.json, images/) at the site root.
// host: true listens on the LAN too, so a phone on the same network can open dev and preview.
export default defineConfig({ publicDir: "../data", server: { host: true }, preview: { host: true } });
