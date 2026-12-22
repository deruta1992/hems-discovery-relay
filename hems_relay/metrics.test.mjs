import assert from 'node:assert/strict';
import {counters} from './relay.mjs';
const m=counters();
m.request();
assert.equal(m.snapshot().attempts,0);
m.request();m.attempt();m.attempt();
m.result(null);m.result(Error('test'));
assert.deepEqual(m.snapshot(),{requests:2,attempts:2,sent:1,errors:1});
