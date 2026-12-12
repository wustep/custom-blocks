import { existsSync } from "node:fs"
import { execFileSync } from "node:child_process"

const args = existsSync("workers.json") ? [] : ["--name", "notion-block-collection"]
execFileSync("ntn", ["workers", "deploy", ...args], { stdio: "inherit" })
