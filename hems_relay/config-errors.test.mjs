import assert from 'node:assert/strict';
import {validate} from './relay.mjs';
const check = overrides => validate({local_ip:'192.168.10.20',targets:['192.168.20.30'],observe_only:true,...overrides});
assert.throws(()=>check({local_ip:''}),/local_ip/);
assert.throws(()=>check({targets:[]}),/targets: expected/);
assert.throws(()=>check({targets:['192.168.20.30','192.168.20.255']}),/targets\[1\].*1-254/);
assert.throws(()=>check({targets:['192.168.10.20']}),/differ/);
assert.throws(()=>check({observe_only:'false'}),/observe_only/);
