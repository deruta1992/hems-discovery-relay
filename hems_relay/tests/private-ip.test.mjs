import assert from 'node:assert/strict';
import {validate} from '../relay.mjs';
const check = ip => validate({local_ip:'10.0.0.1',targets:[ip],observe_only:true});
for(const ip of ['10.1.2.3','172.16.0.1','172.31.255.254','192.168.20.30']) check(ip);
for(const ip of ['172.15.1.1','172.32.1.1','192.169.1.1','10.0.0.255','10.0.0.0','10.0.0.1','127.0.0.1','224.0.23.0']) assert.throws(()=>check(ip));
