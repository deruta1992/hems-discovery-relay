import assert from 'node:assert/strict';
import {createDiscoveryGate} from '../relay.mjs';
const accept = createDiscoveryGate();
const a = Buffer.from('1081123405ff010ef0016201d600', 'hex');
const b = Buffer.from(a);
b.writeUInt16BE(0x1235, 2);
assert(accept(a, 0));
assert(accept(b, 1));
assert(!accept(Buffer.from(a), 499));
assert(accept(a, 500));
b[9] = 0;
assert(accept(b, 500));
const burst = createDiscoveryGate();
for(let i=0;i<9;i++){
  b.writeUInt16BE(i, 2);
  assert.equal(burst(b, 0), i<8);
}
assert(burst(b, 500));
