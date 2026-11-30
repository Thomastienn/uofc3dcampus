import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Serve ../data (campus.json, <ID>.json, layout.json, images/) at the site root.
export default defineConfig({ publicDir: "../data", plugins: [react()] });
