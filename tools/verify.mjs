import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';

// Execute a suíte descartável sem propagar segredos da Vercel ou do banco.
const system=/^(path|pathext|systemroot|windir|comspec|tmp|temp|tmpdir|home|userprofile|lang|tz)$/i;
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>system.test(key)));
function run(...args){
  const step=spawnSync(process.execPath,args,{stdio:'inherit',windowsHide:true,env});
  if(step.error)throw step.error;
  if(step.status!==0)process.exit(step.status||1);
}
const suite=readdirSync('tests').filter(file=>file.endsWith('.test.js')).map(file=>'tests/'+file);
run('--test','--test-concurrency=1',...suite);
run('tools/build.mjs');
