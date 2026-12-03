// Generiše src/tokens/tokens.css i src/tokens/index.ts iz src/tokens/tokens.json.
// CI provjerava da su generisani fajlovi ažurni (npm run tokens && git diff --exit-code).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '../src/tokens');
const t = JSON.parse(readFileSync(join(dir, 'tokens.json'), 'utf8'));
const strip = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('$')));
const HEAD = '/* GENERISANO iz tokens.json (npm run tokens -w packages/ui). Ne mijenjati ručno. */\n';

const root = [];
for (const [scale, vals] of Object.entries(strip(t.color))) for (const [k, v] of Object.entries(strip(vals))) root.push(`--mtto-${scale}-${k}: ${v};`);
for (const [k, v] of Object.entries(t.radius)) root.push(`--mtto-radius-${k}: ${v};`);
for (const [k, v] of Object.entries(t.shadow)) root.push(`--mtto-shadow-${k}: ${v};`);
for (const [k, v] of Object.entries(t.font)) root.push(`--mtto-font-${k}: ${v};`);
for (const [k, [size, lh]] of Object.entries(strip(t.text))) root.push(`--mtto-text-${k}: ${size};`, `--mtto-leading-${k}: ${lh};`);
for (const [k, v] of Object.entries(t.layout)) root.push(`--mtto-${k}: ${v};`);
for (const [k, v] of Object.entries(t.motion)) root.push(`--mtto-motion-${k}: ${v};`);

const block = (sel, lines) => `${sel} {\n${lines.map((l) => `  ${l}`).join('\n')}\n}\n`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
const scaleVars = (name) => Object.entries(t.color[name]).flatMap(([k, v]) => [`--br-${k}: ${v};`, `--br-rgb-${k}: ${rgb(v)};`]);
const brand = (theme) => [...scaleVars(t.brand[theme]), `--br-ring: ${t.brand.ring[theme]};`, `--br-ring2: ${t.brand.ring2[theme]};`];
const btn = ([bg, hover]) => [`--cms-accent: ${bg};`, `--cms-accent-hover: ${hover};`];
const accents = Object.entries(strip(t.brand.cmsAccents)).map(([name, a]) =>
  block(`.cms-theme.cms-accent-${name}`, [...scaleVars(a.scale), `--br-ring: ${a.ring};`, `--br-ring2: ${a.ring.replace('.25)', '.4)')};`, ...btn(a.button)])).join('');
const green = Object.entries(t.color.green).map(([k, v]) => `--gr-${k}: ${v};`);

const css = HEAD + block(':root', root) + '\n/* Brand skala: CMS = tamnoplava portala, javni portal = plava; .cms-accent-* = izbor korisnika u CMS-u */\n' + block('.cms-theme', [...brand('cms'), ...btn(t.brand.cmsButton)]) + block('.uui-theme', brand('portal')) + block('.cms-theme, .uui-theme', green) + accents;
writeFileSync(join(dir, 'tokens.css'), css);

const ts = `${HEAD}export const tokens = ${JSON.stringify({ color: Object.fromEntries(Object.entries(strip(t.color)).map(([k, v]) => [k, strip(v)])), radius: t.radius, shadow: t.shadow, font: t.font, text: strip(t.text), layout: t.layout, motion: t.motion }, null, 2)} as const;\n\nexport type ColorScale = keyof typeof tokens.color;\n/** CSS varijabla za token, npr. cssVar('gray', 600) → var(--mtto-gray-600) */\nexport const cssVar = (scale: ColorScale, step: string | number) => \`var(--mtto-\${scale}-\${step})\`;\n`;
writeFileSync(join(dir, 'index.ts'), ts);
console.log(`tokeni: ${root.length} varijabli + brand teme`);
