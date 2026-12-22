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
  const check = (key, ip) => {
    if (!isIPv4(ip)) throw Error(key + ': expected an IPv4 address');
    if (!valid(ip)) throw Error(key + ': use a supported private IPv4 address with final octet 1-254');
  };
  check('local_ip', o?.local_ip);
  if (!Array.isArray(o.targets) || o.targets.length<1 || o.targets.length>8)
    throw Error('targets: expected 1 to 8 addresses');
  o.targets.forEach((ip,i)=>{
    check('targets[' + i + ']', ip);
    if(ip===o.local_ip) throw Error('targets[' + i + ']: must differ from local_ip');
  });
  if(typeof o.observe_only!=='boolean') throw Error('observe_only: expected true or false');
}
export function start(o,ready=()=>{}){
  validate(o);
  const rx=createSocket({type:'udp4',reuseAddr:true});
  const targets=[...new Set(o.targets)];
  let last=-Infinity;
  function stop(){try{rx.close()}catch{}}
  function fail(e){console.error('UDP unavailable:',e.message);stop();process.exitCode=1}
  rx.on('error',fail);
  rx.on('message',(b,r)=>{
    if(r.address!==o.local_ip||!discovery(b)||performance.now()-last<500)return;
    last=performance.now();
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

