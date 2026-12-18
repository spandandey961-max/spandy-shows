import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Quit hides the window before waiting for an unfinished backend shutdown',async()=>{
 const source=readFileSync(new URL('../desktop/main.cjs',import.meta.url),'utf8');
 const handler=source.match(/app\.on\('before-quit',(.*)\);/);
 assert.ok(handler,'Desktop quit handler must be testable');
 const calls:string[]=[];
 let finish!:()=>void;
 const pending=new Promise<void>(resolve=>{finish=resolve});
 const scope={quitting:false,persistWindow:()=>calls.push('persist'),window:{isDestroyed:()=>false,hide:()=>calls.push('hide')},
  requestShutdown:()=>{calls.push('shutdown');return pending},fs:{unlinkSync:()=>{}},path:{join:()=>''},DATA:'test',app:{exit:()=>calls.push('exit')}};
 const quit=vm.runInNewContext('('+handler[1]+')',scope);
 quit({preventDefault:()=>calls.push('prevent')});
 assert.deepEqual(calls,['prevent','persist','hide','shutdown']);
 finish();await pending;await Promise.resolve();
 assert.equal(calls.at(-1),'exit');
});
