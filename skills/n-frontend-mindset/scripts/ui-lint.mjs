#!/usr/bin/env node
// ui-lint: deterministic checks for frontend source files (HTML, CSS, JSX/TSX, Vue, Svelte, Astro).
// No dependencies, Node 16+. Reads files only; never edits them.
//
//   node ui-lint.mjs [paths...] [--json] [--no-fail] [--rules]
//
// Exit code 1 when any `error` is found (unless --no-fail). Suppress one finding with a comment
// containing `ui-lint-ignore` (optionally followed by the rule id) on the same or the previous line.

import fs from "node:fs";
import path from "node:path";

const RULES = {
  "side-stripe": ["error", "Coloured border on one side only (>1px). Use a full border, a tinted background or a leading icon."],
  "gradient-text": ["error", "Gradient text (background-clip: text with a gradient). Use one solid colour; emphasise with weight or size."],
  "outline-removed": ["error", "Focus outline removed and the file has no :focus-visible style. Keyboard users lose their place."],
  "viewport-zoom-blocked": ["error", "Viewport meta blocks zoom (user-scalable=no or maximum-scale=1). WCAG 1.4.4."],
  "img-no-alt": ["error", "<img> without an alt attribute. Use alt=\"\" for decorative images."],
  "icon-only-no-name": ["error", "Button or link with only an icon/symbol and no aria-label, aria-labelledby or title."],
  "label-not-in-name": ["error", "aria-label does not contain the visible text (WCAG 2.5.3 Label in Name). Speech users say what they see."],
  "z-index-arbitrary": ["warn", "z-index of 1000 or more. Use a named scale: dropdown, sticky, backdrop, modal, toast, tooltip."],
  "bounce-easing": ["warn", "Overshooting easing (bounce/elastic/back). Use ease-out-quart/quint/expo."],
  "layout-transition": ["warn", "Transition on a layout property or `all`. Animate transform and opacity instead."],
  "reduced-motion-missing": ["warn", "Animations or transitions found but no prefers-reduced-motion handling anywhere in the scanned files."],
  "over-round": ["warn", "border-radius of 32px or more on a box. Cards top out around 12–16px; full pills are fine for chips and buttons."],
  "ghost-card": ["warn", "1px border plus a wide soft shadow (blur ≥16px) on the same element. Pick one."],
  "repeating-stripes": ["warn", "repeating-linear-gradient stripe background: decoration without meaning."],
  "tiny-text": ["warn", "Font size below 12px. Hard to read; also check contrast."],
  "tight-tracking": ["warn", "letter-spacing tighter than -0.04em: letters start to touch."],
  "justified-text": ["warn", "text-align: justify creates uneven word gaps (rivers) on the web."],
  "native-select": ["warn", "Native <select>: its popup is drawn by the OS and ignores the design system. Use the shared Select component, or record why native was chosen."],
  "native-date": ["warn", "Native date input: the picker is drawn by the browser. Use the shared date picker, or record why native was chosen."],
  "click-on-non-interactive": ["warn", "Click handler on a div/span without a role. Use <button> or <a>, or add role, tabindex and key handling."],
  "positive-tabindex": ["warn", "tabindex greater than 0 breaks the natural focus order."],
  "hard-coded-colors": ["warn", "Many raw colour literals in one non-token file. Move them to design tokens."],
};

const CODE_EXT = new Set([".css", ".scss", ".less", ".html", ".htm", ".jsx", ".tsx", ".js", ".ts", ".mjs", ".vue", ".svelte", ".astro"]);
const SKIP_DIR = new Set(["node_modules", ".git", "dist", "build", "out", ".next", ".nuxt", ".svelte-kit", "coverage", "vendor", ".turbo", ".cache"]);
const STYLE_EXT = new Set([".css", ".scss", ".less"]);

function walk(target, out) {
  let st;
  try { st = fs.statSync(target); } catch { return; }
  if (st.isDirectory()) {
    if (SKIP_DIR.has(path.basename(target))) return;
    for (const name of fs.readdirSync(target)) walk(path.join(target, name), out);
  } else if (CODE_EXT.has(path.extname(target).toLowerCase()) && !/\.min\.(js|css)$/i.test(target) && st.size < 2_000_000) {
    out.push(target);
  }
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function isIgnored(lines, line, rule) {
  for (const l of [lines[line - 1], lines[line - 2]]) {
    if (!l) continue;
    const m = l.match(/ui-lint-ignore(?:[\s:]+([a-z-]+))?/);
    if (m && (!m[1] || m[1] === rule)) return true;
  }
  return false;
}

// CSS rule blocks: innermost `selector { declarations }` pairs, which also covers rules nested in @media.
function cssBlocks(text) {
  const blocks = [];
  const re = /([^{}]*)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(text))) blocks.push({ selector: m[1].trim(), body: m[2], index: m.index + m[1].length });
  return blocks;
}

// Style source of a file: whole file for stylesheets, <style> blocks for markup files.
function styleSources(file, text) {
  if (STYLE_EXT.has(path.extname(file).toLowerCase())) return [{ css: text, offset: 0 }];
  const out = [];
  const re = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(text))) out.push({ css: m[1], offset: m.index + m[0].indexOf(m[1]) });
  // CSS-in-JS template literals: styled.div`...`, css`...`
  const tpl = /\b(?:styled(?:\.\w+|\([^)]*\))|css|createGlobalStyle|keyframes)\s*`([\s\S]*?)`/g;
  while ((m = tpl.exec(text))) out.push({ css: `x{${m[1]}}`, offset: m.index });
  return out;
}

function px(value) {
  const m = String(value).match(/(-?\d*\.?\d+)\s*(px|rem|em)?/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === "rem" || m[2] === "em" ? n * 16 : n;
}

// Read a markup start tag from `<` with quote and {} awareness (JSX attributes contain `>`).
function readTag(text, start) {
  let depth = 0, quote = null;
  for (let i = start + 1; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === "`") { quote = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && depth <= 0) return { end: i, attrs: text.slice(start, i + 1) };
  }
  return null;
}

function attr(tag, name) {
  const re = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{\\s*["'\`]([^"'\`]*)["'\`]\\s*\\}|\\{([^}]*)\\})`, "i");
  const m = tag.match(re);
  if (!m) return new RegExp(`(?:^|\\s)${name}(?=[\\s/>])`, "i").test(tag) ? { literal: "", dynamic: false } : null;
  if (m[4] !== undefined) return /^\s*-?\d+\s*$/.test(m[4]) ? { literal: m[4].trim(), dynamic: false } : { literal: null, dynamic: true };
  return { literal: m[1] ?? m[2] ?? m[3] ?? "", dynamic: false };
}

// Remove markup tags (quote and {} aware), keeping only text and {expressions} between them.
function stripTags(html) {
  let out = "";
  for (let i = 0; i < html.length; i++) {
    if (html[i] === "<" && /[A-Za-z/!]/.test(html[i + 1] || "")) {
      const tag = readTag(html, i);
      if (tag) { out += " "; i = tag.end; continue; }
    }
    out += html[i];
  }
  return out;
}

const norm = (s) => s.toLowerCase().replace(/&[a-z]+;/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function lintFile(file, text, report, project) {
  const lower = path.basename(file).toLowerCase();
  const isTokenFile = /token|theme|variables|vars|palette|colors?\.(css|scss|js|ts)/.test(lower);

  // ---- styles ----
  for (const src of styleSources(file, text)) {
    const blocks = cssBlocks(src.css);
    const fileHasFocusVisible = /:focus-visible/.test(text);
    for (const b of blocks) {
      const at = src.offset + b.index;
      const decl = b.body;
      const get = (prop) => {
        const m = decl.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`, "i"));
        return m ? m[1].trim() : null;
      };
      for (const side of ["border-left", "border-right", "border-inline-start", "border-inline-end"]) {
        const v = get(side) ?? get(`${side}-width`);
        if (v && !/none|hidden|^0/.test(v)) { const n = px(v); if (n !== null && n > 1) report("side-stripe", at); }
      }
      if (/background-clip\s*:\s*text/i.test(decl) && /gradient\(/i.test(decl)) report("gradient-text", at);
      const focusReplaced = /:focus/.test(b.selector) && /box-shadow|border(-color)?\s*:|outline-offset/i.test(decl);
      // `main:focus` / `.content:focus` style programmatic focus targets (skip links); only interactive ones matter.
      const nonInteractiveFocus = /:focus/.test(b.selector) &&
        !/(^|[\s,>+~(])(\*|button|a|input|select|textarea|summary|\[role[^\]]*\]|\.btn[\w-]*|\.button[\w-]*|\.link[\w-]*)?:focus(?!-)/.test(b.selector);
      if (/outline\s*:\s*(none|0)\b/i.test(decl) && !fileHasFocusVisible && !focusReplaced && !nonInteractiveFocus) report("outline-removed", at);
      const z = get("z-index");
      if (z && /^\d+$/.test(z) && parseInt(z, 10) >= 1000) report("z-index-arbitrary", at);
      for (const m of decl.matchAll(/cubic-bezier\(([^)]*)\)/gi)) {
        const p = m[1].split(",").map(Number);
        if (p.length === 4 && (p[1] < 0 || p[1] > 1 || p[3] < 0 || p[3] > 1)) report("bounce-easing", at);
      }
      const tr = [get("transition"), get("transition-property")].filter(Boolean).join(",");
      if (tr && /(^|[\s,])(all|width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*|max-height|max-width)\b/i.test(tr.replace(/\d*\.?\d+m?s/g, ""))) report("layout-transition", at);
      if (/(^|[;\s])(animation|transition)(-name|-duration)?\s*:/i.test(decl)) project.motion = true;
      const r = get("border-radius");
      if (r && !/%|9{3,}|calc|var\(/.test(r)) {
        const n = px(r.split(/\s+/)[0]);
        if (n !== null && n >= 32 && n < 999) report("over-round", at);
      }
      if (/border\s*:\s*1px\s+solid/i.test(decl)) {
        const sh = get("box-shadow");
        if (sh && !/inset/.test(sh)) {
          const lens = (sh.split(",")[0].match(/-?\d*\.?\d+(px|rem)?/g) || []).map(px);
          if (lens.length >= 3 && lens[2] >= 16) report("ghost-card", at);
        }
      }
      if (/repeating-linear-gradient\(/i.test(decl)) report("repeating-stripes", at);
      const fs_ = get("font-size");
      if (fs_ && !/clamp|var\(|calc/.test(fs_)) { const n = px(fs_); if (n !== null && n > 0 && n < 12) report("tiny-text", at); }
      const ls = get("letter-spacing");
      if (ls && /em/.test(ls) && parseFloat(ls) < -0.04) report("tight-tracking", at);
      if (/text-align\s*:\s*justify/i.test(decl)) report("justified-text", at);
    }
    if (/prefers-reduced-motion/i.test(src.css)) project.reducedMotion = true;
    if (/@keyframes/i.test(src.css)) project.motion = true;
  }
  if (/prefers-reduced-motion|useReducedMotion|reducedMotion\s*[:=]/i.test(text)) project.reducedMotion = true;

  // ---- inline styles and Tailwind classes ----
  for (const m of text.matchAll(/border(Left|Right|InlineStart|InlineEnd)(Width)?\s*:\s*["'`]?(\d+(\.\d+)?)px/g)) if (parseFloat(m[3]) > 1) report("side-stripe", m.index);
  for (const m of text.matchAll(/zIndex\s*:\s*(\d{4,})/g)) report("z-index-arbitrary", m.index);
  for (const m of text.matchAll(/(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g)) {
    const cls = ` ${m[1] ?? m[2] ?? m[3] ?? ""} `;
    if (/\s(?:[a-z]+:)*border-[lrse]-(?:[2-9]|\[\d+px\])\s/.test(cls)) report("side-stripe", m.index);
    if (/\sbg-clip-text\s/.test(cls) && /\sbg-(gradient|linear|radial|conic)-/.test(cls)) report("gradient-text", m.index);
    if (/\sz-\[\d{4,}\]\s/.test(cls)) report("z-index-arbitrary", m.index);
    if (/\stransition-all\s/.test(cls)) report("layout-transition", m.index);
    if (/\stext-\[(?:[0-9]|1[01])px\]\s/.test(cls)) report("tiny-text", m.index);
    if (/\soutline-none\s/.test(cls) && !/focus(-visible)?:(ring|outline|shadow|border)/.test(cls)) report("outline-removed", m.index);
    if (/\s(?:motion-safe|motion-reduce):/.test(cls)) project.reducedMotion = true;
    if (/\s(?:animate-|transition)/.test(cls)) project.motion = true;
  }
  for (const m of text.matchAll(/\bease(?:In|Out|InOut)?(?:Bounce|Elastic|Back)\b|["'](?:bounce|elastic)["']/g)) report("bounce-easing", m.index);

  // ---- markup ----
  if (/<meta[^>]+name=["']viewport["'][^>]*(user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b)/i.test(text)) {
    report("viewport-zoom-blocked", text.search(/<meta[^>]+name=["']viewport/i));
  }
  for (const m of text.matchAll(/<(img|select|input|div|span|button|a|Button|[A-Z]\w*Button)\b/g)) {
    const tag = readTag(text, m.index);
    if (!tag) continue;
    const t = tag.attrs;
    const name = m[1];
    if (name === "img" && !attr(t, "alt") && !/\{\s*\.\.\./.test(t)) report("img-no-alt", m.index);
    if (name === "select") report("native-select", m.index);
    if (name === "input" && /type\s*=\s*["'{]?\s*["']?(date|datetime-local|month|week|time)\b/i.test(t)) report("native-date", m.index);
    if ((name === "div" || name === "span") && /\s(onClick|@click|on:click|v-on:click)\s*=/.test(t) && !attr(t, "role")) report("click-on-non-interactive", m.index);
    const ti = attr(t, "tabindex") || attr(t, "tabIndex");
    if (ti && ti.literal && parseInt(ti.literal, 10) > 0) report("positive-tabindex", m.index);
    const isButton = name === "button" || name === "a" || /Button$/.test(name);
    if (isButton && /\/>$/.test(t)) {
      if (/IconButton$/.test(name) && !(attr(t, "aria-label") || attr(t, "aria-labelledby") || attr(t, "title") || attr(t, "label") || attr(t, "tooltip")) && !/\{\s*\.\.\./.test(t)) report("icon-only-no-name", m.index);
      continue;
    }
    if (isButton) {
      const close = text.indexOf(`</${name}>`, tag.end);
      if (close < 0 || close - tag.end > 4000) continue;
      const inner = text.slice(tag.end + 1, close);
      // A component (<IconButton label=…>) usually turns label/tooltip into aria-label; a native element does not.
      const componentName = /^[A-Z]/.test(name) && (attr(t, "label") || attr(t, "tooltip") || attr(t, "ariaLabel"));
      const hasName = attr(t, "aria-label") || attr(t, "aria-labelledby") || attr(t, "title") || componentName;
      const textOnly = stripTags(inner.replace(/<svg[\s\S]*?<\/svg>/gi, " ")).replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ");
      const dynamicContent = /\{[^}]*\}/.test(textOnly);
      const visible = textOnly;
      const words = norm(visible);
      const hasIcon = /<svg|<[A-Z]\w*(Icon|Svg)\b|<Icon\b|<i\s+class(Name)?=|lucide|heroicon/i.test(inner) || (visible.trim() && !words);
      if (!words && !dynamicContent && hasIcon && !hasName && !/\{\s*\.\.\./.test(t)) report("icon-only-no-name", m.index);
      const al = attr(t, "aria-label");
      if (al && al.literal && words && !dynamicContent && !norm(al.literal).includes(words)) report("label-not-in-name", m.index);
    }
  }

  // Component factories in plain JS: createButton({ label: "Sửa", ariaLabel: "..." }).
  for (const m of text.matchAll(/\b(?:ariaLabel|["']aria-label["'])\s*:\s*(["'`])((?:(?!\1)[\s\S])*?)\1/g)) {
    const from = Math.max(text.lastIndexOf("({", m.index), m.index - 400, 0);
    const endCall = text.indexOf("})", m.index);
    const win = text.slice(from, endCall > 0 && endCall - m.index < 400 ? endCall : m.index + 400);
    const lab = win.match(/(?:^|[\s{,])(?:label|text)\s*:\s*(["'`])((?:(?!\1)[^${}])*)\1/);
    if (lab && norm(lab[2]) && !norm(m[2]).includes(norm(lab[2]))) report("label-not-in-name", m.index);
  }

  // ---- theming ----
  if (!isTokenFile) {
    const scrubbed = text.replace(/:root\s*\{[^}]*\}/g, "").replace(/@theme\s*\{[^}]*\}/g, "");
    const colors = scrubbed.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])|\brgba?\(\s*\d|\bhsla?\(\s*\d|\boklch\(\s*\d/g) || [];
    if (colors.length > 12) report("hard-coded-colors", 0, `${colors.length} raw colour literals`);
  }
}

function main(argv) {
  const flags = new Set(argv.filter((a) => a.startsWith("--")));
  if (flags.has("--rules")) {
    for (const [id, [sev, msg]] of Object.entries(RULES)) console.log(`${sev.padEnd(5)} ${id.padEnd(26)} ${msg}`);
    return 0;
  }
  const targets = argv.filter((a) => !a.startsWith("--"));
  const files = [];
  for (const t of targets.length ? targets : ["."]) walk(path.resolve(t), files);

  const findings = [];
  const project = { motion: false, reducedMotion: false, firstMotionFile: null };
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split("\n");
    const seen = new Set();
    const rel = path.relative(process.cwd(), file) || file;
    const hadMotion = project.motion;
    lintFile(file, text, (rule, index, extra) => {
      const line = lineAt(text, index);
      const key = `${rule}:${line}`;
      if (seen.has(key) || isIgnored(lines, line, rule)) return;
      seen.add(key);
      const [severity, message] = RULES[rule];
      findings.push({ file: rel, line, severity, rule, message: extra ? `${message} (${extra})` : message });
    }, project);
    if (!hadMotion && project.motion && !project.firstMotionFile) project.firstMotionFile = rel;
  }
  if (project.motion && !project.reducedMotion) {
    const [severity, message] = RULES["reduced-motion-missing"];
    findings.push({ file: project.firstMotionFile || ".", line: 1, severity, rule: "reduced-motion-missing", message });
  }

  const errors = findings.filter((f) => f.severity === "error").length;
  const warns = findings.length - errors;
  if (flags.has("--json")) {
    console.log(JSON.stringify({ files: files.length, errors, warnings: warns, findings }, null, 2));
  } else {
    for (const f of findings) console.log(`${f.file}:${f.line}  ${f.severity.padEnd(5)}  ${f.rule}  ${f.message}`);
    console.log(`\nui-lint: ${files.length} files, ${errors} errors, ${warns} warnings`);
  }
  return errors > 0 && !flags.has("--no-fail") ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
