'use strict';
// Normalized world coordinates keep every throw live across a phone rotation.
const roster = [
 ['Santa','Starts with a full blizzard',0],
 ['Chloe','Throws snowballs faster',1],
 ['Flurry','Extra-long shield',2],
 ['Chip','One extra heart',4],
 ['Pip','Freezes time a little longer',6],
 ['Dash','Charges blizzards faster',9]
];
const lands=['North Pole','Candy Village','Ice Palace'];
const scenes=['village','candy','ice'];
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
 [12,48,5,2.65,'boss','Royal rumble']
];
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
const seedRandom=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
class Brawl{
 constructor({level=0,hero=0,duel=false,seed=1,cozy=false,emit=()=>{}}={}){
  this.level=level;this.zone=duel?seed%3:Math.floor(level/4);this.hero=duel?0:hero;this.duel=duel;this.cozy=!duel&&cozy;this.emit=emit;
  this.rng=seedRandom(seed);
  const [need,duration,n,delay,mode]=duel?[Infinity,30,4,3,'duel']:stages[level];
  this.need=need;this.duration=this.cozy?0:duration;this.remaining=this.duration;
  this.mode=mode;this.wait=delay*(this.cozy?1.5:1);this.boss=mode==='boss';
  this.maxLife=4+(hero===3&&!duel?1:0);this.life=this.maxLife;
  this.allTags=0;this.clock=0;this.world=0;this.hit=0;this.points=0;this.best=0;this.streak=0;this.chainTime=0;this.blocks=0;this.presents=0;
  this.running=false;this.done=false;this.cool=0;this.recoil=0;this.ouch=0;this.stun=0;this.safety=0;
  this.ice=0;this.guard=0;this.recharge=0;this.maxCharge=this.hero===5?5:7;this.energy=this.hero===0&&!duel?this.maxCharge:0;
  this.shots=[];this.bad=[];this.player=.5;this.aim=.5;this.gift=null;this.giftAt=duel||level===0?Infinity:mode==='gifts'?3:5;
  this.foes=[];this.attackAt=2.6;this.nextId=0;
  this.slots= n===3?[[.5,.435],[.205,.61],[.795,.61]]:n===4?[[.31,.43],[.69,.43],[.16,.625],[.84,.625]]:[[.17,.43],[.5,.43],[.83,.43],[.32,.625],[.68,.625]];
  let pool=[1,2,3,4,5,0].filter(x=>x!==this.hero);
  if(this.boss){
   const boss=[3,4,5][this.zone],first=boss===this.hero?0:boss;pool=[first,...pool.filter(x=>x!==first)];
   if(n===5)this.slots.push(this.slots.splice(0,1)[0]);
  }else if(level>0||duel){let cut=Math.floor(this.rng()*5);pool=pool.slice(cut).concat(pool.slice(0,cut))}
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
  foe.fire=.38;this.bad.push({x0:foe.x,y0:foe.y-.08,x:this.player,y:.855,t:0,life:this.duel?1.55:Math.max(1,1.63-this.level*.05)});
  this.emit('incoming',foe);
 }
 strike(b){
  this.emit('splash',b);
  if(this.gift&&b.id===this.gift.id){
   let type=this.gift.kind;this.presents++;this.gift=null;
   if(type===0)this.life=Math.min(this.life+1,this.maxLife);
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
  if(!b.magic)this.energy=Math.min(this.maxCharge,this.energy+1);
  f.flash=.24;f.down=f.boss?.62:(this.duel?1.12:1.04+this.rng()*.85);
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
     const next=[0,1,2,3,4,5].filter(k=>k!==this.hero&&!this.foes.some(other=>other!==f&&other.kind===k));
     f.kind=next[Math.floor(this.rng()*next.length)]??f.kind;
    }}
    continue;
   }
   f.age+=ds;
   if(this.mode==='duck'||this.mode==='storm'||f.boss){
    f.peek-=ds;if(f.peek<=0){if(!f.warn)f.hide=.78;f.peek=3+this.rng()*3}
    f.hide=Math.max(0,f.hide-ds);
   }
   f.up=limit(f.up+(f.hide?-1:1)*dt*4.7,0,1);
   const amp=this.mode==='slide'||this.mode==='storm'?.081:f.boss?.058:this.duel?.048:.023;
   f.x=f.ox+amp*Math.sin(this.world*(this.mode==='slide'?2.5:1.7)+f.phase);
   if(f.warn>0){f.warn=Math.max(0,f.warn-ds);if(!f.warn)this.attack(f)}
  }
  if(this.world>=this.attackAt){
   let list=this.foes.filter(f=>f.up>.85&&!f.down&&!f.hide&&!f.warn);
   if(list.length||this.duel){
    let f=this.duel?this.foes[Math.floor(this.rng()*this.foes.length)]:list[Math.floor(this.rng()*list.length)];if(!f.down&&f.up>.6)f.warn=this.duel?.95:1.3-this.level*.035;
    this.attackAt=this.duel?this.attackAt+this.wait:this.world+this.wait*(.78+.39*this.rng());
    if(this.mode==='storm'&&list.length>1)list.find(q=>q!==f).warn=f.warn+.46;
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
    if(this.guard>0){this.blocks++;this.points+=75;this.emit('block');continue}
    if(Math.abs(b.x-this.player)>.16||this.safety>0)continue;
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
if(typeof module!=='undefined')module.exports={Brawl,stages,roster,limit};
