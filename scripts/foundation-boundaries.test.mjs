import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root=process.cwd();
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const parsed=ts.parseJsonConfigFileContent(ts.readConfigFile('tsconfig.app.json',ts.sys.readFile).config,ts.sys,root);
test('DUC-23: only bootstrap can import mock runtime from application source',()=>{
  const errors=[];
  for(const file of walk('src').filter(f=>/\.(ts|tsx)$/.test(f)&&!f.startsWith('src/mocks/'))){
    const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
    function visit(node){
      let spec;
      if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))spec=node.moduleSpecifier;
      if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword)spec=node.arguments[0];
      if(spec&&ts.isStringLiteralLike(spec)){
        const resolved=ts.resolveModuleName(spec.text,path.resolve(file),parsed.options,ts.sys).resolvedModule?.resolvedFileName;
        const target=resolved&&path.relative(root,resolved).replaceAll('\\','/');
        if(target?.startsWith('src/mocks/')&&!(file==='src/app/bootstrap-ledger.ts'&&target==='src/mocks/browser.ts'))errors.push(file+' -> '+target);
      }
      ts.forEachChild(node,visit);
    }
    visit(source);
  }
  assert.deepEqual(errors,[]);
});
test('DUC-23: source filenames are unique on case-insensitive systems',()=>{
  const files=walk('src').map(f=>f.toLowerCase());assert.equal(new Set(files).size,files.length);
});

// Static guard complements full browser regression: retired period controls have no consumer.
test('DUC-23: retired month/custom-period class hooks are not referenced',()=>{
  const files=[...walk('src'),...walk('tests')].filter(f=>/\.(ts|tsx|js|mjs|html|css)$/.test(f));
  const refs=files.filter(f=>/\b(?:mk-month-label|mk-period-custom)\b/.test(fs.readFileSync(f,'utf8')));
  assert.deepEqual(refs,[]);
});
