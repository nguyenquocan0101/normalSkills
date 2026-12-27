"use strict";
// node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const LINT = path.resolve(__dirname, "..", "skills", "n-frontend-mindset", "scripts", "ui-lint.mjs");

function lint(files, extra = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ui-lint-"));
  for (const [name, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), body);
  }
  const r = spawnSync(process.execPath, [LINT, "--json", ...extra, dir], { encoding: "utf8" });
  fs.rmSync(dir, { recursive: true, force: true });
  return { code: r.status, report: JSON.parse(r.stdout), stderr: r.stderr };
}
const rules = (report) => report.findings.map((f) => f.rule).sort();

test("clean product UI passes with no findings", () => {
  const { code, report } = lint({
    "src/tokens.css": ":root{--primary:#2563eb;--ink:#111827;--surface:#ffffff}",
    "src/app.css": `
      .card{border:1px solid var(--border);border-radius:8px}
      .btn{transition:background-color 150ms ease-out, transform 150ms cubic-bezier(.25,1,.5,1)}
      .btn:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
      .menu{z-index:var(--z-dropdown)}
      @media (prefers-reduced-motion: reduce){.btn{transition:none}}`,
    "src/Row.jsx": `export function Row({ p, onEdit }) {
      return (<tr>
        <td><img src={p.img} alt="" /></td>
        <td><button type="button" onClick={() => onEdit(p)}>Sửa</button></td>
        <td><button type="button" aria-label="Nhập / xuất: Bánh quy" onClick={() => x > 1}>Nhập / xuất</button></td>
        <td><button type="button" aria-label="Xem thêm thao tác" title="Thêm"><svg aria-hidden="true"><path d="M0 0"/></svg></button></td>
      </tr>);
    }`,
  });
  assert.equal(code, 0);
  assert.deepEqual(report.findings, []);
});

test("CSS bans are reported with their rule ids", () => {
  const { code, report } = lint({
    "a.css": `
      .alert{border-left:4px solid red}
      .title{background:linear-gradient(90deg,#f00,#00f);-webkit-background-clip:text;background-clip:text}
      .toast{z-index:9999}
      .pop{transition:transform .3s cubic-bezier(.68,-0.55,.27,1.55)}
      .panel{transition:all .2s}
      .hero{border-radius:40px}
      .ghost{border:1px solid #eee;box-shadow:0 8px 24px rgba(0,0,0,.1)}
      body{background:repeating-linear-gradient(45deg,#fff 0 4px,#eee 4px 8px)}
      .tiny{font-size:10px}
      .h1{letter-spacing:-0.06em}
      p{text-align:justify}
      button:focus{outline:none}`,
  });
  assert.equal(code, 1);
  for (const r of ["side-stripe", "gradient-text", "z-index-arbitrary", "bounce-easing", "layout-transition", "over-round",
    "ghost-card", "repeating-stripes", "tiny-text", "tight-tracking", "justified-text", "outline-removed", "reduced-motion-missing"]) {
    assert.ok(rules(report).includes(r), `expected ${r} in ${rules(report).join(", ")}`);
  }
});

test("pills, focus replacements and token variables are not flagged", () => {
  const { report } = lint({
    "b.css": `.chip{border-radius:9999px}.tag{border-radius:50%}
      .in:focus{outline:none;box-shadow:0 0 0 3px var(--ring)}
      .x{z-index:30;border-left:1px solid var(--line)}
      .app-main:focus{outline:none}`,
  });
  assert.deepEqual(rules(report), []);
});

test("markup accessibility rules: names, label in name, native controls", () => {
  const { code, report } = lint({
    "Actions.jsx": `export default function A({ onDel }) { return (<div>
      <button onClick={() => onDel()}><TrashIcon /></button>
      <button>✎</button>
      <button aria-label="Nhập hoặc xuất kho cho Bánh quy">Nhập / xuất</button>
      <select value="a"><option>a</option></select>
      <input type="date" />
      <div onClick={() => go()}>Open</div>
      <img src="x.png" />
      <a href="/x" tabIndex={2}>Link</a>
      <Button size="sm" onClick={() => adjust(p)} aria-label={\`Nhập hoặc xuất kho cho \${p.name}\`}><Icon name="transfer" size={16} />Nhập/Xuất</Button>
      <Button size="sm" aria-label={\`Sửa sản phẩm \${p.name}\`}><Icon name="edit" />Sửa</Button>
      <IconButton icon="trash" onClick={onDel} />
    </div>); }`,
    "list.js": "createButton({ label: 'Nhập / xuất', iconName: 'swap', ariaLabel: `Nhập hoặc xuất kho cho ${p.name}`, onClick: () => go(p) });\ncreateButton({ label: 'Sửa', ariaLabel: `Sửa sản phẩm ${p.name}` });",
    "index.html": `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">`,
  });
  assert.equal(code, 1);
  const got = rules(report);
  assert.equal(got.filter((r) => r === "icon-only-no-name").length, 3);
  assert.equal(got.filter((r) => r === "label-not-in-name").length, 3);
  for (const r of ["label-not-in-name", "native-select", "native-date", "click-on-non-interactive", "img-no-alt", "positive-tabindex", "viewport-zoom-blocked"]) {
    assert.ok(got.includes(r), `expected ${r} in ${got.join(", ")}`);
  }
});

test("Tailwind classes and inline styles are checked", () => {
  const { report } = lint({
    "Card.tsx": `export const C = () => <div className="border-l-4 border-blue-500 p-4">
      <h1 className="bg-gradient-to-r from-pink-500 to-violet-500 bg-clip-text text-transparent">Hi</h1>
      <div className="z-[9999] transition-all" style={{ borderLeft: "3px solid red", zIndex: 99999 }} />
    </div>;`,
  });
  const got = rules(report);
  for (const r of ["side-stripe", "gradient-text", "z-index-arbitrary", "layout-transition"]) assert.ok(got.includes(r), `expected ${r} in ${got.join(", ")}`);
});

test("ui-lint-ignore comments and --no-fail", () => {
  const { code, report } = lint({ "c.css": "/* ui-lint-ignore side-stripe */\n.quote{border-left:3px solid #999}" }, ["--no-fail"]);
  assert.equal(code, 0);
  assert.deepEqual(rules(report), []);
});

test("node_modules and build output are skipped", () => {
  const { report } = lint({ "node_modules/x/a.css": ".a{z-index:9999}", "dist/b.css": ".b{z-index:9999}" });
  assert.equal(report.files, 0);
});

test("a component's label prop names an icon button; a native button's does not", () => {
  const { report } = lint({
    "Row.jsx": `export function Row({ p, open }) { return (<div>
      <IconButton label={'Lịch sử tồn kho ' + p.name} onClick={() => open(p)}><HistoryIcon /></IconButton>
      <Tooltip><MenuButton tooltip="Thao tác khác"><MoreIcon /></MenuButton></Tooltip>
      <button label="Xóa"><TrashIcon /></button>
    </div>); }`,
  });
  assert.deepEqual(report.findings.map((f) => `${f.rule}:${f.line}`), ["icon-only-no-name:4"]);
});
