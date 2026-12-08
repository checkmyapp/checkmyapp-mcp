// Builds the ChatGPT plugin ZIP from plugin.json, mcp.json and assets/.
//
// Two manifests from one source: plugin.json at the root is the directory's
// format (extensions.com.openai, what platform.openai.com/plugins reads);
// .agent-plugin/plugin.json is what ChatGPT's own «Upload plugin archive»
// requires (interface at the top, with capabilities) — checked by uploading
// the archive there, 2026-12-08. Same words in both.
//
// Usage: node build.mjs <out.zip>
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? `${here}/../checkmyapp-chatgpt.zip`);
const manifest = JSON.parse(readFileSync(`${here}/plugin.json`, "utf8"));
const openai = manifest.extensions["com.openai"];
const agent = {
  ...manifest,
  interface: { ...openai.interface, capabilities: ["Interactive", "Read", "Write"] },
  // Test cases at the plugin level need exactly one MCP server the archive declares.
  mcpServers: "./mcp.json",
};
mkdirSync(`${here}/.agent-plugin`, { recursive: true });
writeFileSync(`${here}/.agent-plugin/plugin.json`, `${JSON.stringify(agent, null, 2)}\n`);
rmSync(out, { force: true });
execFileSync("zip", ["-q", "-r", out, "plugin.json", "mcp.json", ".agent-plugin", "assets"], { cwd: here });
console.log(`built ${out}`);
