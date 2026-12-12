import { readdirSync, existsSync } from "node:fs"
import { build } from "vite"

for (const dir of readdirSync("blocks")) {
  const root = "blocks/" + dir
  if (existsSync(root + "/index.html")) await build({ root })
}
