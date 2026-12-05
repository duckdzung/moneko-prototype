import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const tokens = read('src/styles/tokens.css');
const theme = read('src/styles/theme.css');
const entries = [...tokens.matchAll(/(--mk-[\w-]+):\s*([^;]+);/g)];
const vars = new Map(entries.map(m => [m[1], m[2].trim()]));
function resolve(name, seen = new Set()) {
  assert.ok(vars.has(name), 'Missing ' + name);
  assert.ok(!seen.has(name), 'Token cycle ' + name);
  seen.add(name);
  const value = vars.get(name);
  const alias = value.match(/^var\((--mk-[\w-]+)\)$/);
  return alias ? resolve(alias[1], seen) : value;
}
function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
}
const ratio = (a, b) => {
  const x = luminance(resolve('--mk-' + a)), y = luminance(resolve('--mk-' + b));
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
};
test('DUC-15: approved semantic palette and separate business/status roles', () => {
  assert.equal(vars.size, entries.length, 'No duplicate token names');
  const expected = {"primary":"#80604B","primary-hover":"#694C39","primary-pressed":"#59402F","secondary":"#D8C1AA","accent":"#D9A05B","background":"#F8F4ED","surface":"#FFFFFF","surface-muted":"#EDE1D3","border":"#DED5CB","input-border":"#947F6D","foreground":"#423329","foreground-muted":"#756559","on-primary":"#FFFFFF","disabled-bg":"#E5DED6","disabled-text":"#82766A","focus":"#80604B","income":"#26794F","income-bg":"#E8F3EA","success":"#26794F","success-bg":"#E8F3EA","expense":"#B24949","expense-bg":"#FBECE9","danger":"#B24949","danger-bg":"#FBECE9","warning":"#946018","warning-bg":"#FCF0D9","info":"#416A91","info-bg":"#E8EFF7","neutral":"#756559","neutral-bg":"#F0EBE5","category-green":"#26794F","category-green-bg":"#E8F3EA","category-pink":"#B24949","category-pink-bg":"#FBECE9","category-amber":"#946018","category-amber-bg":"#FCF0D9","category-blue":"#416A91","category-blue-bg":"#E8EFF7","category-oat":"#80604B","category-oat-bg":"#EDE1D3","category-neutral":"#756559","category-neutral-bg":"#F0EBE5","chart-income":"#26794F","chart-expense":"#B24949","chart-warning":"#946018"};
  for (const [name, value] of Object.entries(expected)) assert.equal(resolve('--mk-' + name), value);
  assert.ok(vars.has('--mk-expense') && vars.has('--mk-danger'));
  assert.ok(vars.has('--mk-income') && vars.has('--mk-success'));
  for (const name of vars.keys()) resolve(name);
});
test('DUC-15: approved contrast pairs and explicitly recorded exceptions', () => {
  for (const [a,b] of [['on-primary','primary'],['on-primary','primary-hover'],['on-primary','primary-pressed'],['foreground','background'],['foreground-muted','background'],['income','income-bg'],['expense','expense-bg'],['success','success-bg'],['danger','danger-bg'],['warning','warning-bg'],['info','info-bg'],['neutral','neutral-bg']])
    assert.ok(ratio(a,b) >= 4.5, a + '/' + b);
  assert.ok(ratio('input-border','surface') >= 3);
  assert.ok(ratio('focus','surface') >= 3);
  assert.ok(ratio('foreground-muted','surface-muted') < 4.5);
  assert.ok(ratio('primary','surface-muted') < 4.5);
  assert.ok(ratio('on-primary','accent') < 4.5);
});
test('DUC-15: responsive token mappings and migrated CSS color boundaries', () => {
  assert.match(theme, /--breakpoint-mk-tablet:\s*48rem/);
  assert.match(theme, /--breakpoint-mk-desktop:\s*64rem/);
  for (const [name,value] of [['target','44px'],['sidebar-width','240px'],['bottom-nav-height','64px'],['dialog-width','480px'],['content-width','1280px']]) assert.equal(resolve('--mk-' + name),value);
  for (const path of ["src/styles/ProductBase.module.css","src/styles/TransactionSurface.module.css","src/styles/DetailRecurringSurface.module.css","src/styles/AccountSurface.module.css","src/styles/CategorySurface.module.css"]) {
    const css=read(path);
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|oklch)\(/i);
    for (const m of css.matchAll(/var\((--mk-[\w-]+)\)/g)) resolve(m[1]);
  }
  const overview=["src/styles/ProductBase.module.css","src/styles/TransactionSurface.module.css","src/styles/DetailRecurringSurface.module.css","src/styles/AccountSurface.module.css"].map(read).join('\n');
  for (const pattern of [/max-width:767px/,/max-width:1023px/,/min-width:1024px/]) assert.match(overview,pattern);
  assert.match(read('src/index.css'), /@import '\.\/styles\/tokens\.css';/);
  assert.match(theme, /--color-mk-income:\s*var\(--mk-income\)/);
});
