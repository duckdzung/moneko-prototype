import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? walk(path) : [relative(root, path).replaceAll('\\', '/')];
});
const sources = walk(join(root, 'src'));
const cssFiles = sources.filter((path) => path.endsWith('.css'));
const sourceFiles = sources.filter((path) => /\.(tsx|ts|jsx|js)$/.test(path));
const legacy = new Set(['src/index.css']);
const migrated = new Set(["src/styles/ProductBase.module.css","src/styles/TransactionSurface.module.css","src/styles/DetailRecurringSurface.module.css","src/styles/AccountSurface.module.css","src/styles/CategorySurface.module.css"]);
const migratedGroup = path => path.endsWith('CategorySurface.module.css') ? 'categories' : 'product';
const splitSelectors = selector => {
  const parts=[];let depth=0,start=0;
  for(let i=0;i<selector.length;i++){const c=selector[i];if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;if(c===','&&depth===0){parts.push(selector.slice(start,i).trim());start=i+1;}}
  parts.push(selector.slice(start).trim());return parts;
};
// Undo only the local scope and global hook wrappers for comparison with the pre-migration ratchet.
const oldSelector = selector => splitSelectors(selector).map(part => part
  .replace(/^:where\(\.scope\)\s+/,'').replace(/^\.scope(?=$|[\s>+~:.\[])/,'.mk')
  .replace(/:global\((\.[\w-]+)\)/g,'$1')).join(',');
const assertMigratedScope = (selector,path) => {
  for(const part of splitSelectors(selector)){
    assert.match(part,/^(?:\.scope(?=$|[\s>+~:.\[])|:where\(\.scope\)\s+)/,path+': selector lacks local owner');
    const remaining=part.replace(/^(?:\.scope|:where\(\.scope\)\s+)/,'').replace(/:global\(\.[\w-]+\)/g,'');
    assert.doesNotMatch(remaining,/\.[a-zA-Z_][\w-]*|:global\b/,path+': unowned class or global block');
  }
};
const centralized = new Set(['src/styles/tokens.css', 'src/styles/theme.css']);
const rawColors = /#(?:[\da-fA-F]{8}|[\da-fA-F]{6}|[\da-fA-F]{4}|[\da-fA-F]{3})\b|(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch|color)\([^)]*\)/g;
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
function bag(text) {
  const result = new Map();
  for (const match of text.matchAll(rawColors)) {
    const value = match[0].toLowerCase();
    result.set(value, (result.get(value) ?? 0) + 1);
  }
  return result;
}
function assertWithin(text, budget, path) {
  for (const [value, count] of bag(text)) {
    assert.ok(count <= (budget[value] ?? 0), path + ': unapproved color ' + value + ' (' + count + ')');
  }
}
// Exact value/count ceilings; removals are allowed, new colors require review.
const legacyColors = {}; // DUC-23: all reset/image colors centralized; no raw legacy color allowance remains.
const brandColors = {"#80604b":10,"#b68e70":2,"#d8c1aa":3,"#f8f4ed":2,"#d9a99b":3,"#423329":2,"#d9a05b":3,"#694c39":2,"#ede1d3":2};
const importantAllow = {
  "product": [
    ".mk-sub { margin:0 0 var(--mk-space-16)!important }",
    ".mk * { transition:none!important }",
    ".mk-category-choice:hover,.mk-category-toggle:hover { background:var(--mk-background)!important }"
  ],
  "categories": [
    ".mk-category-group:has(.mk-category-menu),.mk-category-child-list li:has(.mk-category-menu) { z-index:24!important }",
    ".mk-category-group,.mk-category-child-list li { transition:none!important }"
  ]
};
// Legacy bridge debt ceilings; allow removal, not new generic/global rules.
const ruleBudget = {
  "src/styles/ProductBase.module.css": 96,
  "src/styles/TransactionSurface.module.css": 175,
  "src/styles/DetailRecurringSurface.module.css": 69,
  "src/styles/AccountSurface.module.css": 105,
  "src/styles/CategorySurface.module.css": 81
};
const broadBudget = [
  ".mk",
  ".mk *",
  ".mk button",
  ".mk button:focus-visible,.mk input:focus-visible,.mk select:focus-visible,.mk textarea:focus-visible",
  ".mk h1,.mk h2,.mk p",
  ".mk h1",
  ".mk h2",
  ".mk .active",
  ".mk-main header p,.mk-sub,.mk small,.mk footer",
  ".mk small",
  ".mk footer",
  ".mk button",
  ".mk h2",
  ".mk *"
];
const isBroad = (selector) => selector.split(',').some(part =>
  /^\s*\.mk(?:\s+(?:button|input|select|textarea|p|h[1-6]|small|footer|\*|\.active)(?:\b|$)|\s*$)/.test(part)
);
// Narrow scanner for existing flat declarations and nested at-rules, not a general CSS parser.
// Vite/Tailwind compilation and Prettier syntax/format checks complement these policy assertions.
function declarations(css) {
  return [...stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)];
}
function importantRules(css) {
  return declarations(css).flatMap((match) => match[2].split(';')
    .filter((decl) => /!important/i.test(decl))
    .map((decl) => match[1].trim() + ' { ' + decl.trim() + ' }'));
}

test('DUC-16: source scope and reset ownership', () => {
  const css = read('src/index.css');
  assert.match(css, /@import ['"]tailwindcss['"] source\(none\);/);
  const registered = [...css.matchAll(/@source ['"]([^'"]+)['"];/g)].map((m) => m[1]).sort();
  assert.deepEqual(registered, ['../index.html', './']);
  assert.match(css, /html,\s*#root\s*\{/);
  assert.doesNotMatch(css, /html,\s*body,\s*#root\s*\{/);
  assert.match(css, /@import ['"]\.\/styles\/tokens\.css['"];/);
});

test('DUC-16: no new raw colors in CSS or source; exact legacy/brand ceilings', () => {
  for (const path of cssFiles) {
    if (path === 'src/styles/tokens.css') continue;
    assertWithin(stripComments(read(path)), path === 'src/index.css' ? legacyColors : {}, path);
  }
  for (const path of sourceFiles) {
    const source = read(path);
    if (path === 'src/shared/brand/Brand.tsx') {
      assertWithin(source, brandColors, path + ' brand SVG');
    } else {
      assertWithin(source, {}, path);
    }
    assert.doesNotMatch(source, /(?:bg|text|border|ring|outline|fill|stroke)-(?:\[[^\]\r\n]+\]|\$\{)/, path + ': arbitrary/dynamic color utility');
  }
});

test('DUC-16: legacy important rules cannot grow and new CSS is locally owned', () => {
  const remainingImportant = Object.fromEntries(Object.entries(importantAllow).map(([k,v])=>[k,[...v]]));
  const availableBroad=[...broadBudget];
  for (const path of cssFiles) {
    const source = stripComments(read(path));
    const remaining = migrated.has(path) ? remainingImportant[migratedGroup(path)] : [];
    for (const signature of importantRules(source)) {
      const normalized=migrated.has(path)?oldSelector(signature.split(' { ')[0])+' { '+signature.split(' { ')[1]:signature;
      const index = remaining.indexOf(normalized);
      assert.ok(index >= 0, path + ': new or changed important declaration ' + signature);
      remaining.splice(index, 1);
    }
    if (ruleBudget[path] !== undefined) {
      const rules = declarations(source);
      assert.ok(rules.length <= ruleBudget[path], path + ': legacy bridge rule count grew');
      assert.ok(migrated.has(path));
      for(const match of rules)assertMigratedScope(match[1].trim(),path);
      for (const selector of rules.map(match => oldSelector(match[1].trim())).filter(isBroad)) {
        const index = migratedGroup(path)==='product'?availableBroad.indexOf(selector):-1;
        assert.ok(index >= 0, path + ': new generic selector ' + selector);
        availableBroad.splice(index, 1);
      }
      assert.doesNotMatch(source,/var\(--mk-palette-/,path+': use semantic roles');
      continue;
    }
    if (legacy.has(path) || centralized.has(path)) continue;
    assert.ok(path.endsWith('.module.css'), path + ': new global stylesheet requires review');
    assert.match(source, /^\s*@layer components\s*\{/);
    assert.doesNotMatch(source, /:global\b|:root\b|#[\w-]+|!important/i, path);
    assert.doesNotMatch(source, /var\(--mk-palette-/, path + ': use semantic roles');
    // Color-bearing longhands in modules must use semantic tokens or context values.
    for (const match of source.matchAll(/(?:^|[;{])\s*(?:color|background-color|border(?:-(?:top|right|bottom|left))?-color|outline-color|fill|stroke)\s*:\s*([^;}]+)/gi)) {
      assert.match(match[1].trim(), /^(?:var\(--mk-[\w-]+\)|inherit|initial|unset|revert(?:-layer)?|currentColor|transparent|none)$/i, path + ': unapproved literal color');
    }
    for (const match of declarations(source)) {
      for (const selector of match[1].trim().split(',')) {
        assert.match(selector.trim(), /^\.[a-zA-Z_][\w-]*/, path + ': unowned selector ' + selector);
      }
    }
  }
});

test('DUC-16: category page pilot uses one scoped layout and preserves legacy test hooks', () => {
  const path = 'src/components/categories/CategoryPage.module.css';
  const css = read(path);
  const category = read('src/components/categories/CategoryManagement.tsx');
  assert.match(category, /import styles from ['"]\.\/CategoryPage\.module\.css['"]/);
  assert.equal([...category.matchAll(/className=\{styles\.page\}/g)].length, 2);
  assert.doesNotMatch(read('src/styles/CategorySurface.module.css'), /\.mk-category-page\b/);
  assert.match(css, /max-width:\s*760px/);
  assert.match(css, /@media \(max-width: 767px\)/);
  assert.match(css, /gap:\s*var\(--mk-space-12\)/);
  assert.match(css, /gap:\s*var\(--mk-space-16\)/);
});

// The legacy files must not be reintroduced and the new owners may not leak selectors outside the local scope.
test('DUC-23: legacy export styles retired; migrated rules have local ownership',()=>{
  assert.ok(!cssFiles.includes('src/components/generated/OverviewResponsive.css'));
  assert.ok(!cssFiles.includes('src/components/categories/CategoryManagement.css'));
  for(const path of migrated){assert.ok(cssFiles.includes(path));for(const rule of declarations(read(path)))assertMigratedScope(rule[1].trim(),path);}
});
