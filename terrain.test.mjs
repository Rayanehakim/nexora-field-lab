import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {aggregate,terrainStats,crop,compare} from './terrain.mjs';
function grid(fn){
  const size=16,cell=40;
  return {size,cell,elevation:Array.from({length:size*size},(_,i)=>fn(i%size,Math.floor(i/size)))};
}
test('flat terrain gives zero slope and relief at all three scales',()=>{
  for(const n of [1,2,4]){const m=terrainStats(aggregate(grid(()=>300),n)); assert.equal(m.p90,0);assert.equal(m.relief,0);}
});
test('an inclined plane has the expected slope after averaging',()=>{
  for(const n of [1,2,4]){
    const m=terrainStats(aggregate(grid((x,y)=>20*x+10*y),n));
    assert.ok(Math.abs(m.p90-Math.atan(Math.hypot(.5,.25))*180/Math.PI)<1e-10);
  }
});
test('invalid grids and factors are rejected',()=>{
 assert.throws(()=>aggregate(grid(()=>0),3),RangeError);
 assert.throws(()=>terrainStats({size:4,cell:0,elevation:[]}),RangeError);
});
test('real grids are independent windows and all presets calculate',async()=>{
 const sites=JSON.parse(await readFile(new URL('./terrain.json',import.meta.url)));
 assert.deepEqual(sites.map(s=>s.id),['erfoud','atacama']);
 for(const s of sites){
   const snapshots=[1,2,4].map(n=>terrainStats(aggregate(s,n)));
   assert.ok(snapshots.every(a=>a.p90>0&&a.p90<90&&a.relief>0));
   assert.notEqual(snapshots[0].p90,snapshots[2].p90);
   assert.ok(Object.keys(s.source_tiles).length>0);
 }
});

test('real full-grid ranking reverses at 80 m with slope-only weights',async()=>{
 const sites=JSON.parse(await readFile(new URL('./terrain.json',import.meta.url)));
 assert.equal(compare(sites,1).winner,0); assert.equal(compare(sites,2).winner,1);
 assert.equal(compare(sites,2).reversal,true); assert.equal(compare(sites,1,'full',0).winner,1);
 for(const patch of ['west','east']){
  assert.equal(crop(sites[0],patch).size,32);
  assert.equal(compare(sites,4,patch,65).samples[0].sample,36);
 }
});

test('rover only scans in range, advances to the next station and respects map bounds',async()=>{
 const {drive,start,target,scanStation,scanRadius}=await import('./rover.mjs');
 for(const site of [0,1]){
  const r=start();assert.equal(scanStation(r,site),false);
  for(let count=0;count<2;count++){
   let t=target(r,site);
   while(t.distance>scanRadius){drive(r,t.x-r.x,t.y-r.y);t=target(r,site);}
   assert.equal(scanStation(r,site),true);assert.equal(r.logged.size,count+1);
  }
  assert.equal(target(r,site),null);
  for(let i=0;i<90;i++)drive(r,1,1);
  assert.ok(r.x<=.955&&r.y<=.955&&r.travel>0);
 }
});
