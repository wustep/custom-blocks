import react from "@vitejs/plugin-react";
import { notionCustomBlock } from "@notionhq/custom-blocks/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
	root: fileURLToPath(new URL(".", import.meta.url)),
	plugins: [react(), notionCustomBlock()],
});
