'use strict';
// Piper’s Star Trail has its own checkpoints. Campaign scores are never awarded for a quest.
const progress=()=>profile.journey[roaming.z];
const bitCount=q=>(q.pieces&1)+((q.pieces>>1)&1)+((q.pieces>>2)&1);
const canTravel=z=>z===0||profile.journey[z-1].won;
const guideName=i=>i===8?'Princess':roster[i][0];
const starCount=()=>profile.journey.filter(q=>q.won).length;
const pawCount=()=>profile.journey.filter(q=>q.paw).length;
const pawSVG='<svg viewBox="0 0 42 42" aria-hidden="true"><g fill="currentColor"><ellipse cx="8" cy="16" rx="5" ry="7" transform="rotate(-22 8 16)"/><ellipse cx="17" cy="9" rx="4.7" ry="7"/><ellipse cx="28" cy="9" rx="4.7" ry="7"/><ellipse cx="36" cy="18" rx="4.7" ry="7" transform="rotate(22 36 18)"/><path d="M7 32Q17 9 29 22Q43 42 24 38Q5 43 7 32"/></g></svg>';
let trailKeys=new Set(),stick=null,targetKey='',camera={};
$('trailPause').innerHTML=pic('pause');
function story(){
 const z=profile.chapter,chapter=chapters[z],q=profile.journey[z];
 show('story','Piper’s Star Trail',`
  <div class="panorama story" style="background-image:url(art/${scenes[z]}.webp)">${art('front6')}<b>${z+1} · ${lands[z]}</b></div>
  <h3>${chapter.name}</h3>
  <p>${starCount()===9?'The North Star shines again! Explore any world to find hidden paw prints.':q.met?objective(z):z?'Find '+guideName(chapter.guide)+' and help Piper recover the next spark.':'The North Star broke into nine sparks! Explore as Piper. Find your friends and win snowball fights to light the sky.'}</p>
  ${difficultyBar()}${button('walk-'+z,q.met?'Continue adventure':'Explore with Piper','primary')}
  ${button('book','World map · '+starCount()+' of 9 sparks')}`)
}
function objective(z){
 const q=profile.journey[z],ch=chapters[z],count=bitCount(q);
 if(q.won)return z===8?'Light the North Star':'Find the star gate';
 if(!q.met||count===3)return 'Talk to '+guideName(ch.guide);
 return ch.verb+' '+ch.thing+' · '+count+'/3'
}
function book(){
 stopWalking();snapshotTrail();
 show('book','World map',`<div class="tally">${art(0)}${starCount()} / 9 sparks ${pawSVG} ${pawCount()} / 9 prints</div>
 <div class="storyGrid">${chapters.map((ch,i)=>{
  const q=profile.journey[i];
  return button('walk-'+i,`<span>${i+1} · ${lands[i]}</span>${art('front'+ch.guide)}<i>${q.won?'★ ':''}${q.paw?pawSVG:''}${!canTravel(i)?pic('lock'):!q.won?bitCount(q)+'/3':''}</i>`,'storyTile '+(profile.chapter===i?'active':''),`style="background-image:url(art/${scenes[i]}.webp)" ${!canTravel(i)?'disabled':''}`)
 }).join('')}</div>
 <p class="sub">Win each friend’s match to open the next world. Find a hidden gold paw in each land to give Piper a trail of stars.</p>
 ${button('home','Home')}`,roaming?'backTrail':'adventure',true)
}
function snapshotTrail(){
 if(!roaming)return;
 const q=progress();q.x=roaming.pet.x;q.y=roaming.pet.y;save()
}
function stopWalking(){
 trailKeys.clear();stick=null;$('stick').firstElementChild.style.transform='';
 if(roaming){roaming.path=[];roaming.intent=null;roaming.walking=false}
}
function leaveTrail(){
 if(roaming){
  snapshotTrail();stopWalking();
  if(roaming.ground){roaming.ground.width=1;roaming.ground.height=1}
  roaming=null
 }
 $('trek').hidden=true;$('app').classList.remove('walking')
}
async function walk(z){
 if(!canTravel(z))return;
 const ticket=++requestNo;
 if(!loaded){
  toast('Following the paw prints…');const ok=await ready;
  if(ticket!==requestNo)return;
  if(!ok.every(Boolean)){toast('Reopen online to load the snowy worlds.');return}
  loaded=true
 }
 leaveTrail();profile.chapter=z;
 const w=makeWorld(z),q=profile.journey[z];
 const valid=Number.isFinite(q.x)&&Number.isFinite(q.y)&&w.safe(Math.round(q.x),Math.round(q.y));
 roaming={...w,pet:valid?{x:q.x,y:q.y}:{x:w.start.x,y:w.start.y},walking:false,path:[],intent:null,
  step:0,face:1,back:false,prints:[],shimmer:[],stamp:0,saveAt:0,tip:q.met?0:5};
 save();backTrail()
}
function backTrail(){
 if(!roaming){home();return}
 close();g=null;duel=null;paused=false;finishTime=0;hold=null;queued=null;fx=[];targetKey='';
 $('home').hidden=true;$('hud').hidden=true;$('trek').hidden=false;$('app').classList.add('playing','walking');
 $('arena').setAttribute('aria-label','Explore as Piper. Tap a spot to walk, or use the arrow keys.');
 stopWalking();music();refreshTask();drawWorld()
}
function trailPause(){
 stopWalking();snapshotTrail();
 show('trailPause','Trail break',`<h3>${lands[roaming.z]}</h3><p>${objective(roaming.z)}</p>${difficultyBar()}${button('backTrail','Keep exploring','primary')}
 <div class="line">${button('book','World map')}${button('trailSound',profile.muted?'Sound off':'Sound on')}</div>
 <p class="sub">Tap the snow to walk, drag the stick, or use the arrow keys. Tap a friend to talk. Tap the goal at the top for a map.</p>
 ${button('home','Save & go home')}`,'backTrail')
}
function closeTo(o){return dist(roaming.pet,o)<2.15}
function collectable(o){return o.type==='item'&&!(progress().pieces&(1<<o.id))||o.type==='paw'&&!progress().paw}
function targets(){
 const w=roaming,q=progress();
 if(q.won)return [w.door];
 if(!q.met||bitCount(q)===3)return [w.guide];
 return w.pickups.filter(collectable).sort((a,b)=>dist(a,w.pet)-dist(b,w.pet))
}
function neighbor(){
 const w=roaming;
 return [w.guide,w.friend,w.door].find(closeTo)
}
function refreshTask(){
 const w=roaming,o=neighbor(),action=o?o.type==='gate'?(progress().won?'Enter':'Gate'):'Talk':'Map';
 const goal=objective(w.z),key=goal+action+w.z;
 if(targetKey!==key){
  $('trailTask').innerHTML=`<small>${lands[w.z]}</small><strong>${goal}</strong>`;
  $('interact').textContent=action;targetKey=key
 }
 $('walkTip').hidden=w.tip<=0;
}
function talk(o){
 const w=roaming,q=progress(),ch=w.ch;stopWalking();
 if(o.type==='gate'){
  if(!q.won){toast('Win '+guideName(ch.guide)+'’s match to open the gate.');return}
  if(w.z===8){ending();return}
  show('nextGate','A new world!',`<div class="panorama story" style="background-image:url(art/${scenes[w.z+1]}.webp)">${art('front6')}<b>${lands[w.z+1]}</b></div><h3>${chapters[w.z+1].name}</h3>${button('walk-'+(w.z+1),'Step through','primary')}${button('backTrail','Stay here')}`,'backTrail');return
 }
 const guide=o.type==='guide',full=bitCount(q)===3;
 if(guide){q.met=true;snapshotTrail();if(full&&!q.won){showdown();return}}
 show('chat',guideName(o.hero),`${art('front'+o.hero,'speaker')}<p class="speech">${guide?q.won?ch.end:ch.intro:ch.clue}</p>
 <h3>${objective(w.z)}</h3>${button('backTrail','Let’s go!','primary')}${q.won&&guide?button('showdown','Play match again'):''}${!guide?button('pairs',q.paw?'Play Snow Pairs':'Play for a paw clue'):''}`,'backTrail')
}
function showdown(){
 const {ch}=roaming,[hits,sec,,,type]=ch.goal;
 show('showdown',guideName(ch.guide)+'’s match',`${art('front'+ch.guide,'speaker')}<p>${ch.battle}</p>
 <h3>${hits} ${type==='boss'?'crown ':''}hits${!profile.cozy?' · '+sec+' seconds':''}</h3>${difficultyBar()}
 ${button('questBattle','Brawl as Piper','primary')}${button('backTrail','Explore more')}`,'backTrail')
}
function questBattle(){
 snapshotTrail();stopWalking();start(roaming.z*4+1,false,[...roaming.ch.goal.slice(0,6),roaming.ch.guide])
}
function finishQuest(b){
 const {z,ch}=roaming;if(b.won)celebrate();
 show('questResult',b.won?'Spark recovered!':'So close!',`${art(b.won?0:'front6','medal')}
 <h3>${b.won?starCount()+' of 9 sparks':b.hit+' of '+b.need+' hits'}</h3>
 <p>${b.won?ch.end:'Block red snowballs with your shield. Your finds are safe!'}</p>
 ${button(b.won?'backTrail':'retry',b.won?'Find the gate':'Try again','primary')}
 <div class="line">${b.won?button('book','World map'):button('backTrail','Explore')}${b.won?button('home','Home'):button('cozy','Cozy mode')}</div>`,'backTrail')
}
function ending(){
 if(starCount()<9){book();return}
 celebrate();playSound('win');
 show('ending','Piper did it!',`<div class="panorama story" style="background-image:url(art/star.webp)">${art('front6')}<b>9 of 9 sparks</b></div>
 <p>Piper shook her scarf. Nine little lights spun up into the night and became the North Star again.</p>
 <p>“One more thing,” said Santa. He pinned a golden paw on her scarf. “For the bravest nose in the North.”</p><h3>The end</h3>
 ${button('book','Explore again','primary')}${button('home','Home')}`,'backTrail')
}
function compass(){
 const w=roaming;
 stopWalking();
 const marks=w.nodes.filter(o=>o.type!=='piper'&&(o.type!=='paw'||progress().pairs&&!progress().paw)&&(o.type!=='item'||collectable(o)));
 show('compass',lands[w.z],`<h3>${objective(w.z)}</h3><div id="mini"><canvas id="sketch" width="720" height="580"></canvas>
 ${[...marks,w.pet].map(o=>button('seek-'+w.nodes.indexOf(o),pinArt(o),'pin '+(targets().includes(o)?'seek':''),`style="left:${(o.x+.5)/cols*100}%;top:${(o.y+.5)/rows*100}%" aria-label="${o===w.pet?'Piper':o.hero!==undefined?guideName(o.hero):o===w.door?'Gate':o===w.paw?'Hidden paw':w.ch.thing}" ${o===w.pet?'disabled':''}`)).join('')}</div>
 <p>Tap a picture to walk there. ${progress().paw?'Golden paw found!':progress().pairs?'Tap the paw to follow the clue.':'Play Snow Pairs with '+guideName(w.ch.friend)+' for a secret clue.'}</p>${button('backTrail','Back to Piper')}`,'backTrail');
 const c=$('sketch').getContext('2d');c.scale(20,20);
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  c.fillStyle=w.pond(j,i)?w.plank(j,i)?'#aa683d':'#298ed1':'#c4edfa';c.fillRect(j,i,1,1)
 }
 for(let p of w.props){c.fillStyle='#317889';c.beginPath();c.arc(p.x+.5,p.y+.5,1,0,7);c.fill()}
}
function trailAction(k,n){
 switch(k){
 case 'pairs':sideGame();break;
 case 'flip':flipCard(n);break;
 case 'adventure':story();break;
 case 'walk':walk(n);break;
 case 'book':book();break;
 case 'trailPause':trailPause();break;
 case 'trailSound':toggleSound();trailPause();break;
 case 'backTrail':backTrail();break;
 case 'showdown':showdown();break;
 case 'questBattle':questBattle();break;
 case 'compass':compass();break;
 case 'seek':{const o=roaming.nodes[n];backTrail();goTo(o);break}
 case 'interact':neighbor()?talk(neighbor()):compass();break
 }
}
function goTo(o){
 const w=roaming;w.intent=o;w.path=w.route(w.pet,o);w.tip=0;
 if(closeTo(o)&&['friend','guide','gate'].includes(o.type))talk(o)
}
function walkKey(k,e){
 if(k==='p'||k==='escape')trailPause();
 else if(k===' '||k==='enter'){if(e.target.closest('button'))return;e.preventDefault();trailAction('interact')}
 else if(k==='m')compass();
 else if(['w','a','s','d','arrowup','arrowleft','arrowright','arrowdown'].includes(k)){
  e.preventDefault();trailKeys.add(k);roaming.path=[];roaming.intent=null
 }
}
window.addEventListener('keyup',e=>trailKeys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{if(roaming&&!g){stopWalking();snapshotTrail()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&roaming&&!g){stopWalking();snapshotTrail()}});
$('stick').addEventListener('pointerdown',e=>{
 if(!roaming||page||stick)return;
 e.preventDefault();$('stick').setPointerCapture(e.pointerId);stick={id:e.pointerId};setStick(e);
 roaming.path=[];roaming.intent=null;roaming.tip=0
});
function setStick(e){
 if(!stick||stick.id!==e.pointerId)return;
 const r=$('stick').getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
 const len=Math.hypot(x,y),max=r.width*.32,factor=1/Math.max(max,len);
 stick.x=x*factor;stick.y=y*factor;
 $('stick').firstElementChild.style.transform='translate('+max*stick.x+'px,'+max*stick.y+'px)'
}
$('stick').addEventListener('pointermove',setStick);
for(const k of ['lostpointercapture','pointerup','pointercancel'])$('stick').addEventListener(k,e=>{
 if(stick?.id===e.pointerId){stick=null;$('stick').firstElementChild.style.transform='';snapshotTrail()}
});
$('arena').addEventListener('pointerdown',e=>{
 if(!roaming||g||page||e.button>0)return;
 e.preventDefault();
 const {u,l,t}=camera,pt={x:e.clientX/u+l,y:e.clientY/u+t};
 const target=roaming.nodes.find(o=>o.type!=='piper'&&(o.type!=='item'&&o.type!=='paw'||collectable(o))&&
 Math.abs(o.x-pt.x)<1.25&&pt.y>=o.y-(o.type==='gate'?4:o.hero!==undefined?3.4:2)&&pt.y<o.y+.65);
 goTo(target||pt)
});
function pickUp(o){
 const w=roaming,q=progress();
 if(o.type==='paw'){q.paw=true;toast(pawCount()===9?'All paws found! Star trail on!':'Secret paw! '+pawCount()+' of 9')}
 else{
  q.pieces|=1<<o.id;
  if(bitCount(q)===3)toast('Go see '+guideName(w.ch.guide)+'!');
 }
 playSound('spark',.93,1+bitCount(q)*.1);
 for(let i=0;i<(profile.motion?17:4);i++)w.shimmer.push({x:o.x,y:o.y-.45,u:Math.random()*6-3,v:-Math.random()*4-1,age:0});
 snapshotTrail()
}
function walkFrame(dt){
 while(dt>0&&!page){const slice=Math.min(.04,dt);advanceWalk(slice);dt-=slice}
 refreshTask();drawWorld()
}
function advanceWalk(dt){
 // A slight angle at a corner should slide along it, not stop the walk.
 const w=roaming,p=w.pet,old={...p};
 w.tip-=dt;
 const key=(a,b)=>+(trailKeys.has(a)||trailKeys.has(b));
 const vx=stick?.x??(key('d','arrowright')-key('a','arrowleft'));
 const vy=stick?.y??(key('s','arrowdown')-key('w','arrowup'));
 const speed=dt*5.6;
 if(vx||vy){
  const m=speed/Math.max(1,Math.hypot(vx,vy)),x=p.x+vx*m,y=p.y+vy*m;
  if(w.safe(Math.round(x),Math.round(p.y)))p.x=x;
  if(w.safe(Math.round(p.x),Math.round(y)))p.y=y
 }else if(w.path.length){
  const d=dist(p,w.path[0]),o=w.path[0];
  if(d<=speed){p.x=o.x;p.y=o.y;w.path.shift()}
  else{p.x+=(o.x-p.x)*speed/d;p.y+=(o.y-p.y)*speed/d}
 }
 const moved=dist(p,old);w.walking=moved>.001;
 if(w.walking){
  w.step+=moved*3.9;
  if(Math.abs(p.x-old.x)>.002)w.face=Math.sign(p.x-old.x);
  if(Math.abs(p.y-old.y)>.002)w.back=p.y<old.y;
  w.stamp+=moved;w.tip=0;
  if(w.stamp>.61){w.prints.push({x:p.x+Math.sin(w.step)*.22,y:p.y,age:0});w.stamp=0}
  if(time>w.saveAt){snapshotTrail();w.saveAt=time+1}
 }
 w.prints=w.prints.filter(v=>(v.age+=dt)<3.1);w.shimmer=w.shimmer.filter(v=>(v.age+=dt)<.72);
 for(const o of [...w.pickups,w.paw])if(collectable(o)&&dist(o,p)<1.05)pickUp(o);
 const o=w.intent;
 if(o&&['friend','guide','gate'].includes(o.type)&&closeTo(o))talk(o);
 if(!w.path.length&&w.intent){w.intent=null;snapshotTrail()}
}
// Draw the playfield in map units and sort objects by their feet for depth.
function propArt(id,x,y,size){
 const img=visual.props,k=img.naturalWidth/3;
 ctx.drawImage(img,k*(id%3)+2,k*Math.floor(id/3)+2,k-4,k-4,x-size*.5,y-size*.94,size,size)
}
function halo(x,y,r,color){
 const light=ctx.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
 circle(x,y,r,light)
}
function paw(x,y,s,color){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 circle(0,.12,.27,color);circle(-.2,.23,.16,color);circle(.2,.23,.16,color);
 for(const i of [-1.5,-.5,.5,1.5])circle(i*.235,Math.abs(i)>.8?-.11:-.32,.108,color);
 ctx.restore()
}
function drawWater(w,l,t,r,b,ctx){
 ctx.save();if(w.vertical)ctx.transform(0,1,1,0,0,0);
 ctx.translate(0,w.river);
 const x=w.vertical?t:l,y=w.vertical?b:r,im=visual.bridge;
 const tile=(u,v,offset,len)=>{
  if(u>=y||v<x)return;
  ctx.drawImage(im,offset,0,len,im.naturalHeight,u,-2.53,v-u+.016,5.06)
 };
 const [west,east]=w.bridges;
 // Join the lantern-topped bridge sections to matching stretches of water.
 const stretch=(a,b)=>{
  const n=Math.ceil((b-a)/6);
  for(let i=0;i<n;i++)tile(a+(b-a)*i/n,a+(b-a)*(i+1)/n,i%2?1310:15,842)
 };
 stretch(-6,west-2.35);tile(west-2.35,west+2.35,845,481);
 stretch(west+2.35,east-2.35);tile(east-2.35,east+2.35,845,481);stretch(east+2.35,43);
 ctx.restore()
}
function paintTerrain(w,l,t,r,b,ctx){
 const dot=(x,y,size,color)=>{ctx.beginPath();ctx.arc(x,y,size,0,7);ctx.fillStyle=color;ctx.fill()};
 const im=visual[scenes[w.z]],iw=im.naturalWidth,ih=im.naturalHeight;
 const tint=['#4aabf7','#f284b8','#5290fb','#ffac50','#5d58bd','#ff78a6','#598cdd','#a252bf','#352ba3'][w.z];
 ctx.fillStyle='#c6deff';ctx.fillRect(l-1,t-1,r-l+2,b-t+2);
 // Mirror the native foreground texture to avoid seams across the snowy field.
 const band=ih*.222;
 for(let i=Math.floor(l/34);i<r/34;i++)for(let j=Math.floor(t/8);j<b/8;j++){
  ctx.save();ctx.translate(i*34+(i%2?34:0),j*8+(j%2?8:0));ctx.scale(i%2?-1:1,j%2?-1:1);
  ctx.drawImage(im,0,ih-band,iw,band,0,0,34.02,8.02);ctx.restore()
 }
 ctx.fillStyle='#dbf2ff8a';ctx.fillRect(l,t,r-l,b-t);
 ctx.fillStyle=tint+'27';ctx.fillRect(l,t,r-l,b-t);
 if(t<1){
  const sw=Math.max(r-l,28),sx=l-(sw-r+l)*.5;
  ctx.drawImage(im,0,0,iw,ih*.78,sx,-10,sw,11);
  const grad=ctx.createLinearGradient(0,-1.5,0,3.5);
  grad.addColorStop(0,'#d2efff00');grad.addColorStop(.5,'#d2efffff');grad.addColorStop(1,'#d2efff00');
  ctx.fillStyle=grad;ctx.fillRect(l,-1.5,r-l,5);
 }
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();
 for(const [a,c] of w.tracks){
  if(c.type==='paw'||a.type==='paw')continue;
  const path=[a,...w.route(a,c)];
  ctx.moveTo(a.x,a.y);
  for(let i=1;i<path.length-1;i++){
   const p=path[i],q=path[i+1];
   ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)*.5,(p.y+q.y)*.5)
  }
  ctx.lineTo(c.x,c.y)
 }
 ctx.lineWidth=1.85;ctx.strokeStyle='#82a4e537';ctx.stroke();
 ctx.lineWidth=1.68;ctx.strokeStyle='#fffef934';ctx.stroke();
 ctx.lineWidth=1.46;ctx.strokeStyle='#fefeff21';ctx.stroke();
 for(const [x,y,q] of w.features)if(x>l-1&&x<r+1&&y>t-1&&y<b+1&&y>0){
  const size=q*.072;
  dot(x,y,size,'#ffffffca');dot(x+.16,y+.1,size*.74,'#83b1e199');
  if(q>.92){ctx.fillStyle='#ffffff';ctx.fillRect(x-.17,y-.02,.34,.04);ctx.fillRect(x-.02,y-.17,.04,.34)}
 }
 drawWater(w,l,t,r,b,ctx);
}
function terrain(w,l,t,r,b){
 if(!w.ground){
  const c=document.createElement('canvas');
  // Cache one snowy ground layer per active world, bounded on high-density phones.
  const scale=56;c.width=44*scale;c.height=48*scale;
  const off=c.getContext('2d',{alpha:false});off.scale(scale,scale);off.translate(4,10);
  paintTerrain(w,-4,-10,40,38,off);w.ground=c;
 }
 const scale=w.ground.width/44;
 ctx.drawImage(w.ground,(l+4)*scale,(t+10)*scale,(r-l)*scale,(b-t)*scale,l,t,r-l,b-t);
 ctx.save();if(w.vertical)ctx.transform(0,1,1,0,0,0);
 ctx.translate(0,w.river);
 const tick=profile.motion?time:0;
 for(let i=-4;i<40;i++){
  if(w.bridges.some(v=>Math.abs(v-i)<2.3)){
   if(w.bridges.includes(i))for(const s of [-1,1])for(const h of [-1,1])halo(i+s*1.56,1.9*h,.97,'#fff0847a')
  }else{
   const dx=i+.37*Math.sin(i*12+tick*.8),dy=.7*Math.sin(23*i+2),a=.08+Math.sin(tick*4+i*8)*.07;
   ctx.fillStyle='#e2ffff';ctx.fillRect(dx-a,dy-.009,a*2,.018);ctx.fillRect(dx-.009,dy-a,.018,a*2)
  }
 }
 ctx.restore();
 for(const v of w.prints){
  ctx.globalAlpha=1-v.age/3.1;
  if(pawCount()===9)sprite('icons0',v.x,v.y,.58);
  else paw(v.x,v.y,.42,'#5489bb96')
 }
 ctx.globalAlpha=1
}
function drawPick(o,w,clock){
 const y=o.y-.76+.125*Math.sin(clock*3+o.x);
 shade(o.x,o.y,1.45,.34);
 halo(o.x,y,1.22,'#fffbd8e6');
 circle(o.x,y,.69,'#237ac4ca','#ffffff',.06);
 circle(o.x,y,.61,'#46c2e4','#fff289',.05);
 const kind=o.type==='paw'?'paw':w.ch.icon;
 if(kind==='paw'){circle(o.x,y,.56,'#ffea66');paw(o.x,y,.96,'#a45210')}
 else if(kind==='lamp'||kind==='sweet'||kind==='crystal'){
  propArt({lamp:3,sweet:6,crystal:5}[kind],o.x,y+.57,1.22)
 }else if(kind==='bell'){
  ctx.save();ctx.translate(o.x,y);ctx.rotate(.23*Math.sin(clock*4));
  circle(0,-.32,.15,'#ff5f31','#ad461e',.04);circle(0,.33,.12,'#b65216');
  ctx.beginPath();ctx.moveTo(-.46,.27);ctx.bezierCurveTo(-.24,.06,-.38,-.36,0,-.34);ctx.bezierCurveTo(.38,-.36,.24,.06,.46,.27);ctx.closePath();
  ctx.fillStyle='#ffcb21';ctx.fill();ctx.strokeStyle='#bd590c';ctx.lineWidth=.05;ctx.stroke();
  circle(-.125,-.13,.093,'#fff799');ctx.restore()
 }else sprite('icons'+({star:0,heart:4,gift:3}[kind]),o.x,y,1.16,1.16,.15*Math.sin(clock*4))
}
function drawWorld(){
 const w=roaming,p=w.pet,q=progress(),clock=profile.motion?time:0;
 const u=Math.max(W/39,H/30,Math.min(W/10.1,H/12.5)),across=W/u,high=H/u;
 const l=limit(p.x-across*.5,-3,cols+2-across);
 const t=limit(p.y-high*.54,-Math.min(9,high*.48),rows+Math.min(7,high*.36)-high);
 const r=l+across,b=t+high;
 camera={l,t,u};ctx.save();ctx.scale(u,u);ctx.translate(-l,-t);terrain(w,l,t,r,b);
 if(w.path.length){
  for(let i=0;i<w.path.length;i++){let v=w.path[i];circle(v.x,v.y,i===w.path.length-1?.31:.095,'#178ed5bc','white',.052)}
 }
 const visible=o=>o.x>l-4&&o.x<r+4&&o.y>t-1&&o.y<b+6;
 const list=[...w.props.filter(visible),w.guide,w.friend,w.door,...w.pickups.filter(collectable),p];
 if(!q.paw)list.push(w.paw);
 const labels=[];
 list.sort((a,b)=>a.y-b.y);
 for(const o of list){
  const {x,y}=o;
  if(!visible(o))continue;
  if(o.type==='prop'){
   const s=o.size;shade(x,y-.15,s*.98,.29);
   if(y>p.y&&Math.abs(p.x-x)<s*.47&&y-p.y<s+.8)ctx.globalAlpha=.34;
   propArt(o.id,x,y,s);
   if(o.id===3)halo(x,y-s*.72,s*.51,'#ffe87b81');
   ctx.globalAlpha=1
  }else if(o.type==='gate'){
   shade(x,y,4.7,.3);if(q.won)halo(x,y-1.9,3.5,'#ffff8de0');
   ctx.globalAlpha=q.won?1:.8;propArt(4,x,y,4.1);ctx.globalAlpha=1;
   if(!q.won)circle(x,y-1.5,.71,'#092958b0','#d3fcff',.07);
   labels.push([x,y-1.63,q.won?'Enter':'Locked',q.won?'#ffed62':'white'])
  }else if(o===p){
   const step=w.walking?Math.sin(w.step):0;
   shade(x,y,2.25,.29);
   if(q.paw)halo(x,y-1,1.65,'#ffea9f82');
   ctx.save();ctx.translate(x,y);ctx.scale(w.face,1);
   sprite(w.walking&&w.back?'back6':'front6',0,-1.03-.17*Math.abs(step),2.19,2.19+Math.sin(clock*4)*.035,.09*step);
   ctx.restore()
  }else if(o.hero!==undefined){
   const guide=o.type==='guide';
   shade(x,y,2.1,.29);halo(x,y-1,1.96,guide?'#fff7a4ac':'#beeeff9d');
   sprite('front'+o.hero,x,y-1.12+Math.sin(clock*3)*.062,2.42,2.42,.034*Math.sin(clock*2));
   labels.push([x,y-2.65,guideName(o.hero)+(guide&&!q.won?' !':''),guide?'#fff774':'#fff'])
  }else drawPick(o,w,clock)
 }
 for(const v of w.shimmer){
  ctx.globalAlpha=1-v.age/.72;sprite('icons0',v.x+v.u*v.age,v.y+v.v*v.age,.37,.37,v.age*5)
 }
 ctx.restore();
 for(const [x,y,label,color] of labels)textAt(label,(x-l)*u,(y-t)*u,limit(u*.47,15,23),color);
 // Compass points toward the current goal and stays clear of the movement controls.
 const dest=targets()[0],dx=dest.x-p.x,dy=dest.y-p.y;
 if(!closeTo(dest)&&!w.path.length){
  const a=Math.atan2(dy,dx),pulse=Math.sin(clock*5)*.075,offset=1.87+pulse;
  const x=(p.x-l+offset*Math.cos(a))*u,y=(p.y-t-.86+offset*Math.sin(a))*u;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);const s=limit(u*.31,10,17);
  ctx.beginPath();ctx.moveTo(s,0);ctx.lineTo(-s,-s*.88);ctx.lineTo(-s*.56,0);ctx.lineTo(-s,s*.88);ctx.closePath();
  ctx.lineJoin='round';ctx.strokeStyle='#753916';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#ffee37';ctx.fill();ctx.restore()
 }
}
// An optional game at every second friend. A win uncovers a hidden paw on the local map.
let pairs=null;
function sideGame(){
 const faceCount=3+Math.floor(roaming.z/3);
 const picks=[0,3,4,5,2,1].slice(0,faceCount);
 const cards=picks.concat(picks);
 for(let i=cards.length-1;i>0;i--){
  let j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]
 }
 pairs={cards,shown:[],matched:new Set(),turns:0,locked:false};
 show('pairs','Snow pairs',`<p>Flip two cards at a time. Find all the pairs to reveal a secret on your map.</p>
 <div class="pairBoard" style="--columns:${faceCount===4?4:faceCount}">${cards.map((c,i)=>button('flip-'+i,'?','mitten',`aria-label="Card ${i+1}"`)).join('')}</div>
 <p id="pairCount">0 of ${faceCount} pairs</p>`,'backTrail')
}
function flipCard(i){
 const state=pairs;
 if(page!=='pairs'||!state||state.locked||state.matched.has(i)||state.shown.includes(i))return;
 const tiles=$('panel').querySelectorAll('.mitten');
 const labels=['star','map','cup','gift','heart','snowball'];
 tiles[i].innerHTML=art(state.cards[i]);tiles[i].classList.add('flipped');tiles[i].setAttribute('aria-label',labels[state.cards[i]]);
 state.shown.push(i);if(state.shown.length<2)return;
 const [a,b]=state.shown;state.turns++;state.locked=true;
 const match=state.cards[a]===state.cards[b];
 if(match){
  playSound('spark',.75);
  for(let v of state.shown){tiles[v].classList.add('matched');state.matched.add(v)}
  $('pairCount').textContent=state.matched.size/2+' of '+state.cards.length/2+' pairs'
 }
 setTimeout(()=>{
  if(page!=='pairs'||pairs!==state)return;
  if(!match)for(let v of state.shown){
   tiles[v].innerHTML='?';tiles[v].classList.remove('flipped');tiles[v].setAttribute('aria-label','Card '+(v+1))
  }
  state.shown=[];state.locked=false;
  if(state.matched.size===state.cards.length){
   progress().pairs=true;snapshotTrail();celebrate();playSound('win');
   show('pairWin','All matched!',`${art('front'+roaming.friend.hero,'speaker')}<h3>${state.turns} turns</h3><p>${progress().paw?'You found my secret print too!':'I marked the hidden paw print on your map!'}</p>${button('compass','Show map','primary')}${button('backTrail','Keep exploring')}`,'backTrail')
  }
 },match?270:850)
}
function pinArt(o){
 if(o===roaming.pet)return art('front6');
 if(o.hero!==undefined)return art('front'+o.hero);
 if(o.type==='paw')return pawSVG;
 if(o===roaming.door)return art(0);
 const icon=roaming.ch.icon;
 if(icon==='bell')return '<svg viewBox="0 0 36 36" aria-hidden="true"><path fill="#FFCC16" stroke="#B05611" stroke-width="2" d="M15 6a3 3 0 116 0Q28 9 28 19L32 26H4L8 19Q8 9 15 6"/><circle cx="18" cy="29" r="3" fill="#AC4112"/></svg>';
 if(['lamp','crystal','sweet'].includes(icon))return '<i class="trinket '+icon+'"></i>';
 return art({star:0,gift:3,heart:4}[icon])
}
