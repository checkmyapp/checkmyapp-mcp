// Builds the ChatGPT plugin ZIP from plugin.json, mcp.json and assets/.
//
// Two manifests from one source: plugin.json at the root is the directory's
// format (extensions.com.openai, what platform.openai.com/plugins reads);
// .agent-plugin/plugin.json is what ChatGPT's own «Upload plugin archive»
// requires (interface at the top, with capabilities) — checked by uploading
// the archive there, 2026-12-08. Same words in both.
//
// Each test case's prompt is also written into its description: the review form
// shows the description as «Scenario» and has no field for the prompt, and with
// it the address to look at would be lost (seen there 2026-12-16).
//
// Usage: node build.mjs <out.zip>
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? `${here}/../checkmyapp-chatgpt.zip`);
const manifest = JSON.parse(readFileSync(`${here}/plugin.json`, "utf8"));
const openai = manifest.extensions["com.openai"];
for (const kind of Object.values(openai.review.test_cases)) for (const c of kind) c.description = `${c.description}. Ask: “${c.prompt}”`;
const agent = {
  ...manifest,
  interface: { ...openai.interface, capabilities: ["Interactive", "Read", "Write"] },
  // Test cases at the plugin level need exactly one MCP server the archive declares.
  mcpServers: "./mcp.json",
};
const stage = mkdtempSync(join(tmpdir(), "checkmyapp-chatgpt-"));
mkdirSync(`${stage}/.agent-plugin`);
writeFileSync(`${stage}/plugin.json`, `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(`${stage}/.agent-plugin/plugin.json`, `${JSON.stringify(agent, null, 2)}\n`);
cpSync(`${here}/mcp.json`, `${stage}/mcp.json`);
cpSync(`${here}/assets`, `${stage}/assets`, { recursive: true });
rmSync(out, { force: true });
execFileSync("zip", ["-q", "-r", out, "plugin.json", "mcp.json", ".agent-plugin", "assets"], { cwd: stage });
rmSync(stage, { recursive: true, force: true });
console.log(`built ${out}`);
