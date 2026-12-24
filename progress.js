'use strict';
// Preserve the original save key so installed games can upgrade in place.
const storageKey='snow.brawl.1';
const newQuest=()=>({pieces:0,won:false,paw:false,pairs:false,met:false,x:null,y:null});
function restoreProfile(data={},motion=true){
 const series=(a,max)=>stages.map((_,i)=>Number.isInteger(a?.[i])?limit(a[i],0,max):0);
 const p={stars:series(data.stars,3),scores:series(data.scores,1e8),
  ranks:series(data.ranks,3),hero:0,difficulty:0,blocks:0,tags:0,gifts:0,combo:0,duel:0,rounds:0,
  piperWin:false,muted:false,music:true,cozy:false,motion,chapter:0,journey:lands.map((_,i)=>({...newQuest(),...data.journey?.[i]}))};
 for(const k in p){
  if(typeof p[k]==='boolean'&&typeof data[k]==='boolean')p[k]=data[k];
  if(typeof p[k]==='number'&&Number.isSafeInteger(data[k])&&data[k]>=0)p[k]=data[k]
 }
 if(!roster[p.hero]||roster[p.hero][2]>p.stars.filter(Boolean).length)p.hero=0;
 if(!lands[p.chapter])p.chapter=0;
 if(!difficulties[p.difficulty]||p.cozy)p.difficulty=0;
 return p
}
function freshStart(p){
 const {motion,muted,music}=p;
 return restoreProfile({motion,muted,music})
}
function trophies(p){
 const n=p.stars.filter(Boolean).length;
 const count=p.journey.filter(q=>q.won).length;
 return [
  [0,'First flurry','Win a round',n>0],[5,'Snowball ace','Land 100 hits',p.tags>=100],
  [4,'Quick mittens','Block 5 throws',p.blocks>=5],[3,'Gift catcher','Hit 5 gifts',p.gifts>=5],
  [0,'On a roll','Get a 10-hit combo',p.combo>=10],[2,'Best buddies','Finish a duel',p.rounds>0],
  [2,'Royal champion','Beat the first 12 levels',n>=12],[0,'Star collector','Get 36 stars in levels 1–12',p.stars.slice(0,12).every(s=>s===3)],
  ['front6','Paw patrol','Win a round as Piper',!!p.piperWin],
  ['front7','Snow squad','Unlock all 10 heroes',roster.every(r=>r[2]<=n)],
  ['front8','Quick as candy','Win on Medium or Hard',p.ranks.some(r=>r>=2)],
  ['front9','Brass buttons','Win on Hard',p.ranks.includes(3)],
  ['front1','Star guide','Light all 9 star gates',count===lands.length],
  ['front6','Super sniffer','Find all 9 hidden paw prints',p.journey.every(q=>q.paw)],
  [2,'Snow champion','Beat all 36 levels',n===stages.length],
  [0,'Perfect winter','Earn all 108 stars',p.stars.every(s=>s===3)]
 ]
}
function recordBrawl(p,b){
 p.tags+=b.allTags;p.gifts+=b.presents;p.blocks+=b.blocks;p.combo=Math.max(p.combo,b.best);
 if(b.won&&b.hero===6)p.piperWin=true;
 if(b.quest){
  if(b.won)p.journey[b.zone].won=true;
  return
 }
 const n=b.level;
 p.scores[n]=Math.max(p.scores[n],b.points);
 p.stars[n]=Math.max(p.stars[n],b.stars);
 if(b.won&&!b.cozy)p.ranks[n]=Math.max(p.ranks[n],b.difficulty+1)
}
