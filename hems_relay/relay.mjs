import {createSocket} from 'node:dgram';
import {isIPv4} from 'node:net';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const group='224.0.23.0', port=3610;
export function discovery(b) {
  return b.length===14 && b.readUInt16BE(0)===0x1081 &&
    b.subarray(4).toString('hex').match(/^05ff[0-9a-f]{2}0ef00[01]6201d600$/)!==null;
}
export function validate(o){
  const valid = ip => {
    if (!isIPv4(ip)) return false;
    const [a,b,,host] = ip.split('.').map(Number);
    const privateIP = a===10 || (a===172 && b>=16 && b<=31) || (a===192 && b===168);
    // No prefix information in the current options. Keep the conservative /24 guard.
    return privateIP && host!==0 && host!==255;
  };
  if(!valid(o.local_ip)||!Array.isArray(o.targets)||!o.targets.length||o.targets.length>8||
     !o.targets.every(ip=>valid(ip)&&ip!==o.local_ip)||typeof o.observe_only!=='boolean')
    throw Error('Check local_ip, targets (1-8 private addresses) and observe_only');
}
// Bound both memory and fan-out even when every datagram has a new TID.
export function createDiscoveryGate() {
  const recent = new Map();
  return (packet, now = performance.now()) => {
    for (const [key, time] of recent) {
      if (now - time >= 500) recent.delete(key);
    }
    const key = packet.toString('hex');
    if (recent.has(key) || recent.size >= 8) return false;
    recent.set(key, now);
    return true;
  };
}

export function start(o,ready=()=>{}){
  validate(o);
  const rx=createSocket({type:'udp4',reuseAddr:true});
  const targets=[...new Set(o.targets)];
  const accept = createDiscoveryGate();
  function stop(){try{rx.close()}catch{}}
  function fail(e){console.error('UDP unavailable:',e.message);stop();process.exitCode=1}
  rx.on('error',fail);
  rx.on('message',(b,r)=>{
    if (r.address !== o.local_ip || !discovery(b)) return;

    if (!accept(b)) return;

    console.log('D6 TID='+b.readUInt16BE(2),o.observe_only?'observe':'relay',targets.join(','));
    if(!o.observe_only)for(const ip of targets)rx.send(b,port,ip,err=>{if(err)console.error(ip,err.message)});
  });
rx.bind(port,group,()=>{
    try{rx.addMembership(group,o.local_ip)}catch(e){fail(e);return}
    console.log('Ready',o.local_ip,o.observe_only?'observe only':'D6 relay');
    ready();
  });
  return stop;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const stop=start(JSON.parse(readFileSync('/data/options.json','utf8')));
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}

