import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPushPayload, validatePushPreferences, validatePushSubscription } from '../server/web-push.js'
test('accepts HTTPS subscriptions and rejects insecure endpoints',()=>{assert.equal(validatePushSubscription({endpoint:'https://push.example.test/sub/1',keys:{p256dh:'pub',auth:'key'}}).valid,true);assert.equal(validatePushSubscription({endpoint:'http://push.example.test',keys:{p256dh:'a',auth:'b'}}).valid,false);assert.equal(validatePushSubscription({endpoint:'https://push.example.test'}).valid,false)})
test('push payload is bounded and blocks external navigation',()=>{const p=buildPushPayload({id:12,title:'درس جدید',message:'سلام\nدانشجو',link:'https://evil.example'});assert.equal(p.tag,'aa-notification-12');assert.equal(p.url,'/#dashboard');assert.equal(p.body,'سلام دانشجو')})
test('push preference requires explicit boolean',()=>{assert.deepEqual(validatePushPreferences({enabled:false}),{valid:true,enabled:false});assert.equal(validatePushPreferences({enabled:'true'}).valid,false)})
