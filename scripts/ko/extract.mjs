// 화면에 나올 만한 영어 문구를 모아 messages/의 키 형식으로 돌려준다.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../..');
const ts = createRequire(path.join(root, 'webview-ui/package.json'))('typescript');
const SKIP_FILE = /(\.test|\.d)\.tsx?$|i18n-ko|browserMock|changelogData|music\/tuneNames/;
const SKIP_ATTR =
  /^(className|style|id|key|type|role|href|src|d|viewBox|fill|stroke|rel|target|variant|icon|size|data-.*|on[A-Z].*|htmlFor|autoComplete|inputMode|enterKeyHint|aria-(controls|labelledby|describedby|haspopup|live|current|orientation))$/;
const letters = (t) => /[A-Za-z]{2}/.test(t);

const jsxText = (raw) => {
  const lines = raw.split(/\r?\n/);
  return lines
    .map((l, i) => {
      let t = l.replace(/\t/g, ' ');
      if (i) t = t.replace(/^ +/, '');
      if (i < lines.length - 1) t = t.replace(/ +$/, '');
      return t;
    })
    .filter(Boolean)
    .join(' ');
};
const decode = (t) =>
  t
    .replace(/&apos;|&#39;|&rsquo;/g, (m) => (m === '&rsquo;' ? '’' : "'"))
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&hellip;/g, '…')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&mdash;/g, '—')
    .replace(/&middot;/g, '·')
    .replace(/&times;/g, '×')
    .replace(/&amp;/g, '&');

export function extract(files) {
  const found = new Map();
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const add = (node, key, kind) => {
      const text = key.trim();
      if (!letters(text.replace(/\{\d+\}|<\d+\/>/g, ''))) return;
      const at = `${path.relative(root, file)}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`;
      const old = found.get(text);
      if (old) {
        if (!old.at.includes(at)) old.at.push(at);
        if (kind !== 'code') old.kind = kind;
      } else found.set(text, { key: text, kind, at: [at] });
    };
    const template = (n) =>
      n.head.text + n.templateSpans.map((s, i) => `{${i}}${s.literal.text}`).join('');
    const visit = (node) => {
      if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
        let text = '';
        let e = 0;
        let v = 0;
        let has = false;
        for (const c of node.children) {
          if (ts.isJsxText(c)) {
            const t = decode(jsxText(c.text));
            if (letters(t)) has = true;
            text += t;
          } else if (ts.isJsxExpression(c)) {
            if (!c.expression) continue;
            if (ts.isStringLiteralLike(c.expression)) text += c.expression.text;
            else text += `{${v++}}`;
          } else text += `<${e++}/>`;
        }
        if (has) add(node, text, 'jsx');
      } else if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
        const text = ts.isTemplateExpression(node) ? template(node) : node.text;
        let p = node.parent;
        while (
          p &&
          (ts.isConditionalExpression(p) ||
            ts.isParenthesizedExpression(p) ||
            ts.isJsxExpression(p) ||
            (ts.isBinaryExpression(p) && !/[=]=/.test(p.operatorToken.getText(source))))
        )
          p = p.parent;
        if (p && ts.isJsxAttribute(p)) {
          if (!SKIP_ATTR.test(p.name.getText(source)) && /[A-Z]| /.test(text))
            add(node, text, 'attr');
        } else if (
          !ts.isImportDeclaration(node.parent) &&
          !ts.isExportDeclaration(node.parent) &&
          !ts.isLiteralTypeNode(node.parent)
        ) {
          let log = false;
          for (let c = node.parent; c; c = c.parent) {
            if (
              ts.isCallExpression(c) &&
              /console\.|(^|\.)log|warn$|debug/.test(c.expression.getText(source))
            )
              log = true;
            if (ts.isJsxAttribute(c) && SKIP_ATTR.test(c.name.getText(source))) log = true;
            if (ts.isBlock(c)) break;
          }
          const human =
            /^[A-Z][a-z'’]+$/.test(text) ||
            (/\s/.test(text.trim()) && /^[A-Z“"'({<]/.test(text.trim()) && /[a-z]{2}/.test(text)) ||
            (p && (ts.isJsxElement(p) || ts.isJsxFragment(p)) && letters(text));
          if (!log && human) add(node, text, 'code');
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return [...found.values()];
}

export function sourceFiles(dir) {
  return fs
    .readdirSync(path.join(root, dir), { recursive: true })
    .map((f) => path.join(root, dir, f))
    .filter((f) => /\.tsx?$/.test(f) && !SKIP_FILE.test(f))
    .sort();
}
export { root };
