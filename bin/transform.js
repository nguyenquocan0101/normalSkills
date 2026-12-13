"use strict";
/**
 * Install-time transforms. The repo holds one copy of every skill; each host gets that copy
 * rewritten for what the host actually supports. Everything here is a pure function of text,
 * so `install --dry-run` and the tests see exactly what an install would write.
 */

const ROLES = [
  "researcher", "planner", "plan-reviewer", "scout", "debugger", "tester",
  "code-reviewer", "project-manager", "docs-manager", "git-manager",
];
const ROLE_ALT = ROLES.map((r) => r.replace(/-/g, "\\-")).join("|");

// ---------------------------------------------------------------- frontmatter

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function splitFrontmatter(text) {
  const m = text.match(FM_RE);
  if (!m) return { fm: null, body: text };
  return { fm: m[1], body: text.slice(m[0].length) };
}

function joinFrontmatter(fm, body) {
  return fm === null ? body : `---\n${fm}\n---\n${body}`;
}

/** Value of a top-level `key:` line, unquoted. Only the flat `key: value` form these skills use. */
function fmGet(fm, key) {
  const m = fm && fm.match(new RegExp(`^${key}:[ \\t]*(.*)$`, "m"));
  if (!m) return null;
  const raw = m[1].trim();
  if (raw.startsWith('"')) {
    try { return JSON.parse(raw); } catch (e) { /* fall through to the raw text */ }
  }
  return raw.replace(/^'(.*)'$/, "$1");
}

/** Set (or add) a top-level `key: value` line; strings are written JSON-quoted. */
function fmSet(fm, key, value) {
  const line = `${key}: ${typeof value === "string" ? JSON.stringify(value) : String(value)}`;
  const re = new RegExp(`^${key}:.*$`, "m");
  return re.test(fm) ? fm.replace(re, line) : `${fm}\n${line}`;
}

// ------------------------------------------------------------ explicit-only

const EXPLICIT_PREFIX = "Use only when the user explicitly invokes this skill by name.";

/**
 * Make a skill explicit-invocation only, by the mechanisms the host documents.
 * Returns the new SKILL.md text plus any extra files the skill folder needs.
 */
function makeExplicit(text, mechanisms) {
  let { fm, body } = splitFrontmatter(text);
  const extra = {};
  if (fm === null) throw new Error("SKILL.md has no frontmatter");
  for (const m of mechanisms) {
    if (m === "frontmatter") fm = fmSet(fm, "disable-model-invocation", true);
    else if (m === "openai-yaml") extra["agents/openai.yaml"] = "policy:\n  allow_implicit_invocation: false\n";
    else if (m === "description") {
      const d = fmGet(fm, "description") || "";
      if (!d.startsWith(EXPLICIT_PREFIX)) fm = fmSet(fm, "description", `${EXPLICIT_PREFIX} ${d}`);
    } else throw new Error(`unknown explicit-only mechanism "${m}"`);
  }
  return { text: joinFrontmatter(fm, body), extra };
}

// ---------------------------------------------------------------- subagents

/** Matches what must not survive the inline rewrite: an instruction to spawn a named role. */
const SPAWN_LEFT_RE = new RegExp(
  `\\bspawn\\w*\\s+(?:the\\s+)?\\**\\s*(?:\\d+\\s+)?\`(?:${ROLE_ALT})\``,
  "i"
);

/**
 * For hosts without named subagents: turn "spawn the `tester`" into "run the `tester` role
 * inline", point role links at the copies under references/roles/, and put a one-paragraph
 * host note under the frontmatter of every skill that names a role.
 */
function inlineSubagents(text, hostLabel) {
  const cap = (s, like) => (like[0] === like[0].toUpperCase() ? s[0].toUpperCase() + s.slice(1) : s);
  let out = text
    // spawn **2 `researcher` agents in parallel** -> run the **`researcher`** role inline 2 times, one after another
    .replace(
      new RegExp(`\\b(spawn)\\s+\\*\\*(\\d+)\\s+\`(${ROLE_ALT})\`\\s+agents?(?:\\s+in parallel)?\\*\\*`, "gi"),
      (_, verb, n, role) => cap(`run the **\`${role}\`** role inline ${n} times, one after another`, verb)
    )
    // spawn **1 `researcher` agent** handled above; spawn the **`planner` agent** / spawn **`tester`**
    .replace(
      new RegExp(`\\b(spawn)\\s+(?:the\\s+)?\\*\\*\`(${ROLE_ALT})\`(?:\\s+agent)?\\*\\*`, "gi"),
      (_, verb, role) => cap(`run the **\`${role}\`** role inline`, verb)
    )
    // before spawning `tester` / Spawn `git-manager`
    .replace(
      new RegExp(`\\b(spawn(?:ing)?)\\s+(?:the\\s+)?\`(${ROLE_ALT})\``, "gi"),
      (_, verb, role) => cap(`${/ing$/i.test(verb) ? "running" : "run"} the \`${role}\` role inline`, verb)
    )
    // a `scout` subagent if the host has one / (tester sub-agent)
    .replace(new RegExp(`(\`?)\\b(${ROLE_ALT})\\b\\1\\s+sub-?agent`, "gi"), (_, q, role) => `${q}${role}${q} role`)
    .replace(/\.\.\/\.\.\/agents\//g, "../../references/roles/");

  const left = out.match(SPAWN_LEFT_RE);
  if (left) throw new Error(`subagent reference survived the inline rewrite: "${left[0]}"`);

  if (new RegExp(`\`(?:${ROLE_ALT})\``).test(out)) {
    const { fm, body } = splitFrontmatter(out);
    const note =
      `> **Host note (${hostLabel}):** this host has no named subagents. Where this skill names a ` +
      "role (`researcher`, `scout`, `tester`, `code-reviewer`, …), do that role's step yourself, in " +
      "the same order, following its brief in `../../references/roles/<role>.md`, and keep its " +
      "output section. Run parallel roles one after another.\n\n";
    out = joinFrontmatter(fm, note + body.replace(/^\n+/, ""));
  }
  return out;
}

/** For a skill's other Markdown files: only the links to role definitions move. */
function roleLinks(text) {
  return text.replace(/\.\.\/\.\.\/agents\//g, "../../references/roles/");
}

/**
 * Agent definitions declare Antigravity tool names. Claude Code reads `tools` too, and an
 * allowlist of names it doesn't know leaves the agent with no tools — so map it to Claude's
 * read-only equivalents there.
 */
function claudeAgent(text) {
  return text.replace(/^tools:\n(?:[ \t]+-[^\n]*\n)+/m, "tools: Read, Grep, Glob, Bash\n");
}

// -------------------------------------------------------------------- checks

/** Bytes of SKILL.md after the frontmatter — what `agy plugin validate` measures. */
function bodyBytes(text) {
  return Buffer.byteLength(splitFrontmatter(text).body, "utf8");
}

/** Copilot drops these skills silently, so catch them at install time. */
function strictNameProblems(text, folder) {
  const { fm } = splitFrontmatter(text);
  const problems = [];
  const name = fmGet(fm, "name") || folder;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) problems.push(`name "${name}" must be [a-z0-9-], at most 64 characters`);
  if (name !== folder) problems.push(`name "${name}" must equal its folder "${folder}"`);
  const desc = fmGet(fm, "description") || "";
  if (!desc) problems.push("description is missing");
  if (desc.length > 1024) problems.push(`description is ${desc.length} characters; the limit is 1024`);
  return problems;
}

// --------------------------------------------------------------------- rules

const BLOCK_BEGIN = "<!-- skills:begin — managed by github.com/nguyenquocan0101/normalSkills; edits inside this block are replaced on reinstall -->";
const BLOCK_END = "<!-- skills:end -->";
const BLOCK_RE = /<!-- skills:begin[^\n]*-->[\s\S]*?<!-- skills:end -->\n?/;

/** The always-on rule as a plain Markdown body (frontmatter is Antigravity's `trigger`). */
function rulesBody(ruleText) {
  return splitFrontmatter(ruleText.replace(/\r\n/g, "\n")).body.trim() + "\n";
}

/** Insert or replace the managed block, leaving the rest of the file exactly as it was. */
function mergeRulesBlock(existing, body) {
  const block = `${BLOCK_BEGIN}\n${body.trimEnd()}\n${BLOCK_END}\n`;
  if (existing === null || existing === "") return { text: block, action: "create" };
  if (BLOCK_RE.test(existing)) {
    const text = existing.replace(BLOCK_RE, block);
    return { text, action: text === existing ? "unchanged" : "update block" };
  }
  const sep = existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n";
  return { text: existing + sep + block, action: "append block" };
}

function removeRulesBlock(existing) {
  if (!existing || !BLOCK_RE.test(existing)) return null;
  const text = existing.replace(BLOCK_RE, "");
  if (text.trim() === "") return "";
  const after = existing.slice(existing.search(BLOCK_RE)).replace(BLOCK_RE, "");
  // A block appended at the end brought a separating blank line; take that back too.
  return /\S/.test(after) ? text : text.trimEnd() + "\n";
}

module.exports = {
  ROLES,
  splitFrontmatter,
  fmGet,
  fmSet,
  makeExplicit,
  EXPLICIT_PREFIX,
  inlineSubagents,
  SPAWN_LEFT_RE,
  roleLinks,
  claudeAgent,
  bodyBytes,
  strictNameProblems,
  rulesBody,
  mergeRulesBlock,
  removeRulesBlock,
};
