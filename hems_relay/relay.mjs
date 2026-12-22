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
  const valid=(ip)=>isIPv4(ip)&&ip.startsWith('192.168.')&&![0,255].includes(+ip.split('.')[3]);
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

export function counters(){
  const totals={requests:0,attempts:0,sent:0,errors:0};
  return {
    request(){totals.requests++},
    attempt(){totals.attempts++},
    result(error){if(error)totals.errors++;else totals.sent++},
    snapshot(){return {...totals}}
  };
}
export function sourceAllowed(o,r) {
  return r.address===o.local_ip && (!o.source_port || r.port===o.source_port);
}
export function start(o,ready=()=>{},onFailure){
  validate(o);
  const rx=createSocket({type:'udp4',reuseAddr:true});
  const targets=[...new Set(o.targets)];
  const accept = createDiscoveryGate();
  function stop(){try{rx.close()}catch{}}
  function fail(e){console.error('UDP unavailable:',e.message);stop();if(onFailure)onFailure(e);else process.exitCode=1}
  rx.on('error',fail);
  const metrics=counters();
  const interval=setInterval(()=>console.log('UDP totals since bind',metrics.snapshot()),300000);
  interval.unref();
  rx.once('close',()=>clearInterval(interval));
  rx.on('message',(b,r)=>{
    if (!sourceAllowed(o,r) || !discovery(b)) return;

    if (!accept(b)) return;

    console.log('D6 TID='+b.readUInt16BE(2),o.observe_only?'observe':'relay',targets.join(','));
    metrics.request();
    if(!o.observe_only)for(const ip of targets){
      metrics.attempt();
      rx.send(b,port,ip,err=>{
        metrics.result(err);
        if(err)console.error('UDP send failed',ip,err.message);
      });
    }
  });
rx.bind(port,group,()=>{
    try{rx.addMembership(group,o.local_ip)}catch(e){fail(e);return}
    console.log('Ready',o.local_ip,o.observe_only?'observe only':'D6 relay');
    ready();
  });
  return stop;
}
export function supervise(options, open=start, clock=globalThis) {
  validate(options);
  let stopped=false, timer, stable, close, delay=1000;
  function connect(){
    if(stopped) return;
    let failed=false;
    close=open(options,()=>{
      if(!failed && !stopped) stable=clock.setTimeout(()=>{delay=1000},60000);
    },()=>{
      if(stopped || failed) return;
      failed=true;
      clock.clearTimeout(stable);
      console.warn('Retry UDP bind and membership in',delay,'ms');
      timer=clock.setTimeout(connect,delay);
      delay=Math.min(60000,delay*2);
    });
  }
  connect();
  return ()=>{
    stopped=true;
    clock.clearTimeout(timer);
    clock.clearTimeout(stable);
    close?.();
  };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const stop=supervise(JSON.parse(readFileSync('/data/options.json','utf8')));
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}

