import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Serve ../data (campus.json, <ID>.json, layout.json, images/) at the site root.
// --mode phone (npm run phone): self-signed https, as phones only share GPS with a secure page.
export default defineConfig(({ mode }) => ({ publicDir: "../data", plugins: [react(), mode === "phone" && basicSsl()] }));
