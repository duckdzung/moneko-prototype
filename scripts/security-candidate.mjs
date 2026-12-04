// Disposable compatibility spike only. No persistent app dependency change.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import semver from 'semver';
if(process.env.CI!=='true'||process.env.DUC23_DISPOSABLE!=='1')throw Error('Run only in isolated CI checkout');
const evidence=path.resolve('security-candidate-evidence');
fs.mkdirSync(evidence,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(evidence,name),JSON.stringify(data,null,2)+'\n');
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'});
function audit(label){
  const result=spawnSync('yarn',['audit','--json'],{encoding:'utf8',maxBuffer:32*1024*1024});
  fs.writeFileSync(path.join(evidence,label+'.jsonl'),result.stdout||'');
  fs.writeFileSync(path.join(evidence,label+'.stderr'),result.stderr||'');
  const rows=(result.stdout||'').split('\n').filter(Boolean).flatMap(line=>{try{return [JSON.parse(line)];}catch{return [];}});
  const summary=rows.find(r=>r.type==='auditSummary');
  if(!summary)throw Error('Audit registry/format failure; not a clean audit');
  const findings=rows.filter(r=>r.type==='auditAdvisory').map(r=>r.data.advisory);
  save(label+'-summary.json',{exit:result.status,summary:summary.data,unique:[...new Map(findings.map(x=>[x.id,{id:x.id,module:x.module_name,severity:x.severity,patched:x.patched_versions,vulnerable:x.vulnerable_versions}])).values()]});
  return findings;
}
const remove=["@headless-tree/core","@headless-tree/react","@hookform/resolvers","@react-three/drei","@react-three/fiber","class-variance-authority","cmdk","date-fns","embla-carousel-react","input-otp","next-themes","radix-ui","react-day-picker","react-hook-form","react-resizable-panels","recharts","sonner","three","uuid","vaul"];
const manifest=JSON.parse(fs.readFileSync('package.json','utf8'));
const before=JSON.stringify(manifest,null,2)+'\n';
const originalLock=fs.readFileSync('yarn.lock','utf8');
fs.writeFileSync(path.join(evidence,'baseline-package.json'),before);
fs.writeFileSync(path.join(evidence,'baseline-yarn.lock'),originalLock);
const advisories=audit('baseline-audit');
// Record all literal references outside package/lock/docs. AST source audit independently checks imports.
const refs={};
for(const name of remove){
  const quoted=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const result=spawnSync('git',['grep','-n','-F',name,'--','src','tests','scripts','index.html','vite.config.ts','eslint.config.js','.github/workflows',':(exclude)scripts/security-candidate.mjs',':(exclude).github/workflows/security-candidate.yml'],{encoding:'utf8',maxBuffer:8*1024*1024});
  if(result.status!==0&&result.status!==1)throw Error('git grep failed '+name);
  refs[name]=(result.stdout||'').split('\n').filter(Boolean);
  if(refs[name].some(line=>new RegExp("['\"]"+quoted+"(?:/[^'\"]*)?['\"]").test(line)))throw Error('Possible live dependency reference '+name);
  if(!manifest.dependencies[name])throw Error('Missing proposed root '+name);
  delete manifest.dependencies[name];
}
save('removed-root-references.json',refs);
// Keep toolchain majors and TypeScript/React/MSW/Axios/Zod/Zustand unchanged. Exact
// candidate root versions selected from registry and recorded; no silent fallback.
const choose=(name,major)=>{
  const versions=JSON.parse(execFileSync('npm',['view',name,'versions','--json'],{encoding:'utf8',maxBuffer:8*1024*1024}));
  const version=versions.filter(v=>semver.valid(v)&&!semver.prerelease(v)&&semver.major(v)===major).sort(semver.rcompare)[0];
  if(!version)throw Error('No supported-major candidate '+name);
  return version;
};
const rootUpgrades={'vite':'6.4.4','eslint':choose('eslint',9),'@eslint/js':choose('@eslint/js',9),'typescript-eslint':choose('typescript-eslint',8),'@vitejs/plugin-react':choose('@vitejs/plugin-react',4)};
for(const [name,version] of Object.entries(rootUpgrades))manifest.devDependencies[name]=version;
save('candidate-root-decisions.json',{remove,rootUpgrades,reason:'Unused legacy export roots; Vite patched 6.x and same-major toolchain candidates; refresh only known-vulnerable locked entries. No adoption.'});
fs.writeFileSync('package.json',JSON.stringify(manifest,null,2)+'\n');
// Remove only resolution blocks whose package/version appear in verified audit findings;
// Yarn resolves remaining ranges without cross-major overrides. No manual integrity hashes.
const vulnerable=new Set(advisories.flatMap(a=>a.findings.map(f=>a.module_name+'@'+f.version)));
const removed=[];
const blocks=originalLock.trimEnd().split(/\n\n+/);
const header=blocks.shift();
const kept=blocks.filter(block=>{
  const selector=block.split('\n')[0].replace(/^"/,'');
  const name=selector.startsWith('@')?selector.slice(0,selector.indexOf('@',1)):selector.split('@')[0];
  const version=block.match(/\n  version "([^"]+)"/)?.[1];
  if(vulnerable.has(name+'@'+version)){removed.push({name,version,selector});return false;}
  return true;
});
save('refreshed-vulnerable-blocks.json',removed);
fs.writeFileSync('yarn.lock',header+'\n\n\n'+kept.join('\n\n')+'\n');
run('yarn',['install','--non-interactive','--ignore-scripts']);
run('yarn',['install','--frozen-lockfile','--non-interactive','--ignore-scripts']);
fs.copyFileSync('package.json',path.join(evidence,'package.json'));
fs.copyFileSync('yarn.lock',path.join(evidence,'yarn.lock'));
fs.writeFileSync(path.join(evidence,'dependency.diff'),execFileSync('git',['diff','--','package.json','yarn.lock'],{encoding:'utf8',maxBuffer:8*1024*1024}));
const versions={};
for(const name of ['react','react-dom','typescript','msw','axios','zod','zustand','react-router',...Object.keys(rootUpgrades)])versions[name]=JSON.parse(fs.readFileSync(path.join('node_modules',name,'package.json'),'utf8')).version;
save('versions.json',versions);
for(const [name,version] of Object.entries({'react':'19.0.0','react-dom':'19.0.0','typescript':'5.7.3','msw':'2.15.0','axios':'1.22.0','zod':'4.6.7','zustand':'5.0.3','react-router':'7.18.7',...rootUpgrades}))if(versions[name]!==version)throw Error('Unexpected resolved version '+name);
audit('candidate-audit');
