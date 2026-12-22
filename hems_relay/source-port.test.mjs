import assert from 'node:assert/strict';
import {sourceAllowed} from './relay.mjs';
const o={local_ip:'192.168.10.20'};
const r={address:o.local_ip,port:54321};
assert(sourceAllowed(o,r));
assert(sourceAllowed({...o,source_port:0},r));
assert(!sourceAllowed({...o,source_port:3610},r));
assert(sourceAllowed({...o,source_port:3610},{...r,port:3610}));
assert(!sourceAllowed(o,{...r,address:'192.168.10.21'}));
