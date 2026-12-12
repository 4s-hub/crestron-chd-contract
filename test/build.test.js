import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const run=(...args)=>execFileSync(process.execPath,['bin/cli.js',...args],{encoding:'utf8'});
test('CLI matches manifest and installed CrComLib matches development pin',()=>{
 const pkg=JSON.parse(fs.readFileSync('package.json'));
 assert.ok(run('--help').includes('v'+pkg.version));
 assert.equal(JSON.parse(fs.readFileSync('node_modules/@crestron/ch5-crcomlib/package.json')).version,pkg.devDependencies['@crestron/ch5-crcomlib']);
});
test('example builds both contracts and reports',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chd-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 run('examples/index.html','-o',dir,'--json','--docs');
 const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
 assert.equal(JSON.parse(read('contract-report.json')).valid,true);
 assert.match(read('SIGNAL-MAP.md'),/MasterVolume_fb/);
 assert.match(read('contract/programming/SIMPL/Room 1.chd'),/Bedroom1/);
 const schema=JSON.parse(read('contract/programming/Contract/Room 1.cse2j'));
 for(const type of ['boolean','numeric','string']){
  assert.ok(Object.keys(schema.signals.events[type]).length);
  assert.ok(schema.signals.states[type]['1']);
 }
});
