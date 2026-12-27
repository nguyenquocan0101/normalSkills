#!/usr/bin/env node
/**
 * normalSkills installer.
 *
 *   normalskills install --target <host>[,<host>...] --scope project|global [--dry-run]
 *
 * One copy of every skill lives in this repo. Each target gets it where that host actually
 * loads skills (bin/hosts.js), rewritten at install time for what the host supports
 * (bin/transform.js): role-based subagents run inline where the host has none, process skills
 * become explicit-invocation only by the host's own switch, the always-on rule lands in the
 * host's own rules file, and Antigravity's 24 KB SKILL.md cap is checked before copying.
 *
 * Antigravity (agy, the IDE) keeps the plugin layout: one folder, identical to this repo, so
 * every relative link resolves and uninstalling is deleting it.
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const ui = require("./ui");
const { HOSTS, resolveTarget } = require("./hosts");
const T = require("./transform");

const SRC = path.resolve(__dirname, "..");
const ALL_SKILLS = fs
  .readdirSync(path.join(SRC, "skills"), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();
// Every skill is named n-<name>; earlier releases used the bare <name>. On upgrade, the files this
// tool wrote under <name>/ are removed so a host does not load both copies (planTarget, apply).
const NAME_PREFIX = "n-";
const PROFILE = JSON.parse(fs.readFileSync(path.join(SRC, "install-profile.json"), "utf8"));
const RULE_SRC = path.join(SRC, "rules", "core.md");

// ---------------------------------------------------------------- arguments

const fail = (msg) => {
  ui.showCursor();
  console.error(`\n  ${ui.c.red(ui.G.fail)} normalSkills: ${msg}\n`);
  process.exit(1);
};

function parseArgs(argv) {
  const opts = {
    command: "install",
    targets: [],
    scope: null,
    dest: null,
    home: null,
    skills: null,
    dryRun: false,
    force: false,
    strict: false,
    rules: true,
    hooks: true,
    python: null,
    anim: true,
  };
  const rest = [];
  const value = (i, flag) => {
    if (i >= argv.length || argv[i].startsWith("-")) fail(`${flag} needs a value`);
    return argv[i];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (["install", "uninstall", "list", "help"].includes(a)) opts.command = a;
    else if (a === "--target" || a === "-t" || a === "--host") opts.targets.push(...value(++i, a).split(","));
    else if (a === "--scope") opts.scope = value(++i, a);
    else if (a === "--global" || a === "-g") opts.scope = "global";
    else if (a === "--dest") opts.dest = value(++i, a);
    else if (a === "--home") opts.home = value(++i, a);
    else if (a === "--skills") opts.skills = value(++i, a).split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--dry-run" || a === "-n") opts.dryRun = true;
    else if (a === "--force" || a === "-f") opts.force = true;
    else if (a === "--strict") opts.strict = true;
    else if (a === "--no-rules") opts.rules = false;
    else if (a === "--no-hooks") opts.hooks = false;
    else if (a === "--python") opts.python = value(++i, a);
    else if (a === "--no-anim") opts.anim = false;
    else if (a === "--verbose" || a === "-v") opts.verbose = true;
    else if (a === "--plugin" || a === "--flat") fail(`${a} was removed — the layout now follows --target (agy uses the plugin layout)`);
    else if (a === "--help" || a === "-h") opts.command = "help";
    else rest.push(a);
  }
  if (rest.length) fail(`unknown argument: ${rest[0]} (try --help)`);

  opts.scope = opts.scope || "project";
  if (!["project", "global"].includes(opts.scope)) fail(`--scope must be project or global, not "${opts.scope}"`);
  opts.targets = opts.targets.map((t) => t.trim()).filter(Boolean);
  opts.targets = opts.targets.map((t) => {
    const key = resolveTarget(t);
    if (key) return key;
    if (/[\\/]/.test(t) || fs.existsSync(t)) fail(`--target now names a host; to install into a folder use --dest ${t}`);
    fail(`unknown target "${t}" — expected one of: ${Object.keys(HOSTS).join(", ")}`);
  });
  if (opts.dest && opts.targets.length > 1) fail("--dest takes one --target");
  return opts;
}

/** Hosts this project already shows signs of, each with the path that gave it away. */
function detectHosts(cwd) {
  const found = [];
  const has = (...parts) => fs.existsSync(path.join(cwd, ...parts));
  for (const [folder, host] of [[".codex", "codex"], [".claude", "claude"], [".opencode", "opencode"]]) {
    if (has(folder)) found.push({ host, sign: folder });
  }
  const copilot = [".github/copilot-instructions.md", ".github/skills"].find((p) => has(p));
  if (copilot) found.push({ host: "copilot", sign: copilot });
  // A shared .agents directory alone is ambiguous across hosts; only this collection's plugin counts.
  for (const folder of [".agents", ".agent", "_agents"]) {
    const name = ["normalskills", "skills"].find((n) => has(folder, "plugins", n, "plugin.json"));
    if (name) { found.push({ host: "agy", sign: `${folder}/plugins/${name}` }); break; }
  }
  return found;
}

/**
 * Settle which hosts to act on when --target was not given: the one host the project identifies,
 * or, in a terminal, the ones picked from a list. Anywhere a question cannot be asked (a pipe, CI)
 * an unclear project is an error naming the flag to pass.
 */
async function chooseTargets(cwd, verb) {
  const { c, G } = ui;
  const found = detectHosts(cwd);
  if (found.length === 1) {
    ui.log(`  ${c.green(G.ok)} detected ${c.bold(HOSTS[found[0].host].label)}  ${c.gray("found " + found[0].sign)}`);
    return [found[0].host];
  }
  if (!ui.interactive) fail("choose --target codex|claude|opencode|copilot|orca|agy|antigravity-ide; the project does not identify one unambiguous host");
  const sign = new Map(found.map((f) => [f.host, f.sign]));
  const picked = await ui.pick(
    found.length ? `This project has several agents. ${verb} for which?` : `No agent detected in this project. ${verb} for which?`,
    Object.keys(HOSTS).map((host) => ({ value: host, label: HOSTS[host].label, hint: sign.has(host) ? "found " + sign.get(host) : "", checked: sign.has(host) })),
  );
  if (!picked.length) fail("no agent chosen");
  return picked;
}

function context(opts) {
  const home = path.resolve(opts.home || os.homedir());
  // With --home the run is hermetic: the CODEX_HOME / CLAUDE_CONFIG_DIR of this shell don't apply.
  const env = opts.home ? {} : process.env;
  return {
    fs,
    cwd: process.cwd(),
    home,
    codexHome: env.CODEX_HOME ? path.resolve(env.CODEX_HOME) : path.join(home, ".codex"),
    claudeHome: env.CLAUDE_CONFIG_DIR ? path.resolve(env.CLAUDE_CONFIG_DIR) : path.join(home, ".claude"),
  };
}

// ------------------------------------------------------------------ helpers

function walk(from, to, out = []) {
  if (!fs.existsSync(from)) return out;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) walk(src, dst, out);
    else if (entry.isFile()) out.push([src, dst]);
  }
  return out;
}

const read = (p) => fs.readFileSync(p, "utf8");
const isInside = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
};

/** Inside the project, the short relative path; elsewhere, ~ for the home directory. */
function shown(p, ctx) {
  const rel = path.relative(ctx.cwd, p);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) return rel.split(path.sep).join("/");
  return isInside(p, ctx.home) ? "~/" + path.relative(ctx.home, p).split(path.sep).join("/") : p;
}

function tagline(skill) {
  try {
    const d = T.fmGet(T.splitFrontmatter(read(path.join(SRC, "skills", skill, "SKILL.md"))).fm, "description") || "";
    return d.split(/(?<=[a-z)])\. |: |, | — | - | \(/)[0].replace(/\.$/, "");
  } catch (e) {
    return "";
  }
}

function pkgVersion() {
  try { return JSON.parse(read(path.join(SRC, "package.json"))).version; } catch (e) { return "?"; }
}

// ----------------------------------------------------------------- manifest

/**
 * Each install records the files it wrote. A file listed there is ours to update or remove;
 * anything else already on disk belongs to someone else and is kept unless --force.
 */
const manifestPath = (plan) =>
  plan.layout === "plugin" ? path.join(plan.base, ".skills-manifest.json") : path.join(plan.skillsRoot, `.skills-manifest.${plan.target}.json`);

function ownedFiles(plan) {
  const dir = path.dirname(manifestPath(plan));
  const owned = new Set();
  if (!fs.existsSync(dir)) return owned;
  // A plugin folder from 0.5 or earlier has no manifest, but it is this plugin: update it in place.
  if (plan.layout === "plugin" && !fs.existsSync(manifestPath(plan))) {
    try {
      if (["skills", "normalskills"].includes(JSON.parse(read(path.join(plan.base, "plugin.json"))).name)) {
        for (const [f] of walk(plan.base, plan.base)) owned.add(f);
      }
    } catch (e) { /* no readable plugin.json: not ours */ }
  }
  for (const name of fs.readdirSync(dir)) {
    if (!/^\.skills-manifest(\..+)?\.json$/.test(name)) continue;
    try {
      const m = JSON.parse(read(path.join(dir, name)));
      for (const f of m.files || []) owned.add(path.resolve(m.base, f));
    } catch (e) { /* an unreadable manifest owns nothing */ }
  }
  return owned;
}

// --------------------------------------------------------------------- plan

function profileFor(target) {
  const t = (PROFILE.targets && PROFILE.targets[target]) || {};
  return { exclude: new Set(t.exclude || []), explicit: new Set(t.explicitOnly || PROFILE.explicitOnly || []) };
}

/** Everything one target would write, computed without touching the disk. */
function planTarget(target, opts, ctx) {
  const host = HOSTS[target];
  const scope = opts.scope;
  const base = opts.dest ? path.resolve(opts.dest) : host.base[scope](ctx);
  if (isInside(base, SRC)) {
    fail(`${shown(base, ctx)} is this repo itself — run the installer from the project you want the skills in, not from inside ${shown(SRC, ctx)}`);
  }
  const plan = {
    target, host, scope, base,
    layout: host.layout,
    skillsRoot: host.layout === "plugin" ? path.join(base, "skills") : path.join(base, host.skillsDir),
    files: [],       // { dst, text | src, group }
    skills: [],      // { name, explicit, note, status }
    warnings: [],
    rules: null,     // { file, action, text } | { plugin: true } | { none: reason }
    hooks: null,
  };
  plan.owned = ownedFiles(plan);
  const add = (dst, payload, group) => plan.files.push(Object.assign({ dst, group }, payload));
  const warn = (msg) => {
    if (opts.strict) fail(`${target}: ${msg} (--strict)`);
    plan.warnings.push(msg);
  };

  // ---- which skills
  const prof = profileFor(target);
  for (const s of opts.skills || []) if (!ALL_SKILLS.includes(s)) fail(`no such skill "${s}" — run \`list\` to see them`);
  const wanted = (opts.skills || ALL_SKILLS).filter((s) => {
    if (!prof.exclude.has(s)) return true;
    plan.skills.push({ name: s, status: "skip", note: "excluded for this target in install-profile.json" });
    return false;
  });

  // ---- each skill, transformed
  for (const name of wanted) {
    const explicit = prof.explicit.has(name);
    const srcDir = path.join(SRC, "skills", name);
    const dstDir = path.join(plan.skillsRoot, name);
    const skillMd = path.join(dstDir, "SKILL.md");
    if (fs.existsSync(skillMd) && !plan.owned.has(skillMd) && !opts.force) {
      plan.skills.push({ name, status: "skip", note: `${shown(dstDir, ctx)} exists and was not installed by this tool (--force replaces it)` });
      continue;
    }
    let skillText = null;
    let extras = {};
    const files = [];
    for (const [src, dst] of walk(srcDir, dstDir)) {
      if (!src.endsWith(".md")) { files.push([dst, { src }]); continue; }
      let text = read(src);
      if (host.subagents === "inline") {
        text = path.basename(src) === "SKILL.md" && path.dirname(src) === srcDir ? T.inlineSubagents(text, host.label) : T.roleLinks(text);
      }
      if (src === path.join(srcDir, "SKILL.md")) {
        if (explicit) ({ text, extra: extras } = T.makeExplicit(text, host.explicit));
        skillText = text;
      }
      files.push([dst, { text }]);
    }
    for (const [rel, text] of Object.entries(extras)) files.push([path.join(dstDir, rel), { text }]);

    const notes = [];
    if (host.strictName) {
      const problems = T.strictNameProblems(skillText, name);
      if (problems.length) {
        warn(`${name}: ${host.label} drops this skill without an error — ${problems.join("; ")}`);
        plan.skills.push({ name, status: "skip", note: "fails the host's name/description rules" });
        continue;
      }
    }
    if (host.bodyLimit) {
      const bytes = T.bodyBytes(skillText);
      if (bytes > host.bodyLimit) {
        warn(`${name}: SKILL.md body is ${bytes} bytes; ${host.label} loads only the first ${host.bodyLimit}`);
        notes.push(`truncated at ${host.bodyLimit} B`);
      }
    }
    if (explicit) notes.push(`explicit-only · ${host.explicit.join(" + ")}`);
    for (const [dst, payload] of files) add(dst, payload, `skill:${name}`);
    plan.skills.push({ name, status: "ok", explicit, note: notes.join(" · ") || tagline(name) });
  }

  // ---- the same skills under their names from before the prefix: only files this tool wrote.
  // A manifest can still list them after another target sharing the folder removed them, so the
  // entries are dropped even when the files are already gone (apply).
  plan.legacy = [];
  for (const s of plan.skills.filter((x) => x.status === "ok" && x.name.startsWith(NAME_PREFIX))) {
    const dir = path.join(plan.skillsRoot, s.name.slice(NAME_PREFIX.length));
    const listed = [...plan.owned].filter((f) => isInside(f, dir) && f !== dir);
    if (listed.length) plan.legacy.push({ name: path.basename(dir), dir, files: listed.filter((f) => fs.existsSync(f)) });
  }

  // ---- an explicit-only skill another installed skill hands off to
  const installed = new Set(plan.skills.filter((s) => s.status === "ok").map((s) => s.name));
  for (const s of plan.skills.filter((x) => x.explicit)) {
    const calls = new RegExp(`\\b(?:auto-invoke|invoke|run|hand(?:s)? off to)\\s+(?:the\\s+)?\\**\`?${s.name}\\b`, "i");
    const callers = [...installed].filter((c) => c !== s.name && calls.test(read(path.join(SRC, "skills", c, "SKILL.md"))));
    if (callers.length) s.handoff = callers;
  }

  // ---- same-name skills in other folders this host also reads
  const elsewhere = host.alsoReads && host.alsoReads[scope] ? host.alsoReads[scope](ctx) : [];
  for (const dir of elsewhere) {
    const dupes = [...installed].filter((n) => fs.existsSync(path.join(dir, n, "SKILL.md")));
    if (dupes.length) plan.warnings.push(`${shown(dir, ctx)} also has ${dupes.join(", ")} — ${host.label} reads that folder too`);
  }

  // ---- subagents: native agent files, or role briefs to follow inline
  if (host.subagents === "native") {
    for (const [src, dst] of walk(path.join(SRC, "agents"), path.join(plan.base, "agents"))) {
      // Claude Code reads every .md in agents/ as an agent; the README would be a broken one.
      if (host.agentFormat === "claude") {
        if (path.basename(src) !== "README.md") add(dst, { text: T.claudeAgent(read(src)) }, "agents");
      } else add(dst, { src }, "agents");
    }
  } else {
    for (const [src, dst] of walk(path.join(SRC, "agents"), path.join(plan.base, "references", "roles"))) {
      if (path.basename(src) !== "README.md") add(dst, { text: read(src) }, "roles");
    }
  }

  // ---- shared references
  for (const [src, dst] of walk(path.join(SRC, "references"), path.join(plan.base, "references"))) {
    add(dst, { src }, "references");
  }

  // ---- plugin shell: manifest, dispatcher, notices
  if (plan.layout === "plugin") {
    for (const f of ["plugin.json", "SKILL.md", "README.md", "LICENSE", "NOTICE.md"]) add(path.join(base, f), { src: path.join(SRC, f) }, "plugin");
  }

  // ---- always-on rules
  const rulesAt = host.rules[scope];
  if (!opts.rules) plan.rules = { none: "--no-rules" };
  else if (rulesAt === "plugin") {
    add(path.join(base, "rules", "core.md"), { src: RULE_SRC }, "rules");
    plan.rules = { plugin: true, file: path.join(base, "rules", "core.md") };
  } else if (!rulesAt) plan.rules = { none: `${host.label} has no ${scope} rules file of its own` };
  else if (opts.dest) plan.rules = { none: "--dest installs skills only" };
  else {
    const file = rulesAt(ctx);
    const existing = fs.existsSync(file) ? read(file) : null;
    const merged = T.mergeRulesBlock(existing, T.rulesBody(read(RULE_SRC)));
    plan.rules = { file, action: merged.action, text: merged.text };
    rulesWarnings(plan, file, existing, ctx);
  }

  // ---- the simplify hook (Antigravity only)
  if (host.hooks && opts.hooks) {
    for (const [src, dst] of walk(path.join(SRC, "hooks"), path.join(base, "hooks"))) add(dst, { src }, "hooks");
    plan.hooks = { target: path.join(base, "hooks.json") };
  }
  return plan;
}

/** Writing a rules file can change what else the host reads; say so before it happens. */
function rulesWarnings(plan, file, existing, ctx) {
  const dir = path.dirname(file);
  if (path.basename(file) === "AGENTS.md" && fs.existsSync(path.join(dir, "AGENTS.override.md"))) {
    plan.warnings.push(`${shown(dir, ctx)} has AGENTS.override.md — Codex reads that instead of AGENTS.md there`);
  }
  if (existing === null && plan.target === "opencode") {
    const shadowed = plan.scope === "global" ? path.join(ctx.claudeHome, "CLAUDE.md") : path.join(dir, "CLAUDE.md");
    if (fs.existsSync(shadowed)) plan.warnings.push(`creating ${shown(file, ctx)} stops opencode reading ${shown(shadowed, ctx)} as its fallback`);
  }
}

// -------------------------------------------------------------------- apply

/** Write the plan. Files someone else put there are kept unless --force. */
function apply(plan, opts) {
  const written = [];
  let kept = 0;
  // Re-read: an earlier target in this same run may have just written into a shared folder.
  const owned = ownedFiles(plan);
  for (const f of plan.files) {
    if (fs.existsSync(f.dst) && !owned.has(f.dst) && !opts.force) { kept++; continue; }
    written.push(f.dst);
    if (opts.dryRun) continue;
    fs.mkdirSync(path.dirname(f.dst), { recursive: true });
    if (f.src) fs.copyFileSync(f.src, f.dst);
    else fs.writeFileSync(f.dst, f.text, "utf8");
  }
  if (plan.rules && plan.rules.text !== undefined && plan.rules.action !== "unchanged" && !opts.dryRun) {
    fs.mkdirSync(path.dirname(plan.rules.file), { recursive: true });
    fs.writeFileSync(plan.rules.file, plan.rules.text, "utf8");
  }
  if (plan.hooks && !opts.dryRun) plan.hooks.result = writeHooks(plan, opts);
  const legacyDirs = (plan.legacy || []).map((l) => l.dir);
  const isLegacy = (f) => legacyDirs.some((d) => isInside(f, d) && f !== d);
  if (!opts.dryRun && legacyDirs.length) {
    for (const l of plan.legacy) {
      for (const f of l.files) fs.rmSync(f, { force: true });
      pruneEmptyDirs(l.dir);
    }
    dropFromOtherManifests(plan, isLegacy);
  }
  if (!opts.dryRun) {
    const prev = fs.existsSync(manifestPath(plan)) ? JSON.parse(read(manifestPath(plan))) : { files: [] };
    const files = new Set((prev.files || []).map((f) => path.resolve(prev.base || plan.base, f)));
    for (const f of written) files.add(f);
    for (const f of [...files]) if (isLegacy(f)) files.delete(f);
    const manifest = {
      source: "github.com/nguyenquocan0101/normalSkills",
      version: pkgVersion(),
      target: plan.target,
      scope: plan.scope,
      base: plan.base,
      files: [...files].map((f) => path.relative(plan.base, f).split(path.sep).join("/")).sort(),
      rules: plan.rules && plan.rules.file && !plan.rules.plugin ? plan.rules.file : null,
    };
    fs.mkdirSync(path.dirname(manifestPath(plan)), { recursive: true });
    fs.writeFileSync(manifestPath(plan), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  }
  return { written: written.length, kept };
}

/** Targets sharing a folder each keep a manifest; drop the removed old-name files from the others too. */
function dropFromOtherManifests(plan, isLegacy) {
  const dir = path.dirname(manifestPath(plan));
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (!/^\.skills-manifest(\..+)?\.json$/.test(name) || p === manifestPath(plan)) continue;
    try {
      const m = JSON.parse(read(p));
      const files = (m.files || []).filter((f) => !isLegacy(path.resolve(m.base, f)));
      if (files.length !== (m.files || []).length) fs.writeFileSync(p, JSON.stringify({ ...m, files }, null, 2) + "\n", "utf8");
    } catch (e) { /* an unreadable manifest owns nothing */ }
  }
}

/** Remove dir and the folders under it that are now empty; anything still holding a file stays. */
function pruneEmptyDirs(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) pruneEmptyDirs(path.join(dir, e.name));
  if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}

// -------------------------------------------------------------------- hooks

/**
 * An interpreter that exists here. `python3` is the Linux/macOS spelling; a default Windows
 * install has `python` and the `py` launcher only, so a hardcoded `python3` fails silently.
 */
function detectPython(explicit) {
  const candidates = explicit ? [explicit] : process.platform === "win32" ? ["py -3", "python", "python3"] : ["python3", "python"];
  for (const cand of candidates) {
    const parts = cand.split(" ");
    const r = spawnSync(parts[0], parts.slice(1).concat("--version"), { stdio: "ignore", shell: process.platform === "win32" });
    if (r.status === 0) return { cmd: cand, found: true };
  }
  return { cmd: candidates[0], found: false };
}

/** The plugin owns its hooks.json, so nothing of the user's is merged into or overwritten. */
function writeHooks(plan, opts) {
  const python = detectPython(opts.python);
  const scriptAbs = path.join(plan.base, "hooks", "simplify_trigger.py");
  const rel = path.relative(process.cwd(), scriptAbs).split(path.sep).join("/");
  const scriptRef = !rel.startsWith("..") && !path.isAbsolute(rel) ? rel : `"${scriptAbs}"`;
  const cfg = JSON.parse(read(path.join(SRC, "hooks", "hooks.json")));
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (node && typeof node === "object") {
      if (typeof node.command === "string") {
        node.command = node.command.replace(/python3 \S*simplify_trigger\.py/, `${python.cmd} ${scriptRef}`);
      }
      Object.values(node).forEach(visit);
    }
  };
  visit(cfg);
  fs.writeFileSync(plan.hooks.target, JSON.stringify(cfg, null, 2) + "\n", "utf8");
  return { python };
}

// ----------------------------------------------------------------- commands

function help() {
  console.log(`normalSkills — install agent workflows where each host loads them

  npx --yes --allow-remote=all --package=https://codeload.github.com/nguyenquocan0101/normalSkills/tar.gz/refs/heads/main normalskills install --target <host> [--scope project|global] [options]
  normalskills uninstall --target <host> [--scope project|global]
  normalskills list

The URL opt-in applies only to this npx invocation (required by npm 12).
For list/uninstall, use the same npx prefix above and change the command after normalskills.

Targets (comma-separate several)
${Object.entries(HOSTS).map(([k, h]) => `  ${k.padEnd(17)} ${h.label}`).join("\n")}
  aliases: antigravity=agy, claude-code=claude, vscode=copilot

Options
  --target, -t <h>  host to install for (default: the one host the project shows; otherwise a list to pick from, or an error outside a terminal); --host is an alias
  --scope <s>       project (default) or global; -g / --global = --scope global
  --dry-run, -n     print what goes where, change nothing
  --skills a,b,c    only these skills (narrows install-profile.json)
  --no-rules        skip the always-on rules block
  --no-hooks        skip the simplify hook (agy / antigravity-ide)
  --python <cmd>    interpreter for the hook (default: detected)
  --strict          fail on any warning (24 KB cap, name rules, ...)
  --force, -f       replace files this tool did not install
  --dest <dir>      install the skills into this folder instead of the host's (one target)
  --home <dir>      treat <dir> as the home folder for global paths (testing)
  --verbose, -v     list every skill on its own line, with its note
  --no-anim         plain output (also SKILLS_NO_ANIM=1; NO_COLOR=1 drops colour)

install-profile.json picks the skills per target and which run only when invoked by name.
references/host-compatibility.md lists every path with its source.
`);
}

function list() {
  const { c } = ui;
  const prof = new Set(PROFILE.explicitOnly || []);
  ui.log();
  for (const s of ALL_SKILLS) ui.log(`  ${c.bold(s.padEnd(22))}${prof.has(s) ? c.yellow("explicit  ") : c.gray("auto      ")}${c.gray(tagline(s))}`);
  ui.log();
}

const GROUP_LABEL = { references: "references", roles: "role briefs", agents: "subagents", plugin: "plugin files", hooks: "hook script", rules: "rules" };

function report(plan, result, opts, ctx) {
  const { c, G } = ui;
  const h = plan.host;
  ui.section(`${h.label}  ${c.gray(`--target ${plan.target} --scope ${plan.scope}`)}`);
  const readers = (h.alsoReadBy && h.alsoReadBy[plan.scope]) || [];
  ui.info(`skills ${G.arrow} ${c.cyan(shown(plan.skillsRoot, ctx))}${readers.length ? c.gray(`  (also read by ${readers.join(", ")})`) : ""}`);
  // Installed skills are summed up so the banner stays on screen; a skipped one always gets its own
  // line, because that is the one that needs reading. --verbose lists every skill.
  const installed = plan.skills.filter((s) => s.status === "ok");
  for (const s of opts.verbose ? plan.skills : plan.skills.filter((x) => x.status !== "ok")) {
    const mark = s.status === "ok" ? c.green(G.ok) : c.yellow(G.skip);
    const handoff = s.handoff ? c.yellow(`  called by ${s.handoff.join(", ")}; invoke it by name there`) : "";
    ui.log(`    ${mark} ${c.bold(s.name.padEnd(22))}${c.gray(s.note || "")}${handoff}`);
  }
  if (!opts.verbose && installed.length) {
    const explicit = installed.filter((s) => s.explicit).length;
    ui.log(`    ${c.green(G.ok)} ${c.bold(installed.length + " skill(s)")}${explicit ? c.gray(`  ${explicit} marked * run only when you call them by name`) : ""}`);
    for (const line of ui.wrap(installed.map((s) => s.name + (s.explicit ? "*" : "")), 6)) ui.log(`      ${c.gray(line)}`);
  }
  const gone = (plan.legacy || []).filter((l) => l.files.length);
  if (gone.length) {
    const names = gone.map((l) => l.name).join(", ");
    ui.info(`old names ${G.arrow} ${c.gray(`${opts.dryRun ? "would remove" : "removed"} ${names} (now ${NAME_PREFIX}<name>)`)}`);
  }
  const groups = {};
  for (const f of plan.files) if (!f.group.startsWith("skill:")) (groups[f.group] = groups[f.group] || []).push(f.dst);
  for (const [g, files] of Object.entries(groups)) {
    if (g === "rules" && plan.rules && plan.rules.plugin) continue;
    const dir = files.length === 1 ? files[0] : path.dirname(files.reduce((a, b) => (a.length <= b.length ? a : b)));
    const extra = g === "roles" ? c.gray("  no subagents here — skills run these roles inline") : "";
    ui.info(`${GROUP_LABEL[g] || g} ${G.arrow} ${c.cyan(shown(dir, ctx))}  ${c.gray(files.length + " file(s)")}${extra}`);
  }
  if (plan.rules) {
    if (plan.rules.plugin) ui.info(`rules ${G.arrow} ${c.cyan(shown(plan.rules.file, ctx))}  ${c.gray("always_on, inside the plugin")}`);
    else if (plan.rules.none) ui.info(`rules ${G.arrow} ${c.gray("none: " + plan.rules.none)}`);
    else ui.info(`rules ${G.arrow} ${c.cyan(shown(plan.rules.file, ctx))}  ${c.gray(plan.rules.action)}`);
  }
  if (plan.hooks) {
    const r = plan.hooks.result;
    ui.info(`hook ${G.arrow} ${c.cyan(shown(plan.hooks.target, ctx))}${r ? c.gray("  python: " + (r.python.found ? r.python.cmd : "not found")) : ""}`);
  }
  for (const w of plan.warnings) ui.note(w);
  ui.info(c.gray(`${result.written} file(s) ${opts.dryRun ? "to write" : "written"}${result.kept ? `, ${result.kept} kept (not ours; --force replaces)` : ""}`));
}

async function install(opts, ctx) {
  const { c } = ui;
  await ui.banner(pkgVersion(), "developer workflows · plan → cook → verify → handoff");
  if (!opts.targets.length) { opts.targets = await chooseTargets(ctx.cwd, "Install"); ui.log(); }
  if (opts.dryRun) ui.note("dry run — nothing will be written");

  const plans = opts.targets.map((t) => planTarget(t, opts, ctx));
  for (const plan of plans) {
    const dir = path.dirname(manifestPath(plan));
    const sharing = new Set(plans.filter((p) => p !== plan && p.skillsRoot === plan.skillsRoot).map((p) => p.target));
    if (fs.existsSync(dir)) {
      for (const name of fs.readdirSync(dir)) {
        const m = name.match(/^\.skills-manifest\.(.+)\.json$/);
        if (m && m[1] !== plan.target) sharing.add(m[1]);
      }
    }
    if (sharing.size) plan.warnings.push(`shares ${shown(plan.skillsRoot, ctx)} with ${[...sharing].join(", ")} — the copy installed last is the one every host there reads`);
  }
  let total = 0;
  for (const plan of plans) {
    const result = apply(plan, opts);
    total += result.written;
    report(plan, result, opts, ctx);
  }

  const lines = [
    `${c.bold(String(plans.length))} target(s) ${ui.G.dot} ${c.bold(String(total))} file(s) ${opts.dryRun ? "to write" : "written"}`,
  ];
  if (!opts.dryRun) {
    lines.push(`${c.gray("next")}   start a new agent session so each host re-scans its skills`);
    lines.push(`${c.gray("remove")} rerun with uninstall and the same --target/--scope`);
  }
  ui.box(opts.dryRun ? "Dry run complete" : "Installed", lines, opts.dryRun ? "yellow" : "green");
}

async function uninstall(opts, ctx) {
  ui.log();
  if (!opts.targets.length) opts.targets = await chooseTargets(ctx.cwd, "Uninstall");
  for (const target of opts.targets) {
    const host = HOSTS[target];
    const base = opts.dest ? path.resolve(opts.dest) : host.base[opts.scope](ctx);
    if (isInside(base, SRC)) fail(`${shown(base, ctx)} is this repo itself — refusing to remove it`);
    const plan = { target, layout: host.layout, base, skillsRoot: host.layout === "plugin" ? path.join(base, "skills") : path.join(base, host.skillsDir) };

    if (plan.layout === "plugin") {
      if (!fs.existsSync(base)) { ui.info(`${target}: nothing installed at ${shown(base, ctx)}`); continue; }
      await ui.spin(`${opts.dryRun ? "Would remove" : "Removing"} ${shown(base, ctx)}`, () => {
        if (!opts.dryRun) fs.rmSync(base, { recursive: true, force: true });
      }, opts.dryRun ? "dry run" : "done");
      continue;
    }
    const mf = manifestPath(plan);
    if (!fs.existsSync(mf)) { ui.info(`${target}: nothing installed by this tool under ${shown(plan.skillsRoot, ctx)}`); continue; }
    const m = JSON.parse(read(mf));
    // Files another target's manifest in the same folder still lists stay (codex and orca share .agents).
    const others = new Set();
    const otherRules = new Set();
    for (const name of fs.readdirSync(path.dirname(mf))) {
      if (!/^\.skills-manifest\..+\.json$/.test(name) || path.join(path.dirname(mf), name) === mf) continue;
      try {
        const o = JSON.parse(read(path.join(path.dirname(mf), name)));
        for (const f of o.files) others.add(path.resolve(o.base, f));
        if (o.rules) otherRules.add(o.rules);
      } catch (e) { /* an unreadable manifest claims nothing */ }
    }
    if (otherRules.has(m.rules)) m.rules = null; // another target still relies on that block
    const files = m.files.map((f) => path.resolve(m.base, f)).filter((f) => !others.has(f));
    await ui.spin(`${opts.dryRun ? "Would remove" : "Removing"} ${files.length} file(s) for ${target}`, () => {
      if (opts.dryRun) return;
      for (const f of files) fs.rmSync(f, { force: true });
      // Prune the folders that are now empty, deepest first, never above the install base.
      const dirs = [...new Set(files.map((f) => path.dirname(f)))].sort((a, b) => b.length - a.length);
      for (let d of dirs) {
        while (isInside(d, m.base) && d !== m.base && fs.existsSync(d) && fs.readdirSync(d).length === 0) {
          fs.rmdirSync(d);
          d = path.dirname(d);
        }
      }
      fs.rmSync(mf, { force: true });
      if (fs.existsSync(plan.skillsRoot) && fs.readdirSync(plan.skillsRoot).length === 0) fs.rmdirSync(plan.skillsRoot);
    }, opts.dryRun ? "dry run" : "done");
    if (m.rules && fs.existsSync(m.rules)) {
      const left = T.removeRulesBlock(read(m.rules));
      if (left !== null) {
        await ui.spin(`${opts.dryRun ? "Would remove" : "Removing"} the rules block from ${shown(m.rules, ctx)}`, () => {
          if (opts.dryRun) return;
          if (left.trim() === "") fs.rmSync(m.rules, { force: true });
          else fs.writeFileSync(m.rules, left, "utf8");
        }, opts.dryRun ? "dry run" : "done");
      }
    }
  }
  ui.log();
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.anim) ui.disableAnimation();
  const ctx = context(opts);
  if (opts.command === "help") return help();
  if (opts.command === "list") return list();
  if (opts.command === "uninstall") return uninstall(opts, ctx);
  return install(opts, ctx);
}

if (require.main === module) main().catch((err) => fail(err && err.message ? err.message : String(err)));

module.exports = { planTarget, parseArgs, context };
