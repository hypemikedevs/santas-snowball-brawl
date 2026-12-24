'use strict';
// Normalized world coordinates keep every throw live across a phone rotation.
const roster = [
 ['Santa','Starts with a full blizzard',0],
 ['Chloe','Throws snowballs faster',1],
 ['Flurry','Extra-long shield',2],
 ['Chip','One extra heart',4],
 ['Pip','Freezes time a little longer',6],
 ['Dash','Charges blizzards faster',9],
 ['Piper','Paw save! Her star tag blocks the first hit.',0],
 ['Yeti','Each blizzard slows time for 3 seconds.',16],
 ['Princess','Candy Cane Princess heals a heart with any gift.',20],
 ['Nutcracker','Every shield block adds 3 blizzard charges.',24]
];
const lands=['North Pole','Candy Village','Ice Palace','Sleigh Summit','Aurora Falls','Peppermint Keep','Toytown','Lantern Woods','Starry Heights'];
const scenes=['village','candy','ice','summit','cavern','peppermint','factory','grove','star'];
const difficulties=['Easy','Medium','Hard'];
const crowns=[3,4,5,7,2,8,9,1,0];
const speeds=[
 // time between attacks, warning time, projectile time, movement, number of attackers
 [1,1,1,1,1], [.65,.75,.81,1.21,2], [.41,.53,.64,1.5,3]
];
const stages=[
 // hits to win, seconds, simultaneous friends, attack delay, special rule, title
 [8,0,3,4.8,'learn','First snow'],
 [12,40,3,3.9,'gifts','Gift hunt'],
 [15,40,4,3.5,'slide','Sleigh slides'],
 [8,43,3,3.7,'boss','Cookie crown'],
 [16,39,4,3.3,'gifts','Sugar rush'],
 [18,42,4,3.1,'duck','Peekaboo'],
 [20,43,5,3.1,'slide','Candy dash'],
 [10,44,4,3,'boss','Penguin parade'],
 [20,42,5,2.9,'duck','Crystal caves'],
 [23,44,5,2.8,'slide','Polar drift'],
 [25,45,5,2.7,'storm','Flurry frenzy'],
 [12,48,5,2.65,'boss','Royal rumble'],
 [25,45,5,2.75,'slide','Lift off'],
 [26,45,5,2.7,'gifts','Snow day parcels'],
 [27,46,5,2.65,'rush','Downhill race'],
 [13,47,5,2.65,'boss','King of the mountain'],
 [26,45,5,2.65,'duck','Behind the ice'],
 [27,45,5,2.65,'glow','Firefly chase'],
 [28,46,5,2.6,'storm','Waterfall whirl'],
 [14,48,5,2.6,'boss','Crystal crown'],
 [28,45,5,2.6,'gifts','Sugar sparkles'],
 [29,46,5,2.6,'rush','Candy slide'],
 [30,46,5,2.55,'glow','Golden gumdrops'],
 [15,48,5,2.55,'boss','Peppermint princess'],
 [30,47,5,2.55,'slide','Clockwork skates'],
 [32,47,5,2.5,'gifts','Special delivery'],
 [31,47,5,2.5,'storm','Wind-up whirlwind'],
 [16,50,5,2.5,'boss','Nutcracker march'],
 [32,48,5,2.5,'duck','Hide and seek'],
 [34,48,5,2.5,'glow','Light the forest'],
 [33,48,5,2.45,'rush','Treetop dash'],
 [17,51,5,2.45,'boss','Queen of the pines'],
 [34,49,5,2.45,'rush','Comet chase'],
 [36,50,5,2.4,'glow','Shooting stars'],
 [36,50,5,2.4,'storm','Midnight magic'],
 [18,54,5,2.4,'boss','Santa’s last stand']
];
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
const seedRandom=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
class Brawl{
 constructor({level=0,hero=0,duel=false,difficulty=0,challenge=null,seed=1,cozy=false,emit=()=>{}}={}){
  this.level=level;this.zone=duel?seed%lands.length:Math.floor(level/4);this.hero=duel?0:hero;this.duel=duel;this.cozy=!duel&&cozy;this.emit=emit;
  this.rng=seedRandom(seed);
  this.difficulty=this.cozy?0:difficulty;
  const [gap,warn,flight,motion,batch]=speeds[this.difficulty];
  this.flight=(duel?1.55:Math.max(1,1.63-level*.05))*flight;
  this.warning=(duel?.95:Math.max(.89,1.3-level*.035))*warn;
  this.batch=batch;this.motion=motion;this.volley=0;this.glowAt=0;
  this.rescue=this.hero===6;this.quest=!!challenge;
  const [need,duration,n,delay,mode]=duel?[Infinity,30,4,3,'duel']:(challenge||stages[level]);
  this.need=need;this.duration=this.cozy?0:duration;this.remaining=this.duration;
  this.mode=mode;this.wait=(this.difficulty?Math.min(3.7,delay):delay)*gap*(this.cozy?1.5:1);this.boss=mode==='boss';
  this.maxLife=4+(hero===3&&!duel?1:0);this.life=this.maxLife;
  this.allTags=0;this.clock=0;this.world=0;this.hit=0;this.points=0;this.best=0;this.streak=0;this.chainTime=0;this.blocks=0;this.presents=0;
  this.running=false;this.done=false;this.cool=0;this.recoil=0;this.ouch=0;this.stun=0;this.safety=0;
  this.ice=0;this.guard=0;this.recharge=0;this.maxCharge=this.hero===5?5:7;this.energy=this.hero===0&&!duel?this.maxCharge:0;
  this.shots=[];this.bad=[];this.player=.5;this.aim=.5;this.gift=null;this.giftAt=duel||level===0?Infinity:mode==='gifts'?3:5;
  this.foes=[];this.attackAt=2.6*gap;this.nextId=0;
  this.slots= n===3?[[.5,.435],[.205,.61],[.795,.61]]:n===4?[[.31,.43],[.69,.43],[.16,.625],[.84,.625]]:[[.17,.43],[.5,.43],[.83,.43],[.32,.625],[.68,.625]];
  this.pool=(level<12&&!challenge&&!duel?[1,2,3,4,5,0]:[1,2,3,4,5,6,7,8,9,0]).filter(x=>x!==this.hero);
  let pool=this.pool.slice();
  if(this.quest&&challenge[6]!==undefined&&!this.boss){
   pool=[challenge[6],...pool.filter(v=>v!==challenge[6])];
  }
  if(this.boss){
   const boss=challenge?.[6]??crowns[this.zone],first=boss===this.hero?(boss===0?6:0):boss;pool=[first,...pool.filter(x=>x!==first)];
   if(n===5)this.slots.push(this.slots.splice(0,1)[0]);
  }else if((level>0||duel)&&!(this.quest&&challenge[6]!==undefined)){let cut=Math.floor(this.rng()*(level<12&&!challenge&&!duel?5:pool.length));pool=pool.slice(cut).concat(pool.slice(0,cut))}
  this.slots.forEach(([x,y],i)=>this.foes.push({id:++this.nextId,slot:i,x,y,ox:x,kind:pool[i],boss:this.boss&&i===0,up:1,down:0,age:0,fire:0,warn:0,phase:this.rng()*6.28,flash:0,hide:0,peek:2.5+4*this.rng()}));
 }
 start(){this.running=true}
 block(){
  if(this.done||this.recharge>0||this.stun>0)return false;
  this.start();this.guard=this.hero===2?2.45:1.55;this.recharge=this.guard+1.6;this.emit('shield');return true;
 }
 blizzard(){
  if(this.done||this.energy<this.maxCharge||this.stun>0)return false;
  let batch=this.foes.filter(f=>f.up>.3&&!f.down);
  if(!batch.length)return false;
  this.start();this.energy=0;this.recoil=.24;
  batch.forEach(f=>this.launch(f,f.x,f.y-.06,true));
  if(this.hero===7)this.ice=Math.max(3,this.ice);
  this.bad=[];this.emit('blizzard');return true;
 }
 launch(foe,x,y,magic=false){
  this.shots.push({id:foe?.id,x0:this.player+.045,y0:.828,x,y,t:0,life:.19+(.7-y)*.21,magic});
 }
 fire(target,x,y){
  if(this.done||this.cool>0||this.stun>0)return false;
  this.start();this.cool=this.hero===1?.245:.32;this.aim=limit(.5+(x-.5)*.47,.28,.72);
  this.recoil=.24;
  this.launch(target,x,y);this.emit('throw');return true;
 }
 attack(foe){
  foe.fire=.38;this.bad.push({x0:foe.x,y0:foe.y-.08,x:this.player,y:.855,t:0,life:this.flight});
  this.emit('incoming',foe);
 }
 strike(b){
  this.emit('splash',b);
  if(this.gift&&b.id===this.gift.id){
   let type=this.gift.kind;this.presents++;this.gift=null;
   if(type===0||this.hero===8)this.life=Math.min(this.life+1,this.maxLife);
   if(type===1)this.ice=this.hero===4?7:4.8;
   if(type===2)this.energy=this.maxCharge;
   this.points+=150;this.emit('gift',type);return;
  }
  const f=this.foes.find(q=>q.id===b.id);
  if(!f||f.down){if(!b.magic&&!b.id)this.streak=0;return}
  this.streak=this.chainTime>0?this.streak+1:1;
  this.chainTime=2.4;this.best=Math.max(this.streak,this.best);
  let score=100+25*Math.min(5,this.streak-1);
  if(f.boss)score+=100;
  this.points+=score;this.allTags++;
  if(!this.boss||f.boss)this.hit++;
  if(f.lit){
   f.lit=false;this.hit=Math.min(this.need,this.hit+1);
   this.glowAt=this.world+.35;this.emit('double',f)
  }
  if(!b.magic)this.energy=Math.min(this.maxCharge,this.energy+1);
  // On Hard the final instant of a throw is already committed. Magic clears the volley.
  if(this.difficulty===2&&!b.magic&&f.warn>0&&f.warn<=.21)this.attack(f);
  f.flash=.24;f.down=f.boss?.62:(this.duel?1.12:1.04+this.rng()*.85)*[1,.86,.70][this.difficulty];
  f.warn=0;f.hide=0;
  this.emit('tag',{f,score});
  if(this.hit>=this.need)this.end(true);
  else if(f.boss&&this.hit%2===0){
   // The crowned friend changes forts every other hit.
   const ally=this.foes[1+Math.floor(this.rng()*(this.foes.length-1))];
   f.boss=false;ally.boss=true;
   [f.kind,ally.kind]=[ally.kind,f.kind];
   ally.up=0;ally.down=.52;ally.warn=0;ally.hide=0;ally.id=++this.nextId;
  }
 }
 end(won){
  if(this.done)return;
  this.done=true;this.running=false;
  const comboGoal=this.level===0?3:5;
  this.won=won;this.stars=won?1+Number(this.life>=this.maxLife-1)+Number(this.best>=comboGoal):0;
  this.emit('end',{won,stars:this.stars});
 }
 step(dt){
  if(!this.running||this.done)return;
  this.clock+=dt;
  const ds=dt*(this.ice>0?.32:1);this.world+=ds;
  this.player+=(this.aim-this.player)*Math.min(1,dt*4.2);
  for(let k of ['cool','recoil','guard','recharge','safety','ouch','stun','ice','chainTime'])this[k]=Math.max(0,this[k]-dt);
  if(!this.chainTime)this.streak=0;
  for(const f of this.foes){
   f.fire=Math.max(0,f.fire-dt);f.flash=Math.max(0,f.flash-dt);
   if(f.down>0){
    f.down=Math.max(0,f.down-dt);f.up=Math.max(0,f.up-dt*4.4);
    if(!f.down){f.age=0;f.id=++this.nextId;if(!f.boss&&!this.duel){
     const next=this.pool.filter(k=>k!==this.hero&&!this.foes.some(other=>other!==f&&other.kind===k));
     f.kind=next[Math.floor(this.rng()*next.length)]??f.kind;
    }}
    continue;
   }
   f.age+=ds;
   if(this.mode==='duck'||this.mode==='storm'||this.mode==='rush'||f.boss){
    f.peek-=ds;if(f.peek<=0){if(!f.warn)f.hide=.78;f.peek=3+this.rng()*3}
    f.hide=Math.max(0,f.hide-ds);
   }
   f.up=limit(f.up+(f.hide?-1:1)*dt*4.7,0,1);
   const amp=this.mode==='rush'?.099:this.mode==='slide'||this.mode==='storm'?.081:f.boss?.058:this.duel?.048:.023;
   f.x=f.ox+amp*Math.sin(this.world*this.motion*(this.mode==='rush'?3.25:this.mode==='slide'?2.5:1.7)+f.phase);
   if(f.warn>0){f.warn=Math.max(0,f.warn-ds);if(!f.warn)this.attack(f)}
  }
  if(this.mode==='glow'&&this.world>=this.glowAt){
   const up=this.foes.filter(f=>!f.down&&f.up>.65&&!f.lit);
   if(up.length){
    for(const f of this.foes)f.lit=false;
    up[Math.floor(this.rng()*up.length)].lit=true;this.glowAt=this.world+2.6
   }
  }
  if(this.world>=this.attackAt){
   let list=this.foes.filter(f=>f.up>.85&&!f.down&&!f.hide&&!f.warn);
   if(list.length||this.duel){
    let f=this.duel?this.foes[Math.floor(this.rng()*this.foes.length)]:list[Math.floor(this.rng()*list.length)];if(!f.down&&f.up>.6)f.warn=this.warning;
    this.attackAt=this.duel?this.attackAt+this.wait:this.world+this.wait*(.78+.39*this.rng());
    this.volley++;
    const count=this.mode==='storm'?Math.max(this.batch,2):this.volley%3===1&&this.difficulty!==2?1:this.batch;
    list.filter(q=>q!==f).slice(0,count-1).forEach((q,i)=>q.warn=this.warning+(this.difficulty===2?.29:.46)*(i+1));
    this.emit('windup',f)
   }
  }
  if(this.world>=this.giftAt){
   this.giftAt=this.world+(this.mode==='gifts'?6:9);
   this.gift={id:-++this.nextId,x:.5,y:.60,born:this.world,kind:this.life<this.maxLife&&this.rng()<.55?0:this.rng()<.55?1:2};
  }
  if(this.gift){
   let p=this.world-this.gift.born;this.gift.y=this.slots.length===5?.535:.615;this.gift.x=.5+Math.sin(p*2)*(this.slots.length===5?.03:.085);
   if(p>4)this.gift=null;
  }
  for(let i=this.shots.length-1;i>=0;i--){
   let b=this.shots[i];b.t+=dt/b.life;
   if(b.id){let dest=this.foes.find(f=>f.id===b.id);
    if(dest){b.x=dest.x;b.y=dest.y-(dest.boss?.094:.065)}
    else if(this.gift?.id===b.id){b.x=this.gift.x;b.y=this.gift.y}
   }
   if(b.t>=1){this.shots.splice(i,1);this.strike(b);if(this.done)return}
  }
  for(let i=this.bad.length-1;i>=0;i--){
   let b=this.bad[i];b.t+=ds/b.life;
   if(b.t>=1){
    this.bad.splice(i,1);this.emit('splash',b);
    if(this.guard>0){this.blocks++;this.points+=75;
     if(this.hero===9)this.energy=Math.min(this.energy+3,this.maxCharge);this.emit('block');continue}
    if(Math.abs(b.x-this.player)>.16||this.safety>0)continue;
    if(this.rescue){this.rescue=false;this.safety=1.1;this.emit('rescue');continue}
    this.ouch=.5;this.safety=1.1;this.streak=0;
    if(!this.duel&&!this.cozy)this.life--;
    else this.stun=.62;
    this.emit('ouch');if(this.life<=0){this.end(false);return}
   }
  }
  if(this.duration){
   this.remaining=Math.max(0,this.remaining-dt);
   if(!this.remaining)this.end(this.duel)
  }
 }
}
if(typeof module!=='undefined')module.exports={Brawl,stages,roster,limit,scenes,lands,crowns,seedRandom,difficulties};
