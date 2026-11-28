// Holds skills/ to the skills https://checkmyapp.dev serves: the same text its
// MCP server returns as prompts, listed at /skills/index.json and served at
// /skills/<name>/SKILL.md.
//
//   node .github/scripts/skills.mjs check   exit 1 when skills/ differs
//   node .github/scripts/skills.mjs sync    write the served text into skills/,
//                                           bump the plugin's patch version
//
// SKILLS_ORIGIN overrides the site (a local stack).

import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const ORIGIN = (process.env.SKILLS_ORIGIN ?? "https://checkmyapp.dev").replace(/\/+$/, "");
const NAME = /^[a-z][a-z0-9-]{0,63}$/;
const VERSIONED = [".claude-plugin/plugin.json", ".cursor-plugin/plugin.json"];
const MARKETPLACE = ".claude-plugin/marketplace.json";

async function get(path) {
  const res = await fetch(`${ORIGIN}${path}`, { headers: { "user-agent": "checkmyapp-mcp-skills-sync" } });
  if (!res.ok) throw new Error(`${ORIGIN}${path} answered ${res.status}`);
  return res;
}

// name → text, as the site serves it. A name is used as a folder name, so
// anything but a plain skill name is refused.
async function served() {
  const { skills } = await (await get("/skills/index.json")).json();
  if (!Array.isArray(skills) || skills.length === 0) throw new Error("/skills/index.json lists no skills");
  const out = new Map();
  for (const { name } of skills) {
    if (typeof name !== "string" || !NAME.test(name)) throw new Error(`not a skill name: ${JSON.stringify(name)}`);
    out.set(name, await (await get(`/skills/${name}/SKILL.md`)).text());
  }
  return out;
}

// name → text (null for a folder without SKILL.md), as skills/ holds it.
function held() {
  if (!existsSync("skills")) return new Map();
  return new Map(
    readdirSync("skills", { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => [d.name, existsSync(`skills/${d.name}/SKILL.md`) ? readFileSync(`skills/${d.name}/SKILL.md`, "utf8") : null]),
  );
}

function differences(want, have) {
  const out = [];
  for (const [name, text] of want) {
    if (!have.has(name)) out.push(`${name}: served at ${ORIGIN}/skills/${name}/SKILL.md, not in skills/`);
    else if (have.get(name) !== text) out.push(`${name}: skills/${name}/SKILL.md differs from ${ORIGIN}/skills/${name}/SKILL.md`);
  }
  for (const name of have.keys()) if (!want.has(name)) out.push(`${name}: in skills/, no longer served`);
  return out;
}

function output(key, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}<<EOF\n${value}\nEOF\n`);
}

function bumpPatch() {
  const plugin = JSON.parse(readFileSync(VERSIONED[0], "utf8"));
  const [major, minor, patch] = String(plugin.version).split(".").map(Number);
  const version = `${major}.${minor}.${patch + 1}`;
  for (const file of VERSIONED) {
    const json = JSON.parse(readFileSync(file, "utf8"));
    json.version = version;
    writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
  }
  const market = JSON.parse(readFileSync(MARKETPLACE, "utf8"));
  for (const p of market.plugins) if (p.name === plugin.name) p.version = version;
  writeFileSync(MARKETPLACE, `${JSON.stringify(market, null, 2)}\n`);
  return version;
}

const mode = process.argv[2];
const want = await served();
const found = differences(want, held());

if (mode === "check") {
  if (found.length) {
    console.error(`skills/ is not what ${ORIGIN} serves:\n- ${found.join("\n- ")}`);
    console.error("Edit the skills where they are served from; the daily sync brings skills/ to them.");
    process.exit(1);
  }
  console.log(`skills/ is what ${ORIGIN} serves: ${[...want.keys()].join(", ")}`);
} else if (mode === "sync") {
  output("changed", String(found.length > 0));
  if (found.length) {
    for (const name of held().keys()) if (!want.has(name)) rmSync(`skills/${name}`, { recursive: true });
    for (const [name, text] of want) {
      mkdirSync(`skills/${name}`, { recursive: true });
      writeFileSync(`skills/${name}/SKILL.md`, text);
    }
    output("version", bumpPatch());
    output("differences", found.map((d) => `- ${d}`).join("\n"));
  }
  console.log(found.length ? `synced:\n- ${found.join("\n- ")}` : `nothing to sync: skills/ is what ${ORIGIN} serves`);
} else {
  console.error("usage: node .github/scripts/skills.mjs check|sync");
  process.exit(2);
}
