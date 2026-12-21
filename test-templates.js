'use strict';
const assert=require('node:assert/strict'),C=require('./ritual-core.js'),templates=require('./ritual-templates.js');
assert.equal(templates.length,1);const t=templates[0];assert.equal(t.steps.length,20);assert.equal(t.revision,'公開建議版 V1.0');assert.equal(C.stats(C.normalize(t)).events,43);
assert.equal(Object.isFrozen(t.steps[0].events[0]),true);
const copy=C.clone(t);copy.steps[0].text='改成私人內容';assert.notEqual(copy.steps[0].text,t.steps[0].text);
assert.equal(t.steps[9].events[0].type,'confirm');assert.equal(t.steps[12].events[0].type,'confirm');assert.equal(C.stats(C.normalize(t)).muyu,0);
const raw=JSON.stringify(t);for(const x of ['施竣傑','公司老闆','淫戒課程','六萬多年來','修身齊家班','五字箴言'])assert.ok(!raw.includes(x));
console.log('PASS: 20 sections, 43 manual confirmations, no mandatory automatic kowtow, privacy screen, deep immutable template and independent editable copy');
