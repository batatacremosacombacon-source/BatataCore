import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {posix} from 'node:path';
import {sharedModules} from '../src/shared.js';
const files=dir=>readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.js')).map(p=>dir+'/'+p.replaceAll('\\','/'));
const read=p=>readFileSync(p,'utf8');
const refs=p=>[...read(p).matchAll(/(?:from\s*|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)].map(m=>m[1]);
test('núcleo depende somente de seus próprios módulos',()=>{
  for(const file of files('src/core')){
    assert.doesNotMatch(read(file),/\b(?:window|document|process|Buffer|localStorage|indexedDB)\.|\bfetch\(/,file);
    for(const ref of refs(file)){
      const target=posix.join(posix.dirname(file),ref);
      assert.ok(ref.startsWith('.')&&target.startsWith('src/core/')&&existsSync(target),file+' → '+ref);
    }
  }
});
test('cada importação da interface está na pasta web ou na lista pública revisada',()=>{
  for(const file of [...files('web'),...sharedModules]){
    for(const ref of refs(file)){
      const target=posix.join(posix.dirname(file),ref);
      assert.ok(existsSync(target)&&(target.startsWith('web/')||sharedModules.includes(target)),file+' → '+ref);
    }
  }
  assert.ok(sharedModules.every(p=>!/(servico|carteira|privado|adapters)/.test(p)));
});
