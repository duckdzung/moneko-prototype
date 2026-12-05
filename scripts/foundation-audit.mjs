// Read-only evidence collector; no dependency, source or lockfile mutation.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=process.cwd(),out=path.join(root,'foundation-evidence');
fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const files=walk('src');
const source=files.filter(f=>/\.(tsx?|jsx?)$/.test(f));
const config=ts.readConfigFile('tsconfig.app.json',ts.sys.readFile);
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root);
const imports=[],unresolved=[],incoming=new Map(source.map(f=>[path.resolve(f),[]]));
for(const file of source){
  const sf=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  const visit=node=>{
    let spec;
    if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))spec=node.moduleSpecifier;
    if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword)spec=node.arguments[0];
    if(spec&&ts.isStringLiteralLike(spec)){
      const value=spec.text,entry={file,value};
      if(value.startsWith('.')||value.startsWith('@/')){
        const resolved=ts.resolveModuleName(value,path.resolve(file),parsed.options,ts.sys).resolvedModule?.resolvedFileName;
        if(resolved){entry.target=path.relative(root,resolved);incoming.get(path.resolve(resolved))?.push(file);}
        else if(!/\.(css|svg|png|jpg|webp)$/.test(value))unresolved.push(entry);
      }else entry.package=value.startsWith('@')?value.split('/').slice(0,2).join('/'):value.split('/')[0];
      imports.push(entry);
    }
    ts.forEachChild(node,visit);
  };
  visit(sf);
}
const packageJson=JSON.parse(fs.readFileSync('package.json','utf8'));
const refs=new Map();
for(const item of imports.filter(x=>x.package)){const set=refs.get(item.package)??new Set();set.add(item.file);refs.set(item.package,set);}
const roots=Object.entries(packageJson.dependencies).map(([name,range])=>({name,range,sourceImports:[...(refs.get(name)??[])],installed:JSON.parse(fs.readFileSync(path.join('node_modules',name,'package.json'),'utf8')).version}));
const raw=fs.readFileSync('yarn.lock','utf8');
const entries=new Map();
for(const block of raw.split(/\n\n+/)){
  if(!block||block.startsWith('#'))continue;
  const lines=block.split('\n');
  const head=lines.shift();
  if(!head?.endsWith(':'))throw Error('Unexpected lock header '+head);
  const keys=head.slice(0,-1).split(/,\s*/).map(x=>x.replace(/^"|"$/g,''));
  const version=lines.find(x=>x.startsWith('  version '))?.match(/"([^"]+)"/)?.[1];
  const integrity=lines.find(x=>x.startsWith('  integrity '))?.trim().slice(10);
  const deps=[];let section='';
  for(const line of lines){
    if(/^  \S/.test(line))section=line.trim();
    else if(['dependencies:','optionalDependencies:'].includes(section)&&/^    /.test(line)){
      const m=line.trim().match(/^("[^"]+"|\S+)\s+"?([^"]+)"?$/);
      if(!m)throw Error('Unparsed dependency '+line);
      deps.push({key:m[1].replace(/^"|"$/g,'')+'@'+m[2],optional:section==='optionalDependencies:'});
    }
  }
  if(!version)throw Error('No version '+head);
  const entry={keys,version,integrity,deps};
  keys.forEach(k=>{if(entries.has(k))throw Error('duplicate selector '+k);entries.set(k,entry);});
}
const missing=new Set();
function closure(selectors){
  const seen=new Set();
  function visit(key){
    const x=entries.get(key);
    if(!x){missing.add(key);return;}
    if(seen.has(x))return;
    seen.add(x);x.deps.forEach(d=>visit(d.key));
  }
  selectors.forEach(visit);return seen;
}
const rootKeys=Object.entries(packageJson.dependencies).map(([k,v])=>k+'@'+v);
const devKeys=Object.entries(packageJson.devDependencies).map(([k,v])=>k+'@'+v);
const runtime=closure(rootKeys),dev=closure(devKeys);
const staticUsed=roots.filter(x=>x.sourceImports.length).map(x=>x.name+'@'+x.range);
// Config/CSS/optional worker/peer usage requires explicit human review, not removal.
const used=closure(staticUsed),unused=closure(roots.filter(x=>!x.sourceImports.length).map(x=>x.name+'@'+x.range));
const installed=roots.map(x=>({...x,closure:closure([x.name+'@'+x.range]).size}));
save('dependency-graph.json',{selectors:entries.size,resolutions:new Set(entries.values()).size,runtime:runtime.size,dev:dev.size,overlap:[...runtime].filter(x=>dev.has(x)).length,sourceImportedClosure:used.size,otherRuntimeExclusive:[...unused].filter(x=>!used.has(x)&&!dev.has(x)).length,missing:[...missing],roots:installed,limitation:'Static declared closure, not peer-aware installed tree. CSS/config/scripts and dynamic nonliteral paths need review.'});
save('source-inventory.json',{files:files.map(f=>({file:f,bytes:fs.statSync(f).size,lines:fs.readFileSync(f,'utf8').split('\n').length})).sort((a,b)=>b.bytes-a.bytes),imports,unresolved,zeroIncoming:[...incoming].filter(([,v])=>!v.length).map(([f])=>path.relative(root,f)),mockImports:imports.filter(x=>x.target?.startsWith('src/mocks/')||x.value.includes('/mocks/')),note:'Entry points, type-only declarations, catalog and CSS may be legitimate; not a deletion list.'});
const opts={...parsed.options,noImplicitAny:true,noUnusedLocals:true,noUnusedParameters:true};
const program=ts.createProgram(parsed.fileNames,opts);
const diagnostics=ts.getPreEmitDiagnostics(program).map(d=>({code:d.code,file:d.file?path.relative(root,d.file.fileName):null,line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
save('strict-diagnostics.json',diagnostics);
const bundle=walk('dist').filter(x=>/\.(js|css|html)$/.test(x)).map(file=>{const bytes=fs.readFileSync(file);return {file,bytes:bytes.length,gzipBytes:gzipSync(bytes).length,sha256:createHash('sha256').update(bytes).digest('hex')};});
save('bundle.json',{commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),node:process.version,files:bundle,measurement:'bytes and Node gzipSync defaults; compare Vite reported gzip separately'});
console.log(JSON.stringify({sources:source.length,roots:roots.length,unresolved,missing:[...missing],strictDiagnostics:diagnostics.length,diagnostics,zeroIncoming:[...incoming].filter(([,v])=>!v.length).map(([f])=>path.relative(root,f)),bundle},null,2));
if(missing.size||unresolved.length||diagnostics.length)process.exitCode=1;
