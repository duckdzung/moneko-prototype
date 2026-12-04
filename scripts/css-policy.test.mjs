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
const legacy = new Set(['src/index.css', 'src/components/generated/OverviewResponsive.css', 'src/components/categories/CategoryManagement.css']);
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
const legacyColors = {"oklch(1 0 0)":3,"oklch(0.145 0 0)":5,"oklch(0.205 0 0)":9,"oklch(0.985 0 0)":11,"oklch(0.97 0 0)":4,"oklch(0.556 0 0)":3,"oklch(0.577 0.245 27.325)":1,"oklch(0.922 0 0)":4,"oklch(0.708 0 0)":3,"oklch(0.646 0.222 41.116)":1,"oklch(0.6 0.118 184.704)":1,"oklch(0.398 0.07 227.392)":1,"oklch(0.828 0.189 84.429)":1,"oklch(0.769 0.188 70.08)":2,"oklch(0.269 0 0)":4,"oklch(0.704 0.191 22.216)":1,"oklch(1 0 0 / 10%)":2,"oklch(1 0 0 / 15%)":1,"oklch(0.488 0.243 264.376)":2,"oklch(0.696 0.17 162.48)":1,"oklch(0.627 0.265 303.9)":1,"oklch(0.645 0.246 16.439)":1,"#f9fafb":1,"#e5e7eb":1,"#1f2937":1,"#374151":1};
const brandColors = {"#80604b":10,"#b68e70":2,"#d8c1aa":3,"#f8f4ed":2,"#d9a99b":3,"#423329":2,"#d9a05b":3,"#694c39":2,"#ede1d3":2};
const importantAllow = {
  "src/components/generated/OverviewResponsive.css": [
    ".mk-sub { margin:0 0 var(--mk-space-16)!important }",
    ".mk * { transition:none!important }",
    ".mk-category-choice:hover,.mk-category-toggle:hover { background:var(--mk-background)!important }"
  ],
  "src/components/categories/CategoryManagement.css": [
    ".mk-category-group:has(.mk-category-menu),.mk-category-child-list li:has(.mk-category-menu) { z-index:24!important }",
    ".mk-category-group,.mk-category-child-list li { transition:none!important }"
  ]
};
// Legacy bridge debt ceilings; allow removal, not new generic/global rules.
const ruleBudget = {
  'src/components/generated/OverviewResponsive.css': 449,
  'src/components/categories/CategoryManagement.css': 81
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
    if (path === 'src/components/generated/OverviewResponsive.tsx') {
      const start = source.indexOf('function NekoMascot(');
      const end = source.indexOf('const initialAccounts:', start);
      assert.ok(start >= 0 && end > start, 'Revisit brand exception when extracting asset');
      assertWithin(source.slice(start, end), brandColors, path + ' brand SVG');
      assertWithin(source.slice(0, start) + source.slice(end), {}, path);
    } else {
      assertWithin(source, {}, path);
    }
    assert.doesNotMatch(source, /(?:bg|text|border|ring|outline|fill|stroke)-(?:\[[^\]\r\n]+\]|\$\{)/, path + ': arbitrary/dynamic color utility');
  }
});

test('DUC-16: legacy important rules cannot grow and new CSS is locally owned', () => {
  for (const path of cssFiles) {
    const source = stripComments(read(path));
    const remaining = [...(importantAllow[path] ?? [])];
    for (const signature of importantRules(source)) {
      const index = remaining.indexOf(signature);
      assert.ok(index >= 0, path + ': new or changed important declaration ' + signature);
      remaining.splice(index, 1);
    }
    if (ruleBudget[path] !== undefined) {
      const rules = declarations(source);
      assert.ok(rules.length <= ruleBudget[path], path + ': legacy bridge rule count grew');
      const available = path.endsWith('OverviewResponsive.css') ? [...broadBudget] : [];
      for (const selector of rules.map(match => match[1].trim()).filter(isBroad)) {
        const index = available.indexOf(selector);
        assert.ok(index >= 0, path + ': new generic selector ' + selector);
        available.splice(index, 1);
      }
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
  assert.doesNotMatch(read('src/components/categories/CategoryManagement.css'), /\.mk-category-page\b/);
  assert.match(css, /max-width:\s*760px/);
  assert.match(css, /@media \(max-width: 767px\)/);
  assert.match(css, /gap:\s*var\(--mk-space-12\)/);
  assert.match(css, /gap:\s*var\(--mk-space-16\)/);
});
