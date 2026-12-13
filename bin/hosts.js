"use strict";
/**
 * Where each host loads skills, rules and subagents from — one row per `--target`.
 *
 * Every path here is taken from the host's own docs or from a probe of the installed CLI;
 * `references/host-compatibility.md` has the same table with the source for each cell.
 * Hosts move these folders between releases, so change a row only with a source.
 *
 *   layout     "plugin": one folder holding skills/ agents/ rules/ references/ (Antigravity)
 *              "flat":   skills into the host's skills folder, references beside it
 *   subagents  "native": ship agents/ as the host's own subagents (format in agentFormat)
 *              "inline": no named subagents on this host; roles become reference docs and
 *                        the skills are rewritten to run each role inline
 *   explicit   how a skill is made explicit-invocation only on this host:
 *              "frontmatter"  disable-model-invocation: true in SKILL.md
 *              "openai-yaml"  agents/openai.yaml with policy.allow_implicit_invocation: false
 *              "description"  no documented switch; the description says so instead
 *   bodyLimit  bytes of SKILL.md body the host loads; larger bodies are truncated
 *   strictName the host drops a skill whose name breaks [a-z0-9-]{1,64} = folder name, or whose
 *              description exceeds 1024 characters — without an error
 */

const path = require("path");

// Preserve a recognized legacy plugin in place; never claim an unrelated folder named skills.
function pluginBase(fs, parent) {
  const current = path.join(parent, "normalskills");
  if (fs.existsSync(current)) return current;
  const legacy = path.join(parent, "skills");
  try {
    const name = JSON.parse(fs.readFileSync(path.join(legacy, "plugin.json"), "utf8")).name;
    if (name === "skills" || name === "normalskills") return legacy;
  } catch (e) { /* not a recognized legacy installation */ }
  return current;
}

/** Antigravity reuses whichever customization root a project already has. */
function agentsDir(fs, cwd) {
  for (const name of [".agents", ".agent", "_agents"]) {
    if (fs.existsSync(path.join(cwd, name))) return path.join(cwd, name);
  }
  return path.join(cwd, ".agents");
}

const antigravity = (label) => ({
  label,
  layout: "plugin",
  subagents: "native",
  agentFormat: "antigravity",
  explicit: ["description"],
  bodyLimit: 24000,
  hooks: true,
  base: {
    global: ({ fs, home }) => pluginBase(fs, path.join(home, ".gemini", "config", "plugins")),
    project: ({ fs, cwd }) => pluginBase(fs, path.join(agentsDir(fs, cwd), "plugins")),
  },
  // The plugin's own rules/ folder (always_on), so no rules file of yours is touched. The CLI docs
  // name plugin rules; the IDE's rules tab doesn't, so on the IDE this is unverified. Writing a
  // second copy to ~/.gemini/GEMINI.md would load the rule twice for anyone with both surfaces.
  rules: { global: "plugin", project: "plugin" },
  alsoReadBy: {},
});

const HOSTS = {
  agy: antigravity("Antigravity CLI (agy)"),
  "antigravity-ide": antigravity("Antigravity IDE"),

  claude: {
    label: "Claude Code",
    layout: "flat",
    subagents: "native",
    agentFormat: "claude",
    explicit: ["frontmatter"],
    base: {
      global: ({ claudeHome }) => claudeHome,
      project: ({ cwd }) => path.join(cwd, ".claude"),
    },
    skillsDir: "skills",
    rules: {
      global: ({ claudeHome }) => path.join(claudeHome, "CLAUDE.md"),
      // ./CLAUDE.md, unless the project keeps its only copy in .claude/.
      project: ({ fs, cwd }) =>
        !fs.existsSync(path.join(cwd, "CLAUDE.md")) && fs.existsSync(path.join(cwd, ".claude", "CLAUDE.md"))
          ? path.join(cwd, ".claude", "CLAUDE.md")
          : path.join(cwd, "CLAUDE.md"),
    },
    alsoReadBy: { global: ["opencode", "Copilot (Local harness)"], project: ["opencode", "Copilot CLI"] },
  },

  codex: {
    label: "Codex CLI",
    layout: "flat",
    subagents: "inline",
    explicit: ["openai-yaml"],
    base: {
      global: ({ home }) => path.join(home, ".agents"),
      project: ({ cwd }) => path.join(cwd, ".agents"),
    },
    skillsDir: "skills",
    rules: {
      global: ({ codexHome }) => path.join(codexHome, "AGENTS.md"),
      project: ({ cwd }) => path.join(cwd, "AGENTS.md"),
    },
    alsoReadBy: { global: ["opencode", "Copilot CLI", "Orca"], project: ["opencode", "Copilot CLI", "Orca", "Antigravity"] },
  },

  opencode: {
    label: "opencode",
    layout: "flat",
    subagents: "inline",
    explicit: ["frontmatter"],
    base: {
      global: ({ home }) => path.join(home, ".config", "opencode"),
      project: ({ cwd }) => path.join(cwd, ".opencode"),
    },
    skillsDir: "skills",
    rules: {
      global: ({ home }) => path.join(home, ".config", "opencode", "AGENTS.md"),
      project: ({ cwd }) => path.join(cwd, "AGENTS.md"),
    },
    alsoReadBy: {},
    // Same-ID skills in these folders lose to ours (opencode keeps the last source registered).
    alsoReads: {
      global: ({ home }) => [path.join(home, ".claude", "skills"), path.join(home, ".agents", "skills")],
      project: ({ cwd }) => [path.join(cwd, ".claude", "skills"), path.join(cwd, ".agents", "skills")],
    },
  },

  copilot: {
    label: "GitHub Copilot (VS Code)",
    layout: "flat",
    subagents: "inline",
    explicit: ["frontmatter"],
    strictName: true,
    base: {
      global: ({ home }) => path.join(home, ".copilot"),
      project: ({ cwd }) => path.join(cwd, ".github"),
    },
    skillsDir: "skills",
    rules: {
      global: ({ home }) => path.join(home, ".copilot", "copilot-instructions.md"),
      project: ({ cwd }) => path.join(cwd, ".github", "copilot-instructions.md"),
    },
    alsoReadBy: {},
    // Copilot lists same-name skills from these folders side by side.
    alsoReads: {
      global: ({ home }) => [path.join(home, ".agents", "skills")],
      project: ({ cwd }) => [path.join(cwd, ".agents", "skills"), path.join(cwd, ".claude", "skills")],
    },
  },

  // Orca launches other agents and has no skills folder of its own: its installer writes the
  // shared `.agents/skills`, which Codex, opencode and Copilot read. Both explicit-only switches
  // go in, because whichever of those agents Orca starts must honour it.
  orca: {
    label: "Orca",
    layout: "flat",
    subagents: "inline",
    explicit: ["frontmatter", "openai-yaml"],
    strictName: true,
    base: {
      global: ({ home }) => path.join(home, ".agents"),
      project: ({ cwd }) => path.join(cwd, ".agents"),
    },
    skillsDir: "skills",
    rules: {
      global: null, // no global rules file of its own; each launched agent reads its own
      project: ({ cwd }) => path.join(cwd, "AGENTS.md"),
    },
    alsoReadBy: { global: ["Codex", "opencode", "Copilot CLI"], project: ["Codex", "opencode", "Copilot CLI", "Antigravity"] },
  },
};

const ALIASES = {
  antigravity: "agy",
  "agy-ide": "antigravity-ide",
  "claude-code": "claude",
  vscode: "copilot",
  "vscode-copilot": "copilot",
};

function resolveTarget(name) {
  const key = ALIASES[name] || name;
  return HOSTS[key] ? key : null;
}

module.exports = { HOSTS, ALIASES, resolveTarget, agentsDir };
