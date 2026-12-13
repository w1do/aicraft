import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOURCE = join(ROOT, 'public/assets');
const TARGET = join(ROOT, 'src/shared/ui/icon/icons.generated.ts');
const SECTIONS = ['common', 'features', 'security', 'niches'];
const SHAPES = new Set(['path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon']);
const COLOUR = /\b(fill|stroke)="(black|#000|#000000|#0f0f0f|#111111)"/gi;

function readIcon(path) {
  const markup = readFileSync(path, 'utf8');
  const root = markup.match(/<svg\b([^>]*)>/);
  if (!root) throw new Error(`${path}: нет корневого <svg>`);

  const viewBox = root[1].match(/viewBox="([^"]+)"/)?.[1];
  if (!viewBox) throw new Error(`${path}: нет viewBox`);

  const body = markup
    .slice(root.index + root[0].length, markup.lastIndexOf('</svg>'))
    .replace(COLOUR, '$1="currentColor"')
    .replace(/\s+/g, ' ')
    .trim();

  if (/<(style|defs|script|use|image|foreignObject)\b/i.test(body)) throw new Error(`${path}: недопустимая разметка`);
  if (/\b(fill|stroke)="(?!none|currentColor)/i.test(body)) throw new Error(`${path}: остался свой цвет`);

  for (const [, tag] of body.matchAll(/<([a-z]+)\b/g)) {
    if (!SHAPES.has(tag)) throw new Error(`${path}: недопустимый элемент <${tag}>`);
  }

  return { viewBox, body };
}

const icons = new Map();
for (const section of SECTIONS) {
  for (const file of readdirSync(join(SOURCE, section)).sort()) {
    if (!file.endsWith('.svg')) continue;
    const name = file.slice(0, -4);
    if (icons.has(name)) throw new Error(`иконка ${name} встречается дважды`);
    icons.set(name, readIcon(join(SOURCE, section, file)));
  }
}

const entries = [...icons.keys()]
  .sort()
  .map((name) => {
    const { viewBox, body } = icons.get(name);
    return `  '${name}': { viewBox: '${viewBox}', body: \`${body}\` },`;
  });

writeFileSync(TARGET, `export const icons = {\n${entries.join('\n')}\n} as const;\n`);
console.log(`иконок: ${icons.size}`);
