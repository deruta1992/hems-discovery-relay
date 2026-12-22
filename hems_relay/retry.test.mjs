import assert from 'node:assert/strict';
import {supervise} from './relay.mjs';
const jobs=new Map();
const clock={setTimeout(f,t){jobs.set(f,t);return f},clearTimeout(f){jobs.delete(f)}};
let fail,ready,closed=false;
const open=(o,r,f)=>{ready=r;fail=f;return ()=>{closed=true}};
const stop=supervise({local_ip:'192.168.10.20',targets:['192.168.20.30'],observe_only:false},open,clock);
function run(ms){
  assert.equal(jobs.size,1);
  const [[fn,t]]=jobs;
  assert.equal(t,ms);jobs.delete(fn);fn();
}
for(const t of [1000,2000,4000,8000,16000,32000,60000,60000]){
  fail();fail();run(t);
}
ready();run(60000);fail();run(1000);
fail();stop();assert(closed);assert.equal(jobs.size,0);
