import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const expectedNamespaces = [
  'app/locales',
  'features/budgets/locales',
  'features/overview/locales',
  'features/reports/locales',
  'features/transactions/locales',
  'shared/business/locales/budget-progress',
];
const tokenPattern = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

function namespaceDirectories() {
  // Seed the expected directories so deleting or moving both files still fails.
  const directories = new Set(expectedNamespaces.map(path => join(src, path)));
  function visit(directory, inLocales) {
    const entries = readdirSync(directory, { withFileTypes: true });
    if (inLocales && entries.some(entry => entry.name === 'vi.json' || entry.name === 'en.json')) {
      directories.add(directory);
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        visit(join(directory, entry.name), inLocales || entry.name === 'locales');
      }
    }
  }
  visit(src, false);
  return [...directories].sort();
}

function catalogLeaves(directory, language, label) {
  const filename = `${language}.json`;
  const fileLabel = `${label}/${filename}`;
  let catalog;
  try {
    catalog = JSON.parse(readFileSync(join(directory, filename), 'utf8'));
  } catch (error) {
    assert.fail(`${fileLabel}: could not read locale catalog: ${error.message}`);
  }

  const leaves = new Map();
  function visit(value, pointer) {
    const location = `${fileLabel}#${pointer}`;
    if (pointer !== '' && typeof value === 'string') {
      assert.doesNotMatch(value.replace(tokenPattern, ''), /[{}]/, `${location}: malformed token`);
      leaves.set(
        pointer,
        [...new Set([...value.matchAll(tokenPattern)].map(match => match[1]))].sort()
      );
      return;
    }
    assert.ok(
      value !== null && typeof value === 'object' && !Array.isArray(value),
      `${location}: expected ${pointer === '' ? 'an object' : 'a string or nested object'}`
    );
    const entries = Object.entries(value);
    assert.ok(entries.length > 0, `${location}: expected a non-empty object`);
    for (const [key, child] of entries) {
      visit(child, `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`);
    }
  }
  visit(catalog, '');
  return leaves;
}

test('DUC-32: locale catalogs have paired string keys and named tokens', async t => {
  for (const directory of namespaceDirectories()) {
    const label = `src/${relative(src, directory)}`;
    await t.test(label, () => {
      const vi = catalogLeaves(directory, 'vi', label);
      const en = catalogLeaves(directory, 'en', label);
      const missingInEn = [...vi.keys()].filter(key => !en.has(key)).sort();
      const missingInVi = [...en.keys()].filter(key => !vi.has(key)).sort();
      assert.deepEqual(
        { missingInEn, missingInVi },
        { missingInEn: [], missingInVi: [] },
        `${label}: en.json and vi.json must have the same string keys`
      );
      for (const [key, tokens] of vi) {
        assert.deepEqual(en.get(key), tokens, `${label}#${key}: en.json tokens must match vi.json`);
      }
    });
  }
});
