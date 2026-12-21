import {createSocket} from 'node:dgram';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {start,discovery,validate} from './relay.mjs';
const d=Buffer.from('1081123405ff010ef0016201d600','hex');
assert(discovery(d));
for(const n of [0,4,7,10,11,12,13]){
  const v=Buffer.from(d);v[n]^=3;assert(!discovery(v));
}
assert(!discovery(d.subarray(0,13)));
assert.throws(()=>validate({local_ip:'192.168.10.20',targets:['8.8.8.8'],observe_only:false}));
const ip=process.env.TEST_IP;
const ha=createSocket({type:'udp4',reuseAddr:true}),target=createSocket({type:'udp4',reuseAddr:true});
ha.bind(3610,'0.0.0.0');await once(ha,'listening');
ha.setMulticastInterface(ip);ha.addMembership('224.0.23.0',ip);
target.bind(3610,'192.168.240.3');await once(target,'listening');
let received=0,reply=0;
target.on('message',(b,r)=>{assert.equal(r.port,3610);assert.equal(r.address,ip);assert.deepEqual(b,d);received++;target.send('ok',3610,ip)});
ha.on('message',b=>{if(b.toString()==='ok')reply++});
for(const observe_only of [true,false]){
  let stop;
  await new Promise(resolve=>{stop=start({local_ip:ip,targets:['192.168.240.3'],observe_only},resolve)});
  const bad=Buffer.from(d);bad[10]=0x61;
  for(const msg of [bad,d,d])ha.send(msg,3610,'224.0.23.0');
  await wait(400);stop();await wait(50);
  assert.equal(received,observe_only?0:1);assert.equal(reply,received);
}
ha.close();target.close();console.log('PASS');
