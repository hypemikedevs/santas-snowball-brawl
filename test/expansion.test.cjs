const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Brawl,stages,lands,scenes,crowns,roster,difficulties}=require('../engine.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=['engine.js','world.js','progress.js'].map(read).join('\n');
const {restoreProfile,recordBrawl,freshStart,trophies,makeWorld,chapters}=vm.runInNewContext(code+'\n;({restoreProfile,recordBrawl,freshStart,trophies,makeWorld,chapters})');
function play(b,pace=.37){
 let at=0;
 for(let i=0;i<60*70&&!b.done;i++){
  if(b.bad.some(v=>v.t>=.54)&&!b.recharge)b.block();
  if(b.clock>=at){
   const targets=b.foes.filter(f=>!f.down&&f.up>.66);
   const f=targets.find(f=>f.boss)||targets.find(f=>f.warn)||targets.find(f=>f.lit)||targets[0];
   if(f){
    if(b.energy===b.maxCharge)b.blizzard();
    else b.fire(f,f.x,f.y);
    at=b.clock+pace
   }
  }
  b.step(1/60)
 }
 return b
}
test('36 stages, 9 complete worlds, 10 heroes and 3 difficulty presets',()=>{
 assert.equal(stages.length,36);assert.equal(roster.length,10);assert.equal(difficulties.length,3);
 assert.equal(lands.length,9);assert.equal(new Set(scenes).size,9);
 assert.equal(chapters.length,9);assert.equal(crowns.length,9);
 assert.deepEqual(roster.slice(6).map(c=>c[2]),[0,16,20,24]);
 for(const [level,stage] of stages.entries()){
  assert.equal(level%4===3,stage[4]==='boss')
 }
});
test('Each hero can finish each campaign stage on every difficulty',()=>{
 for(let level=0;level<36;level++)for(let hero=0;hero<10;hero++)for(let difficulty=0;difficulty<=2;difficulty++){
  let won=false;
  for(let seed=0;seed<4&&!won;seed++){
   const g=new Brawl({hero,level,difficulty,seed});
   assert.equal(g.zone,Math.floor(level/4));
   assert.ok(g.foes.every(f=>Number.isInteger(f.kind)&&f.kind!==hero));
   won=play(g).won
  }
  assert.ok(won,JSON.stringify({level,hero,difficulty}))
 }
});
test('Every guide, companion, gate, collectible and hidden paw is reachable in both directions',()=>{
 for(let z=0;z<9;z++){
  const w=makeWorld(z);
  for(const a of w.nodes)for(const b of w.nodes){
   assert.ok(w.safe(a.x,a.y));
   if(a===b)continue;
   let prior=a;
   for(const next of w.route(a,b)){
    assert.equal(Math.abs(next.x-prior.x)+Math.abs(next.y-prior.y),1);
    assert.ok(w.safe(next.x,next.y));prior=next
   }
   assert.ok(prior.x===b.x&&prior.y===b.y,[z,a.type,b.type].join(' '))
  }
 }
});
test('Each quest can be won on all speeds, grants a spark, and leaves Brawl levels and stars alone',()=>{
 const p=restoreProfile();
 for(let zone=0;zone<9;zone++)for(const difficulty of [0,1,2]){
  const c=chapters[zone],challenge=[...c.goal.slice(0,6),c.guide];
  const b=new Brawl({level:4*zone+1,hero:6,challenge,difficulty,seed:4});
  assert.equal(b.foes[0].kind,c.guide);
  play(b);
  assert.ok(b.won,zone+' '+difficulty);recordBrawl(p,b);
  assert.equal(p.journey[zone].won,true);
  assert.equal(p.stars.reduce((x,y)=>x+y,0),0);assert.ok(!p.scores.some(Boolean))
 }
 assert.equal(trophies(p).find(x=>x[1]==='Star guide')[3],true)
});
test('Old completed save keeps original scores, all eight awards and options, then expands',()=>{
 const old={stars:Array(12).fill(3),scores:Array(12).fill(7800),hero:5,rounds:2,tags:382,combo:13,gifts:12,duel:1250,blocks:6,muted:true,music:false,motion:false};
 const p=restoreProfile(old);
 assert.equal(p.stars.length,36);assert.equal(p.scores[10],7800);assert.equal(p.hero,5);
 assert.equal(p.stars[12],0);assert.equal(p.scores[12],0);assert.equal(p.journey.length,9);
 assert.equal(trophies(p).filter(t=>t[3]).length,8);
 assert.equal(p.difficulty,0);assert.equal(p.duel,1250);
 for(let level=0;level<36;level++)recordBrawl(p,play(new Brawl({level,hero:6,difficulty:2,seed:2})));
 assert.equal(p.ranks[0],3);
 recordBrawl(p,play(new Brawl({level:0,hero:6,difficulty:0})));
 assert.equal(p.ranks[0],3);
 p.stars.fill(3);p.journey.forEach(q=>Object.assign(q,{won:true,met:true,paw:true,pairs:true,x:9,y:20,pieces:7}));
 const roundtrip=restoreProfile(JSON.parse(JSON.stringify(p)));
 assert.equal(trophies(roundtrip).filter(t=>t[3]).length,16);
 const clean=freshStart(roundtrip);
 assert.equal(trophies(clean).filter(t=>t[3]).length,0);
 assert.equal(clean.muted,true);assert.equal(clean.motion,false);assert.equal(clean.music,false);
 assert.deepEqual(clean,restoreProfile({motion:false,muted:true,music:false}));
 assert.equal(trophies(roundtrip).filter(t=>t[3]).length,16)
});
test('The public build requires earned unlocks and never exposes developer controls',()=>{
 const prod=['index.html','engine.js','progress.js','world.js','game.js','adventure.js','trail.css','game.css','sw.js'].map(read).join('\n');
 assert.doesNotMatch(prod,/preview[.]js|playtest|test pass|testBadge|openPass|touring|switchTour/i);
 assert.equal(fs.existsSync(path.join(__dirname,'..','preview.js')),false);
 assert.deepEqual(roster.filter(h=>h[2]===0).map(h=>h[0]),['Santa','Piper']);
 assert.equal(restoreProfile({hero:9,pass:true}).hero,0);
 assert.match(read('progress.js'),/snow[.]brawl[.]1/);
 assert.match(read('game.js'),/n>completed\(\)/);
 assert.match(read('adventure.js'),/z===0\|\|profile.journey\[z-1\].won/);
});
test('Throws reach the player faster and more often at each speed',()=>{
 for(const level of [0,9,10,14,18,31,35]){
  const runs=[0,1,2].map(difficulty=>{
   let throws=0;
   const g=new Brawl({level,seed:42,difficulty,emit:t=>{if(t==='incoming')throws++}});
   g.start();for(let i=0;i<60*20;i++){g.safety=5;g.step(1/60)}
   return {throws,flight:g.flight,warn:g.warning}
  });
  for(let i=1;i<3;i++){
   assert.ok(runs[i].throws>runs[i-1].throws);
   assert.ok(runs[i].flight<runs[i-1].flight);
   assert.ok(runs[i].warn<runs[i-1].warn)
  }
 }
});
test('New hero powers, projectile immunity, and double points on glowing friends',()=>{
 const ball=b=>{b.start();b.bad.push({x:.5,t:1,life:1});b.step(1/60)};
 const p=new Brawl({hero:6});ball(p);assert.equal(p.life,4);assert.equal(p.rescue,false);
 p.safety=0;ball(p);assert.equal(p.life,3);
 const y=new Brawl({hero:7});y.energy=y.maxCharge;y.blizzard();assert.equal(y.ice,3);
 const c=new Brawl({hero:8});c.life=2;c.gift={id:-6,kind:2};c.strike(c.gift);assert.equal(c.life,3);assert.equal(c.energy,c.maxCharge);
 const n=new Brawl({hero:9});n.block();ball(n);assert.equal(n.energy,3);
 const f=new Brawl({level:17});f.start();f.step(1/60);f.strike(f.foes.find(x=>x.lit));assert.equal(f.hit,2)
});
test('Every required game script, graphic and sound is available to the offline cache',()=>{
 const files=vm.runInNewContext(read('sw.js')+'\nfiles',{self:{addEventListener(){}}});
 for(const folder of ['art','audio'])for(const f of fs.readdirSync(path.join(__dirname,'..',folder)))assert.ok(files.includes('./'+folder+'/'+f),f);
 for(const link of read('index.html').matchAll(/(?:href|src)="([^"]+)"/g))assert.ok(files.includes('./'+link[1]),link[1])
});
test('Installed copies retain v1 on download failure, then use v2 offline without touching other apps',async()=>{
 for(const scope of ['https://example.org/santas-snowball-brawl/','https://example.org/']){
  const listeners={},deleted=[],entries=new Map();
  let flaky=true,activated=false,claimed=false;
  const self={registration:{scope},addEventListener:(k,f)=>listeners[k]=f,skipWaiting:()=>activated=true,clients:{claim:()=>claimed=true}};
  const cache={
   async addAll(requests){
    if(flaky)throw new Error('offline');
    for(const req of requests){
     assert.equal(req.cache,'reload');assert.ok(req.url.startsWith(scope));
     const file=req.url.slice(scope.length)||'index.html';entries.set(req.url,fs.statSync(path.join(__dirname,'..',file)).size)
    }
   },
   match:k=>entries.get(new URL(k.url||k,scope).href)
  };
  const caches={open:async()=>cache,keys:async()=>['brawl-v1','unrelated-app'],delete:name=>deleted.push(name)};
  vm.runInNewContext(read('sw.js'),{self,caches,Request,URL,Response,fetch:async()=>{throw new Error('offline')}});
  const run=k=>new Promise((resolve,reject)=>listeners[k]({waitUntil:p=>p.then(resolve,reject)}));
  await assert.rejects(run('install'),/offline/);assert.equal(activated,false);assert.equal(claimed,false);assert.deepEqual(deleted,[]);
  flaky=false;await run('install');assert.equal(activated,true);await run('activate');assert.equal(claimed,true);assert.deepEqual(deleted,['brawl-v1']);
  for(const file of ['','engine.js','progress.js','world.js','adventure.js','game.js','art/front6.webp']){
   const response=await new Promise(resolve=>listeners.fetch({request:new Request(scope+file),respondWith:resolve}));
   assert.equal(response,fs.statSync(path.join(__dirname,'..',file||'index.html')).size)
  }
 }
});
