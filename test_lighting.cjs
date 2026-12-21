// Exercise the same clock as the landscape preview with deterministic instants.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync('dist/appearance.js','utf8')
const ctx=vm.createContext({window:{},localStorage:{getItem(){return null}}})
vm.runInContext(src.slice(0,src.indexOf('function resolvePalette')),ctx)
const sky=(iso,place)=>ctx.skyClock(new Date(iso),place).time
const montreal=[45.502,-73.567,'America/Toronto']
assert.equal(sky('2026-12-21T12:30Z',montreal),'Dawn')
assert.equal(sky('2026-12-21T16:00Z',montreal),'Day')
assert.equal(sky('2026-12-21T21:00Z',montreal),'Evening')
assert.equal(sky('2026-12-21T22:00Z',montreal),'Night')
assert.equal(sky('2026-06-21T22:00Z',montreal),'Day')
assert.equal(sky('2026-06-22T00:40Z',montreal),'Evening')
const north=[78.2,15.6,'Arctic/Longyearbyen']
assert.equal(sky('2026-12-21T11:00Z',north),'Night')
assert.equal(sky('2026-06-21T23:00Z',north),'Day')
assert.equal(sky('2026-12-20T23:00Z',[37.57,126.98,'Asia/Seoul']),'Dawn')
for(const iso of ['2026-03-08T16:00Z','2026-11-01T17:00Z'])assert.equal(sky(iso,montreal),'Day')
assert.equal(sky('2026-12-21T22:00Z',[1.87,-157.4,'Pacific/Kiritimati']),'Day')
console.log('Lighting checks passed across seasons, DST, polar skies and the date line')
