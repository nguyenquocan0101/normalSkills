"use strict";
// node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const T = require("../bin/transform");
const { HOSTS } = require("../bin/hosts");

const SRC = path.resolve(__dirname, "..");
const BIN = path.join(SRC, "bin", "install.js");
const SKILLS = fs.readdirSync(path.join(SRC, "skills")).filter((s) => fs.existsSync(path.join(SRC, "skills", s, "SKILL.md")));
const skillText = (s) => fs.readFileSync(path.join(SRC, "skills", s, "SKILL.md"), "utf8");

function run(args, cwd, home) {
  const r = spawnSync(process.execPath, [BIN, ...args, "--no-anim", "--home", home], {
    cwd,
    encoding: "utf8",
    env: Object.assign({}, process.env, { NO_COLOR: "1", SKILLS_NO_ANIM: "1" }),
  });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || "") };
}

function sandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skills-test-"));
  const cwd = path.join(root, "proj");
  const home = path.join(root, "home");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  return { root, cwd, home };
}

const listFiles = (dir) => {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
};

// ------------------------------------------------------------- transforms

test("inline rewrite leaves no instruction to spawn a named role in any skill", () => {
  for (const s of SKILLS) {
    const out = T.inlineSubagents(skillText(s), "Test host");
    assert.equal(T.SPAWN_LEFT_RE.test(out), false, s);
    assert.equal(out.includes("../../agents/"), false, `${s} still links ../../agents/`);
    assert.ok(out.startsWith("---\n"), `${s} lost its frontmatter`);
  }
  const fix = T.inlineSubagents(skillText("n-fix"), "Test host");
  assert.match(fix, /Host note \(Test host\)/);
  assert.match(fix, /run the \*\*`scout`\*\* role inline/i);
  const plan = T.inlineSubagents(skillText("n-plan"), "Test host");
  assert.match(plan, /run the \*\*`researcher`\*\* role inline 2 times, one after another/);
});

test("explicit-only uses each host's documented switch", () => {
  const src = skillText("n-brainstorm");
  const fm = T.makeExplicit(src, ["frontmatter"]);
  assert.equal(T.fmGet(T.splitFrontmatter(fm.text).fm, "disable-model-invocation"), "true");
  assert.deepEqual(fm.extra, {});

  const yaml = T.makeExplicit(src, ["openai-yaml"]);
  assert.equal(yaml.text, src);
  assert.match(yaml.extra["agents/openai.yaml"], /allow_implicit_invocation: false/);

  const once = T.makeExplicit(src, ["description"]).text;
  const twice = T.makeExplicit(once, ["description"]).text;
  assert.equal(once, twice);
  assert.ok(T.fmGet(T.splitFrontmatter(once).fm, "description").startsWith(T.EXPLICIT_PREFIX));
});

test("every skill passes Copilot's silent name/description rules", () => {
  for (const s of SKILLS) assert.deepEqual(T.strictNameProblems(skillText(s), s), [], s);
});

test("rules block is added, replaced and removed without touching the rest of the file", () => {
  const body = "- rule one\n";
  assert.equal(T.mergeRulesBlock(null, body).action, "create");
  const mine = "# My rules\n\n- keep this\n";
  const appended = T.mergeRulesBlock(mine, body);
  assert.equal(appended.action, "append block");
  assert.ok(appended.text.startsWith(mine));
  assert.equal(T.mergeRulesBlock(appended.text, body).action, "unchanged");
  const updated = T.mergeRulesBlock(appended.text, "- rule two\n");
  assert.equal(updated.action, "update block");
  assert.match(updated.text, /rule two/);
  assert.doesNotMatch(updated.text, /rule one/);
  assert.equal(T.removeRulesBlock(updated.text).trimEnd(), mine.trimEnd());
});

test("agy body size is measured after the frontmatter", () => {
  assert.ok(T.bodyBytes(`---\nname: big\ndescription: d\n---\n${"x".repeat(24001)}`) > 24000);
  assert.ok(T.bodyBytes(`---\nname: n\ndescription: ${"d".repeat(30000)}\n---\nshort body`) < 24000);
  assert.ok(T.bodyBytes(skillText("n-plan")) < 24000);
});

test("every skill installed on Antigravity fits its 24 KB SKILL.md body limit", () => {
  const profile = JSON.parse(fs.readFileSync(path.join(SRC, "install-profile.json"), "utf8"));
  const excluded = new Set((profile.targets.agy || {}).exclude || []);
  for (const s of SKILLS.filter((x) => !excluded.has(x))) {
    assert.ok(T.bodyBytes(skillText(s)) <= 24000, `${s}: ${T.bodyBytes(skillText(s))} bytes`);
  }
});

// ------------------------------------------------------------ end to end

const EXPECT = {
  agy: { project: ".agents/plugins/normalskills/skills", global: "~/.gemini/config/plugins/normalskills/skills" },
  "antigravity-ide": { project: ".agents/plugins/normalskills/skills", global: "~/.gemini/config/plugins/normalskills/skills" },
  claude: { project: ".claude/skills", global: "~/.claude/skills", rules: { project: "CLAUDE.md", global: "~/.claude/CLAUDE.md" } },
  codex: { project: ".agents/skills", global: "~/.agents/skills", rules: { project: "AGENTS.md", global: "~/.codex/AGENTS.md" } },
  opencode: { project: ".opencode/skills", global: "~/.config/opencode/skills", rules: { project: "AGENTS.md", global: "~/.config/opencode/AGENTS.md" } },
  copilot: { project: ".github/skills", global: "~/.copilot/skills", rules: { project: ".github/copilot-instructions.md", global: "~/.copilot/copilot-instructions.md" } },
  orca: { project: ".agents/skills", global: "~/.agents/skills", rules: { project: "AGENTS.md", global: null } },
};

const at = (p, box) => (p.startsWith("~/") ? path.join(box.home, p.slice(2)) : path.join(box.cwd, p));

for (const target of Object.keys(HOSTS)) {
  for (const scope of ["project", "global"]) {
    test(`install → reinstall → uninstall: ${target} --scope ${scope}`, () => {
      const box = sandbox();
      const host = HOSTS[target];
      const exp = EXPECT[target];
      const skillsDir = at(exp[scope], box);

      const dry = run(["install", "--target", target, "--scope", scope, "--dry-run"], box.cwd, box.home);
      assert.equal(dry.code, 0, dry.out);
      assert.deepEqual(listFiles(box.cwd).concat(listFiles(box.home)), [], "dry run wrote files");

      const first = run(["install", "--target", target, "--scope", scope], box.cwd, box.home);
      assert.equal(first.code, 0, first.out);
      assert.ok(fs.existsSync(path.join(skillsDir, "n-plan", "SKILL.md")), `n-plan not at ${skillsDir}\n${first.out}`);

      // explicit-only, by this host's switch
      const brainstorm = fs.readFileSync(path.join(skillsDir, "n-brainstorm", "SKILL.md"), "utf8");
      if (host.explicit.includes("frontmatter")) assert.match(brainstorm, /^disable-model-invocation: true$/m);
      if (host.explicit.includes("description")) assert.ok(brainstorm.includes(T.EXPLICIT_PREFIX));
      assert.equal(fs.existsSync(path.join(skillsDir, "n-brainstorm", "agents", "openai.yaml")), host.explicit.includes("openai-yaml"));
      assert.doesNotMatch(fs.readFileSync(path.join(skillsDir, "n-plan", "SKILL.md"), "utf8"), /disable-model-invocation/);

      // subagents: native files or inline role briefs, and links that resolve
      const fix = fs.readFileSync(path.join(skillsDir, "n-fix", "SKILL.md"), "utf8");
      if (host.subagents === "inline") {
        assert.equal(T.SPAWN_LEFT_RE.test(fix), false);
        assert.ok(fs.existsSync(path.join(skillsDir, "..", "references", "roles", "scout.md")));
        assert.equal(fs.existsSync(path.join(skillsDir, "..", "agents")), false, "inline host got an agents/ folder");
      } else {
        assert.ok(fs.existsSync(path.join(skillsDir, "..", "agents", "scout.md")));
      }
      for (const m of fix.matchAll(/\]\((\.\.\/\.\.\/[^)#]+)\)|`(\.\.\/\.\.\/[^`]+)`/g)) {
        const rel = m[1] || m[2];
        if (rel.includes("<")) continue; // a placeholder such as roles/<role>.md
        assert.ok(fs.existsSync(path.join(skillsDir, "n-fix", rel)), `n-fix links ${rel}, which is missing`);
      }

      // rules
      const rulesPath = exp.rules && exp.rules[scope];
      if (host.rules[scope] === "plugin") assert.ok(fs.existsSync(path.join(skillsDir, "..", "rules", "core.md")));
      else if (rulesPath) assert.match(fs.readFileSync(at(rulesPath, box), "utf8"), /skills:begin[\s\S]*run the check command[\s\S]*skills:end/);

      // reinstall updates our own files instead of keeping them
      const again = run(["install", "--target", target, "--scope", scope], box.cwd, box.home);
      assert.equal(again.code, 0, again.out);
      assert.doesNotMatch(again.out, /kept \(not ours/);
      if (rulesPath) assert.equal((fs.readFileSync(at(rulesPath, box), "utf8").match(/skills:begin/g) || []).length, 1);

      const un = run(["uninstall", "--target", target, "--scope", scope], box.cwd, box.home);
      assert.equal(un.code, 0, un.out);
      assert.equal(fs.existsSync(path.join(skillsDir, "n-plan")), false, un.out);
      if (rulesPath) assert.equal(fs.existsSync(at(rulesPath, box)), false, "rules file created by install should be gone");
      fs.rmSync(box.root, { recursive: true, force: true });
    });
  }
}

test("a user's own skill and rules survive install and uninstall", () => {
  const box = sandbox();
  const theirs = path.join(box.home, ".agents", "skills", "n-plan", "SKILL.md");
  fs.mkdirSync(path.dirname(theirs), { recursive: true });
  fs.writeFileSync(theirs, "---\nname: n-plan\ndescription: mine\n---\nmine\n");
  const rules = path.join(box.home, ".codex", "AGENTS.md");
  fs.mkdirSync(path.dirname(rules), { recursive: true });
  fs.writeFileSync(rules, "# mine\n");

  const r = run(["install", "--target", "codex", "--scope", "global"], box.cwd, box.home);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /n-plan\s+.*not installed by this tool/);
  assert.equal(fs.readFileSync(theirs, "utf8"), "---\nname: n-plan\ndescription: mine\n---\nmine\n");
  assert.match(fs.readFileSync(rules, "utf8"), /^# mine\n[\s\S]*skills:begin/);

  assert.equal(run(["uninstall", "--target", "codex", "--scope", "global"], box.cwd, box.home).code, 0);
  assert.ok(fs.existsSync(theirs));
  assert.equal(fs.readFileSync(rules, "utf8"), "# mine\n");
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("codex and orca share .agents: removing one keeps what the other still uses", () => {
  const box = sandbox();
  assert.equal(run(["install", "-t", "codex,orca"], box.cwd, box.home).code, 0);
  assert.equal(run(["uninstall", "-t", "codex"], box.cwd, box.home).code, 0);
  assert.ok(fs.existsSync(path.join(box.cwd, ".agents", "skills", "n-plan", "SKILL.md")));
  assert.match(fs.readFileSync(path.join(box.cwd, "AGENTS.md"), "utf8"), /skills:begin/);
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("a 0.5 plugin folder without a manifest is updated in place, old skill names included", () => {
  const box = sandbox();
  const plugin = path.join(box.cwd, ".agents", "plugins", "skills");
  fs.mkdirSync(path.join(plugin, "skills", "plan"), { recursive: true });
  fs.writeFileSync(path.join(plugin, "plugin.json"), JSON.stringify({ name: "skills", version: "0.5.0" }));
  fs.writeFileSync(path.join(plugin, "skills", "plan", "SKILL.md"), "old");
  const r = run(["install", "--target", "agy"], box.cwd, box.home);
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /kept \(not ours/);
  assert.equal(fs.existsSync(path.join(plugin, "skills", "plan")), false, r.out);
  assert.notEqual(fs.readFileSync(path.join(plugin, "skills", "n-plan", "SKILL.md"), "utf8"), "old");
  assert.equal(JSON.parse(fs.readFileSync(path.join(plugin, "plugin.json"), "utf8")).name, "normalskills");
  assert.equal(fs.existsSync(path.join(box.cwd, ".agents", "plugins", "normalskills")), false, "legacy upgrade created a duplicate plugin");
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("upgrading from unprefixed names removes only the old folders this tool wrote", () => {
  const box = sandbox();
  const skills = path.join(box.cwd, ".agents", "skills");
  fs.mkdirSync(path.join(skills, "plan", "references"), { recursive: true });
  fs.writeFileSync(path.join(skills, "plan", "SKILL.md"), "old");
  fs.writeFileSync(path.join(skills, "plan", "references", "x.md"), "old");
  fs.mkdirSync(path.join(skills, "fix"), { recursive: true });
  fs.writeFileSync(path.join(skills, "fix", "SKILL.md"), "mine");
  const manifest = path.join(skills, ".skills-manifest.codex.json");
  fs.writeFileSync(manifest, JSON.stringify({ base: box.cwd, files: [".agents/skills/plan/SKILL.md", ".agents/skills/plan/references/x.md"] }));

  const dry = run(["install", "--target", "codex", "--dry-run"], box.cwd, box.home);
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /would remove plan /);
  assert.ok(fs.existsSync(path.join(skills, "plan", "SKILL.md")), "dry run removed a file");

  const r = run(["install", "--target", "codex"], box.cwd, box.home);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /removed plan /);
  assert.equal(fs.existsSync(path.join(skills, "plan")), false, r.out);
  assert.ok(fs.existsSync(path.join(skills, "n-plan", "SKILL.md")));
  assert.equal(fs.readFileSync(path.join(skills, "fix", "SKILL.md"), "utf8"), "mine", "a folder this tool never wrote was touched");
  const files = JSON.parse(fs.readFileSync(manifest, "utf8")).files;
  assert.equal(files.some((f) => f.startsWith(".agents/skills/plan/")), false, "manifest still lists removed files");
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("upgrading one of two hosts that share .agents clears the old names from both manifests", () => {
  const box = sandbox();
  const skills = path.join(box.cwd, ".agents", "skills");
  fs.mkdirSync(path.join(skills, "plan"), { recursive: true });
  fs.writeFileSync(path.join(skills, "plan", "SKILL.md"), "old");
  const old = { base: path.join(box.cwd, ".agents"), files: ["skills/plan/SKILL.md"] };
  for (const t of ["codex", "orca"]) fs.writeFileSync(path.join(skills, `.skills-manifest.${t}.json`), JSON.stringify(old));

  assert.equal(run(["install", "--target", "codex"], box.cwd, box.home).code, 0);
  assert.equal(fs.existsSync(path.join(skills, "plan")), false);
  const orca = JSON.parse(fs.readFileSync(path.join(skills, ".skills-manifest.orca.json"), "utf8"));
  assert.deepEqual(orca.files, [], "orca's manifest still claims the removed old-name files");

  // A skill the user writes there afterwards is theirs, and the other host's upgrade keeps it.
  fs.mkdirSync(path.join(skills, "plan"));
  fs.writeFileSync(path.join(skills, "plan", "SKILL.md"), "mine");
  assert.equal(run(["install", "--target", "orca"], box.cwd, box.home).code, 0);
  assert.equal(fs.readFileSync(path.join(skills, "plan", "SKILL.md"), "utf8"), "mine");
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("auto detection refuses an empty or shared .agents project, but accepts one host", () => {
  const box = sandbox();
  const empty = run(["install", "--dry-run"], box.cwd, box.home);
  assert.equal(empty.code, 1);
  assert.match(empty.out, /choose --target/);
  fs.mkdirSync(path.join(box.cwd, ".agents"));
  assert.equal(run(["install", "--dry-run"], box.cwd, box.home).code, 1);
  fs.mkdirSync(path.join(box.cwd, ".codex"));
  const codex = run(["install", "--dry-run"], box.cwd, box.home);
  assert.equal(codex.code, 0, codex.out);
  assert.match(codex.out, /--target codex/);
  fs.mkdirSync(path.join(box.cwd, ".claude"));
  assert.equal(run(["install", "--dry-run"], box.cwd, box.home).code, 1);
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("the rename preserves unrelated plugins named skills", () => {
  const box = sandbox();
  const other = path.join(box.cwd, ".agents", "plugins", "skills");
  fs.mkdirSync(other, { recursive: true });
  fs.writeFileSync(path.join(other, "plugin.json"), JSON.stringify({ name: "someone-else" }));
  const result = run(["install", "--target", "agy"], box.cwd, box.home);
  assert.equal(result.code, 0, result.out);
  assert.equal(JSON.parse(fs.readFileSync(path.join(other, "plugin.json"), "utf8")).name, "someone-else");
  assert.ok(fs.existsSync(path.join(box.cwd, ".agents", "plugins", "normalskills", "plugin.json")));
  fs.rmSync(box.root, { recursive: true, force: true });
});

test("refuses to install into the repo itself, and --strict fails on the 24 KB cap", () => {
  const box = sandbox();
  const self = run(["install", "--target", "codex", "--dest", path.join(SRC, "x")], box.cwd, box.home);
  assert.equal(self.code, 1);
  assert.match(self.out, /this repo itself/);
  // No shipped skill exceeds the cap, so --strict runs against a copy of this repo with one oversized skill added.
  const copy = path.join(box.root, "src-copy");
  const skip = new Set([".git", "node_modules", "docs", "test", "plans"]);
  fs.cpSync(SRC, copy, { recursive: true, filter: (p) => !skip.has(path.basename(p)) || path.dirname(p) !== SRC });
  fs.mkdirSync(path.join(copy, "skills", "n-oversized"));
  fs.writeFileSync(path.join(copy, "skills", "n-oversized", "SKILL.md"), `---\nname: n-oversized\ndescription: Test fixture.\n---\n${"x".repeat(24001)}\n`);
  const r = spawnSync(process.execPath, [path.join(copy, "bin", "install.js"), "install", "--target", "agy", "--strict", "--dry-run", "--no-anim", "--home", box.home], {
    cwd: box.cwd, encoding: "utf8", env: Object.assign({}, process.env, { NO_COLOR: "1", SKILLS_NO_ANIM: "1" }),
  });
  const strict = { code: r.status, out: (r.stdout || "") + (r.stderr || "") };
  assert.equal(strict.code, 1);
  assert.match(strict.out, /n-oversized.*24000/);
  assert.equal(run(["install", "--target", "agy", "--strict", "--dry-run"], box.cwd, box.home).code, 0);
  const old = run(["install", "--target", "./somewhere"], box.cwd, box.home);
  assert.match(old.out, /--target now names a host/);
  fs.rmSync(box.root, { recursive: true, force: true });
});
