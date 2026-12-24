'use strict';
const $=id=>document.getElementById(id);
const icons={
 gear:'<path fill="currentColor" fill-rule="evenodd" d="M10 1h4l.7 2.7 1.9.8 2.5-1.3 2.8 2.9-1.3 2.4.8 1.9L24 11v3.4l-2.8.6-.9 1.9 1.4 2.2-2.9 2.7-2.5-1.2-1.8.7L14 24h-4l-.7-2.7-1.9-.8-2.5 1.3-2.8-2.9 1.3-2.4-.8-1.9L0 14v-4l2.7-.6.8-1.9-1.3-2.4 2.9-2.8 2.5 1.4 1.8-.6ZM12 7.5a4.8 4.8 0 1 0 .01 9.6A4.8 4.8 0 1 0 12 7.5"/>',
 speaker:'<path fill="currentColor" d="M2 8H6L12 3Q14 2 14 5V19Q14 22 12 21L6 16H2Q1 16 1 15V9Q1 8 2 8Z"/>',
 on:'<path d="M17 8Q20 12 17 16M20 5Q25 12 20 19"/>',
 off:'<path d="M17 9L23 15M23 9L17 15"/>',
 pause:'<rect x="5" y="3" width="5" height="18" rx="2" fill="currentColor" stroke="none"/><rect x="14" y="3" width="5" height="18" rx="2" fill="currentColor" stroke="none"/>',
 lock:'<path d="M6 11V8a6 6 0 0 1 12 0v3"/><rect x="3" y="10" width="18" height="12" rx="3" fill="currentColor" stroke="none"/>',
 snow:'<path d="M12 1V23M2 6L22 18M2 18L22 6M9 3L12 6L15 3M9 21L12 18L15 21M2 10L6 9L5 5M19 19L18 15L22 14M5 19L6 15L2 14M22 10L18 9L19 5"/>',
 shield:'<path d="M3 5L12 1.5 21 5V10Q21 18 12 22Q3 18 3 10Z" fill="#bdf8ff"/><path d="M12 4L18 6V10Q18 15 12 19" fill="#2f91ee" stroke="none"/>'
};
function pic(...names){return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${names.map(k=>icons[k]).join('')}</svg>`}
function art(n,cl=''){return `<img alt="" src="art/${typeof n==='number'?'icons'+n:n}.webp" class="${cl}">`}
function button(a,s,c='blue',extra=''){return `<button data-do="${a}" class="${c}" ${extra}>${s}</button>`}
const stars=n=>[1,2,3].map(i=>art(0,n<i?'empty':'')).join('');
let roaming=null,noStorage=false;
function loadProfile(){
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 try{return restoreProfile(JSON.parse(localStorage.getItem(storageKey)||'{}')||{},motion)}
 catch{noStorage=true;return restoreProfile({},motion)}
}
let profile=loadProfile();
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify(profile));noStorage=false}
 catch{toast('Progress stays only in this tab.');noStorage=true}
}
const nextLevel=()=>Math.min(stages.length-1,completed());
const completed=()=>profile.stars.filter(s=>s>0).length;
const total=()=>profile.stars.reduce((a,b)=>a+b,0);
let current=nextLevel(),selected=profile.hero,g=null,page='',duel=null,lastFocus=null;
let queued=null,queueAge=0;
let time=0,now=0,paused=false,hold=null,noticeTime=0,finishTime=0,toastTimer,confetti=[],fx=[],hudKey='';
let giftName=(new URLSearchParams(location.hash.slice(1)).get('gift')||'').replace(/[^\p{L} \-']/gu,'').trim().slice(0,18);
function toast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2350)}
function msg(t,d=1.2,w=false){$('notice').textContent=t;$('notice').classList.toggle('warn',w);noticeTime=d}
const visual={};
const loadArt=k=>new Promise(resolve=>{
 const im=visual[k]=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);im.src='art/'+k+'.webp'
});
const ready=Promise.all(['fort','bridge','props',...scenes,...roster.flatMap((_,i)=>['front'+i,'back'+i]),...Array.from({length:6},(_,i)=>'icons'+i)].map(loadArt));
let context,buf={},song=null,gain,unlocked=false;
const sounds=['theme','hit','throw','win','pop','spark'];
const data={};
for(const name of sounds)data[name]=fetch('audio/'+name+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null);
function enableAudio(){
 if(!window.AudioContext&&!window.webkitAudioContext)return;
 try{
 if(!context){
  context=new (window.AudioContext||window.webkitAudioContext)();
  gain=context.createGain();gain.connect(context.destination);
  for(let name of sounds)data[name].then(raw=>{if(raw)context.decodeAudioData(raw,b=>{buf[name]=b;music()},()=>{})});
 }
 if(context.state!=='running')context.resume().catch(()=>{});
 unlocked=true;music();
 }catch{}
}
function music(){
 if(!context)return;
 gain.gain.value=profile.muted||document.hidden?0:1;
 const play=unlocked&&buf.theme&&profile.music&&!profile.muted&&!document.hidden&&!paused;
 if(!play&&song){song.stop();song=null}
 if(play&&!song)song=playSound('theme',.38,1,true);
}
function playSound(name,vol=.8,rate=1,loop=false){
 if(!context||!buf[name]||profile.muted||document.hidden)return;
 let s=context.createBufferSource(),v=context.createGain();s.buffer=buf[name];s.playbackRate.value=rate;s.loop=loop;v.gain.value=vol;s.connect(v);v.connect(gain);s.start();return s;
}
function updateHome(){
 $('starCount').textContent=total();
 $('avatar').src='art/front'+profile.hero+'.webp';
 $('audio').innerHTML=pic('speaker',profile.muted?'off':'on');
 $('audio').setAttribute('aria-label',profile.muted?'Turn sound on':'Mute sound');
 $('settings').innerHTML=pic('gear');$('pause').innerHTML=pic('pause');
 document.documentElement.style.setProperty('--motion',profile.motion?1:0);
 document.documentElement.classList.toggle('reduced',!profile.motion);
}
function close(){
 page='';$('overlay').hidden=true;$('home').inert=false;$('hud').inert=false;$('trek').inert=false;
 if(lastFocus&&lastFocus.isConnected&&!lastFocus.closest('[hidden]'))lastFocus.focus({preventScroll:true});
 lastFocus=null
}
function show(key,title,body,x='close',wide=false){
 // Ignore a late asset load if a player moved to another menu.
 requestNo++;
 if(!page)lastFocus=document.activeElement;
 page=key;hold=null;$('overlay').hidden=false;$('home').inert=true;$('hud').inert=true;$('trek').inert=true;
 let p=$('panel');p.className=wide?'wide':'';
 p.innerHTML=`<div class="head"><h2 id="panelTitle">${title}</h2>${x?button(x,'','close round red','aria-label="Close"'):''}</div><div class="content">${body}</div>`;
 p.scrollTop=0;
 const focus=p.querySelector('.primary')||p.querySelector('button:enabled');focus?.focus({preventScroll:true})
}
function home(){
 requestNo++;leaveTrail();
 queued=null;close();g=null;duel=null;paused=false;hold=null;fx=[];finishTime=0;
 $('app').classList.remove('playing');$('home').hidden=false;$('hud').hidden=true;updateHome();music()
}
function difficultyBar(){
 return `<div class="modes" role="group" aria-label="Difficulty">${difficulties.map((t,i)=>button('mode-'+i,t,'mode',`aria-pressed="${!profile.cozy&&profile.difficulty===i}"`)).join('')}</div>
 <small class="sub difficulty">${profile.cozy?'Cozy is on. Pick a speed to turn it off.':['Original pace · Learn to aim and block','Quick throws · Watch for pairs','Fast volleys · Up to three throwers'][profile.difficulty]}</small>`
}
function heroes(){
 const info=roster[selected],free=completed()>=info[2];

 show('heroes','Pick a hero',`<div class="heroSpot">${art('front'+selected)}<div><h3>${selected===8?'Candy Cane Princess':info[0]}</h3><p>${info[1]}</p></div></div>
 ${free?button('choose','Choose '+info[0],'primary'):button('levels','Beat level '+info[2]+' to unlock')}
 <div class="cards">${[0,6,1,2,3,4,5,7,8,9].map(i=>{
  const [name,,level]=roster[i],locked=completed()<level;
  return button('pick-'+i,art('front'+i)+(locked?`<span class="lock">${pic('lock')} Lv ${level}</span>`:'')+`<b>${name}</b>`,'card '+(i===selected?'pick ':'')+(locked?'locked':''),`aria-pressed="${i===selected}"`)
 }).join('')}</div>`,'close',true);

}
function levels(){
 show('levels','Choose a level',difficultyBar()+lands.map((name,z)=>`<div class="chapter" style="background-image:linear-gradient(#001e5866,#001e5822),url(art/${scenes[z]}.webp)"><h3>${name}</h3><div class="levelRow">${[0,1,2,3].map(i=>{
 const n=z*4+i,l=n>completed(),s=profile.stars[n];return button('stage-'+n,`${l?pic('lock'):n+1}<span class="stars">${stars(s)}</span>${profile.ranks[n]>1?'<i>'+difficulties[profile.ranks[n]-1]+'</i>':''}`,'card '+(n===current?'pick':''),`${l?'disabled':''} aria-label="Level ${n+1}, ${s} stars"`)
 }).join('')}</div></div>`).join('')+'<div class="sub">Earn stars for winning, losing at most one heart and landing a combo of 5 (3 in level 1).</div>','close',true);
 if(current>=8)$('panel').scrollTop=$('panel').querySelectorAll('.chapter')[Math.floor(current/4)].offsetTop-84
}
function awards(){
 const badges=trophies(profile),count=badges.filter(b=>b[3]).length,all=count===badges.length;
 show('awards','Trophy shelf',`<h3>${all?'You did it! ':''}${count} of ${badges.length} awards</h3>
 <p>${completed()} levels · ${total()} stars · ${profile.journey.filter(q=>q.won).length} gates<br>${profile.tags} hits · ${profile.blocks} blocks · ${profile.gifts} gifts<br>Best combo ×${profile.combo} · Duel best ${profile.duel}</p>
 ${all?button('reset','Start a new game'):''}<div class="options">${badges.map(([icon,t,d,ok])=>`<div class="row badge ${ok?'earned':''}">${art(icon)}<div><b>${t}</b><small>${d}</small></div>${ok?'<span>✓</span>':pic('lock')}</div>`).join('')}</div>`)
}
function resetGame(confirm=false){
 show(confirm?'erase':'reset',confirm?'Last check':'Start over?',`${art('front6','medal')}<h3>${total()} stars · ${completed()} levels · ${trophies(profile).filter(b=>b[3]).length} awards</h3>
 <p>${confirm?'You can’t undo this. Your sound and motion settings will stay.':'This clears stars, scores, unlocked heroes, awards and the whole adventure in this browser. Santa and Piper will still be ready to play.'}</p>
 ${button('home','Keep playing','primary')}${button(confirm?'erase':'confirm',confirm?'Erase progress now':'Continue to reset','blue red')}`,'settings')
}
function settings(){
 const opts=[['muted','Sound','Game sounds and music'],['music','Music','Holiday soundtrack'],['cozy','Cozy mode','No timer or lost hearts in solo play'],['motion','Extra motion','Snowfall and celebrations']];
 show('settings','Settings',`${difficultyBar()}<div class="options">${opts.map(([k,t,d])=>{
 let on=k==='muted'?!profile.muted:profile[k];
 return button('set-'+k,`<div><b>${t}</b><small>${d}</small></div><span class="switch">${on?'On':'Off'}</span>`,'row',`aria-pressed="${on}"`)
 }).join('')}</div><div class="line">${button('help','How to play')}${button('share','Share game')}</div>${giftName?button('letter','Read my card'):''}<small class="sub">${noStorage?'This browser can’t save your progress.':'Stars and heroes are saved on this device.'}</small>${button('reset','Reset game','quiet')}`)
}

function help(){
 show('help','How to play',`<div class="options">${[[5,'Tap a friend','Hold and slide to keep throwing. Hit the goal before time runs out.'],[4,'Watch for “!”','Hit them early or use Shield. On Hard, a last-second hit won’t stop a throw.'],[0,'Make a blizzard','Every hit fills the purple button. When it glows, tap to hit everyone!'],[3,'Aim for gifts','Find a heart, a time freeze or a full blizzard.'],[2,'Catch the crown','In every fourth level, only hits on the crowned friend count toward the goal.']].map(([i,t,s])=>`<div class="row">${art(i)}<div><b>${t}</b><small>${s}</small></div></div>`).join('')}</div><p class="sub">Keyboard · 1–5 to aim, Space for shield, B for blizzard, P to pause.</p>${button(g?'pausePanel':'close','Got it','primary')}`,g?'pausePanel':'settings')
}
function share(){
 const link='https://hypemikedevs.github.io/santas-snowball-brawl/';
 show('share','Play with friends',`${art(3,'medal')}<p>Send a friend the game link. Your stars and heroes stay on your device.</p><input id="link" aria-label="Game link" readonly>${button('copy','Copy link','primary')}<h3>On an iPhone</h3><p>Open in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App and tap Add.</p>`,'settings');$('link').value=link;
}
function letter(open=false){
 if(!open){show('gift','For '+giftName,`<div id="letter">${art(3,'medal')}<h3>A Christmas surprise</h3><p>Special delivery from the North Pole!</p></div>${button('letter','Unwrap it!','primary')}`,'');return}
 show('letter','Merry Christmas!',`<div id="letter">${art('front1','medal')}<h3>Dear ${giftName},</h3><p>Chloe told Santa you’d be a snowball champ. So I made you a whole snowy world to play in!</p><p>You get the first throw. I get the next one. Winner gets the biggest hug.</p><h3>I love you, Dad</h3></div>${button('close','Let’s play!','primary')}`);
 celebrate();playSound('win')
}
function duelIntro(){
 show('duel','Snowball duel',`<div class="line">${art('front0','medal')}<div class="big">VS</div>${art('front1','medal')}</div><h3>Two players · One phone</h3>${profile.cozy?'<small class="sub">Duel uses Easy while Cozy mode is on.</small>':difficultyBar()}<p>Take turns as Santa. Hit as many friends as you can in 30 seconds each. Combos and blocks earn extra points.</p><p>Getting hit briefly freezes you. Highest score wins!</p>${button('duel1','Player 1 ready','primary')}`);
}
let viewed=0;
function stageInfo(n){
 viewed=n;
 const [hits,sec,,,kind,name]=stages[n],z=Math.floor(n/4);
 const feature={boss:'Only the crown counts. It moves every two hits!',rush:'Watch for fast friends who duck and slide.',glow:'Golden friends count twice!',gifts:'Hit presents for special powers.',storm:'Look out for double throws.'}[kind];
 show('stage','Level '+(1+n),`<div class="panorama" style="background-image:url(art/${scenes[z]}.webp)">${art('front'+profile.hero)}<b>${lands[z]}</b></div>
 <h3>${name}</h3>${difficultyBar()}
 <p>${kind==='boss'?'Hit the crowned friend':'Score'} ${hits}${kind==='boss'?' times':' hits'}${!profile.cozy&&sec?' in '+sec+' seconds':''}.${feature?' '+feature:''}</p>
 ${button('go-'+n,'Play as '+roster[profile.hero][0],'primary')}
 <div class="line record"><span class="stars">${stars(profile.stars[n])}</span>Best · ${profile.scores[n]}</div>`,'levels')
}

function pause(){
 if(!g||g.done)return;
 paused=true;hold=null;queued=null;music();
 show('paused','Time out',`<h3>${g.duel?'Duel · Player '+duel.turn:(g.quest?'Star Trail':'Level '+(g.level+1))+' · '+(g.cozy?'Cozy':difficulties[g.difficulty])}</h3>${button('resume','Resume','primary')}<div class="line">${button('muteHere',profile.muted?'Sound off':'Sound on')}${button('help','How to play')}</div><div class="line">${button('home','Home')}${g.duel?'':button('retry','Restart')}</div>`,'resume')
}
function finish(){
 const b=g;
 if(b.duel){
  if(duel.turn===1){
   duel.score=b.points;
   show('switch','Pass the phone!',`${art(5,'medal')}<h3>Player 1 scored ${b.points}</h3><p>It’s Player 2’s turn. Beat that score in 30 seconds!</p>${button('duel2','Player 2 ready','primary')}${button('home','End duel')}`,'');
  }else{
   let title=b.points===duel.score?'It’s a tie!':b.points>duel.score?'Player 2 wins!':'Player 1 wins!';
   profile.duel=Math.max(profile.duel,b.points,duel.score);profile.rounds++;save();celebrate();
   show('duelEnd',title,`${art(2,'medal')}<h3>Player 1 · ${duel.score}</h3><h3>Player 2 · ${b.points}</h3>${button('duel1','Rematch','primary')}${button('home','Home')}`,'home')
  }
  return;
 }
 let n=b.level,old=completed();
 const before=trophies(profile);recordBrawl(profile,b);save();
 const prize=trophies(profile).filter((v,i)=>v[3]&&!before[i][3]);
 if(prize.length)toast('Trophy! '+prize.map(v=>v[1]).join(' · '));
 if(b.quest){finishQuest(b);return}
 const won=b.won,last=n===stages.length-1,hero=old<completed()?roster.findIndex(r=>r[2]===completed()):-1;
 if(won){celebrate();current=nextLevel()}
 const unlocked=hero<0?'':button('new-'+hero,art('front'+hero)+`<div><b>${roster[hero][0]} unlocked!</b><small>${roster[hero][1]}</small></div><b>Pick</b>`,'row');
 const tip=won?b.stars===3?'All three stars!':b.life<b.maxLife-1?'Lose one heart or less for another star.':'Get a '+(n===0?3:5)+'-hit combo for another star.':b.boss?'Aim for the crown. Other friends fill your blizzard.':'Hold and slide to throw faster. Shield blocks red snowballs.';
 show('result',won?last?'Snow champion!':'Level complete!':b.life<=0?'Snowed in!':'Time’s up!',`${won?'<div class="stars large">'+stars(b.stars)+'</div>':''}<h3>${b.points} points · ${b.hit}/${b.need} hits</h3><p>Best combo ×${b.best} · ${b.blocks} ${b.blocks===1?'block':'blocks'}</p><p>${tip}</p>${unlocked}${button(won?(last?'awards':'go-'+(n+1)):'retry',won?last?'Trophy shelf':'Next level':'Try again','primary')}<div class="line">${button('home','Home')}${won?button('retry','Replay'):button('cozy','Cozy mode')}</div>`,'home')
}

async function start(n=0,d=false,challenge=null){
 const run=++requestNo;
 if(!loaded){toast('Packing snowballs…');let ok=await ready;if(run!==requestNo)return;
 if(!ok.every(Boolean)){toast('Art couldn’t load. Reopen the game online.');return}loaded=true;$('toast').hidden=true}
 close();$('home').hidden=true;$('hud').hidden=false;$('app').classList.add('playing');hold=null;queued=null;fx=[];confetti=[];paused=false;finishTime=0;hudKey='';
 if(!d){duel=null;if(!challenge)current=n}
 $('trek').hidden=true;$('app').classList.remove('walking');$('arena').setAttribute('aria-label','Snowball arena. Tap a friend to throw.');
 g=new Brawl({level:n,hero:challenge?6:profile.hero,challenge,difficulty:profile.difficulty,cozy:profile.cozy,duel:d,seed:d?duel.seed:Math.floor(Math.random()*2147483647),emit:event});
 $('combo').textContent='';$('notice').textContent='';$('hint').textContent='Tap a friend to throw!';
 msg(d?'Player '+duel.turn+' · 30 seconds':g.boss?'Hit the crown '+g.need+' times!':g.mode==='glow'?'Golden hits count twice!':challenge?challenge[5]:n===0?'Land 8 hits to unlock Chloe!':'Level '+(n+1)+' · '+stages[n][5],1.65);
 music();updateHud();draw()
}
let requestNo=0,loaded=false;
ready.then(ok=>loaded=ok.every(Boolean));
function toggleSound(){
 profile.muted=!profile.muted;save();updateHome();music();if(!profile.muted)playSound('pop')
}
function act(action){
 const [k,name]=action.split('-'),n=Number(name);
 switch(k){
 case 'play':stageInfo(current);break;
 case 'mode':{
  profile.cozy=false;profile.difficulty=n;save();
  const top=$('panel').scrollTop;
  if(page==='stage')stageInfo(viewed);else if(page==='levels')levels();else if(page==='settings')settings();else if(page==='duel')duelIntro();else if(page==='story')story();else if(page==='trailPause')trailPause();else if(page==='showdown')showdown();
  $('panel').scrollTop=top;break}
 case 'reset':resetGame();break;
 case 'confirm':if(page==='reset')resetGame(true);break;
 case 'erase':
  if(page!=='erase')break;
  profile=freshStart(profile);current=0;selected=0;save();home();toast(noStorage?'Reset in this tab only':'A fresh start with Santa and Piper!');break;
 case 'levels':levels();break;
 case 'heroes':selected=profile.hero;heroes();break;
 case 'pick':selected=n;heroes();break;
 case 'choose':profile.hero=selected;save();home();break;
 case 'new':profile.hero=n;selected=n;save();home();toast(roster[n][0]+' is ready!');break;
 case 'stage':stageInfo(n);break;
 case 'go':start(n);break;
 case 'awards':awards();break;
 case 'duel':duelIntro();break;
 case 'duel1':duel={turn:1,seed:Math.floor(Math.random()*2147483647)};start(0,true);break;
 case 'duel2':duel.turn=2;start(0,true);break;
 case 'letter':letter(true);break;
 case 'home':requestNo++;home();break;
 case 'close':requestNo++;if(g&&g.done)home();else close();break;
 case 'audio':toggleSound();break;
 case 'muteHere':toggleSound();pause();break;
 case 'settings':settings();break;
 case 'help':help();break;
 case 'share':share();break;
 case 'copy':
  navigator.clipboard?.writeText($('link').value).then(()=>toast('Link copied!'),()=>{$('link').select();toast('Select Copy to share')})??$('link').select();break;
 case 'set':{
  const top=$('panel').scrollTop;
  profile[name]=!profile[name];if(name==='cozy'&&profile.cozy)profile.difficulty=0;if(name==='music'&&profile.music)profile.muted=false;
  save();updateHome();music();settings();$('panel').scrollTop=top;break}
 case 'shield':g?.block();break;
 case 'power':g?.blizzard();break;
 case 'pause':case 'pausePanel':pause();break;
 case 'resume':close();paused=false;music();break;
 case 'retry':g.quest?questBattle():start(g.level);break;
 case 'cozy':profile.cozy=true;profile.difficulty=0;save();g.quest?questBattle():start(g.level);break;
 default:trailAction(k,n)
 }
}
document.addEventListener('pointerdown',enableAudio,{passive:true,capture:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');
 if(!b||b.disabled)return;
 enableAudio();if(!['power','shield','audio'].includes(b.dataset.do))playSound('pop',.62);
 act(b.dataset.do)
});
$('overlay').addEventListener('click',e=>{
 if(e.target===$('overlay')){const b=$('panel').querySelector('.close');if(b)b.click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g&&!g.done&&!paused)pause();music()});
window.addEventListener('pagehide',()=>{if(g&&!g.done&&!paused)pause()});
window.addEventListener('blur',()=>{hold=null;if(g&&!g.done&&!paused)pause()});
function onKey(e){
 if(e.repeat)return;
 enableAudio();
 const k=e.key.toLowerCase();
 if(page){
  if(k==='escape')$('panel').querySelector('.close')?.click();
  if(k==='tab'){
   const items=[...$('panel').querySelectorAll('button:enabled,input')],i=items.indexOf(document.activeElement);
   if(i<0||(!e.shiftKey&&i===items.length-1)||(e.shiftKey&&i===0)){e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus()}
  }
  return
 }
 if(roaming&&!g){walkKey(k,e);return}
 if(!g){if((k===' '||k==='enter')&&!e.target.closest('button')){e.preventDefault();stageInfo(current)}return}
 if(g.done)return;
 if(k==='escape'||k==='p')pause();
 if(k===' '){e.preventDefault();g.block()}
 if(k==='b')g.blizzard();
 const f=g.foes[Number(k)-1];if(f&&f.up>0&&!f.down)g.fire(f,f.x,f.y-.07)
}
window.addEventListener('keydown',onKey);
function updateHud(){
 const b=g;
 const key=[b.life,b.points,b.energy,b.hit,b.streak,b.guard>0,b.recharge>0,b.stun>0,Math.ceil(b.remaining),b.running,b.done,b.ice>0].join('|');
 if(key!==hudKey){
  hudKey=key;
  $('goalname').textContent=b.duel?'PLAYER '+duel.turn:b.boss?'CROWN HITS':b.quest?'STAR TRAIL':'LEVEL '+(b.level+1);
  $('progress').textContent=b.duel?b.points+' pts':b.hit+' / '+b.need;
  $('bar').style.width=(b.duel?b.remaining/b.duration:b.hit/b.need)*100+'%';
  $('timer').textContent=b.duration?Math.ceil(b.remaining)+'s':'';
  $('timer').classList.toggle('urgent',b.remaining<8);
  $('hearts').innerHTML=b.duel?'DUEL':b.cozy?'Cozy':Array.from({length:b.maxLife},(_,i)=>art(4,i>=b.life?'lost':'')).join('');
  $('hearts').setAttribute('aria-label',b.duel?'Duel':b.cozy?'Cozy mode':b.life+' hearts');
  $('power').disabled=b.energy<b.maxCharge||b.stun>0||b.done;
  $('power').classList.toggle('ready',b.energy===b.maxCharge);
  $('power').style.setProperty('--pct',100*b.energy/b.maxCharge+'%');
  $('shield').disabled=b.recharge>0||b.stun>0||b.done;
  $('combo').textContent=b.streak>=2?'×'+b.streak+' combo':'';
  $('pause').disabled=b.done;
 }
 $('shield').style.setProperty('--pct',100*(1-b.recharge/(b.hero===2?4.05:3.15))+'%');
 let hint=!b.running&&!b.done?'Tap a friend to throw!':b.clock<4.5&&b.level===0&&!b.duel?'Hold & slide to throw fast!':'';
 if(b.ice>0)hint='Slow snow · '+Math.ceil(b.ice)+'s';
 if(b.guard>0)hint='Shield up!';
 if(b.bad.length&&!b.guard&&!b.recharge)hint='Tap Shield!';
 if(b.energy===b.maxCharge&&b.clock>5.5&&!hint)hint='Blizzard ready!';
 if(b.stun>0)hint='Brrr!';
 if(b.done)hint='';
 if($('hint').textContent!==hint)$('hint').textContent=hint;
}
function event(type,data){
 const b=g;
 switch(type){
 case 'rescue':playSound('spark',1);msg('Paw save!');puff(b.player,.82,true);break;
 case 'double':label(data.x,data.y-.19,'DOUBLE!','#fff571');break;
 case 'throw':playSound('throw',.6,.94+Math.random()*.15);break;
 case 'windup':playSound('pop',.82,.74);break;
 case 'incoming':playSound('throw',.75,.7);break;
 case 'tag':
  playSound('hit',1,1+Math.min(.42,b.streak*.04));if(b.streak%5===0)playSound('spark',.65,1.2);
  label(data.f.x,data.f.y-.126,'+'+data.score,'#fff36a');break;
 case 'ouch':playSound('hit',1,.67);msg(b.cozy||b.duel?'Snowed in!':'Oof!  −1 heart',.82,true);break;
 case 'shield':playSound('spark',.8,.81);break;
 case 'blizzard':playSound('spark',1,1.23);msg('Blizzard!',1.1);break;
 case 'block':label(b.player,.73,'Block!  +75','#95ffff');playSound('pop',1,.87);break;
 case 'gift':playSound('spark',1);msg(['Extra heart!','Slow snow!','Blizzard charged!'][data]);break;
 case 'splash':puff(data.x,data.y,!!data.magic);break;
 case 'end':
  hold=null;finishTime=.6;msg(data.won?b.duel?'Time!':'Nice throwing!':'Good try!',.65);
  playSound(data.won?'win':'hit',.83,data.won?1:.72);break;
 }
}
const ctx=$('arena').getContext('2d',{alpha:false});
const snow=$('flakes').getContext('2d'),party=$('party').getContext('2d');
let W,H,F,P,D,portrait,backdrop;
const screen=x=>(x-.5)*F+W/2;
const coord=x=>(x-W/2)/F+.5;
function resize(){
 W=$('app').clientWidth;H=$('app').clientHeight;D=Math.min(3,window.devicePixelRatio||1,Math.sqrt(4900000/(W*H)));
 portrait=W/H<.94;F=Math.min(W,H*1.79);P=Math.min(F*.44,H*.325);
 [ctx,snow,party].forEach(c=>{let s=c===ctx?D:Math.min(D,1.5);c.canvas.width=W*s;c.canvas.height=H*s;c.setTransform(s,0,0,s,0,0)});
 backdrop=null;if(g)draw();else if(roaming)drawWorld()
}
function backdropOf(zone){
 if(backdrop&&backdrop.zone===zone)return backdrop;
 const c=document.createElement('canvas');c.width=ctx.canvas.width;c.height=ctx.canvas.height;
 const p=c.getContext('2d');p.scale(D,D);
 let im=visual[scenes[zone]],height=H*([.71,.91,1,.78,.82,.72,.73,.72,.7][zone]||.75),width=Math.max(W,height*1.73),x=(W-width)/2;
 // Preserve a continuous snow texture by projecting the lower field into the foreground.
 const split=Math.floor(im.height*.75),h=Math.floor(height*split/im.height);
 p.drawImage(im,0,0,im.width,split,x,0,width,h);
 p.drawImage(im,0,split-1,im.width,im.height-split+1,x,h-1,width,H-h+2);
 let tint=p.createLinearGradient(0,H*.4,0,H);
 tint.addColorStop(0,'rgba(218,247,255,0)');tint.addColorStop(.63,'rgba(203,242,255,.48)');tint.addColorStop(1,'rgba(87,158,255,.5)');p.fillStyle=tint;p.fillRect(0,0,W,H);
 c.zone=zone;return backdrop=c;
}
function sprite(key,x,y,w,h=w,rot=0){
 const im=visual[key];if(!im?.naturalWidth)return;
 if(!rot){ctx.drawImage(im,x-w/2,y-h/2,w,h);return}
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore()
}
function shade(x,y,w,ratio=.14){
 ctx.save();ctx.translate(x,y);ctx.scale(w,w*ratio);const gr=ctx.createRadialGradient(0,0,0,0,0,.5);
 gr.addColorStop(0,'#0a3576a6');gr.addColorStop(1,'#2859ac00');ctx.fillStyle=gr;ctx.fillRect(-.5,-.5,1,1);ctx.restore()
}
function textAt(s,x,y,size,color='white'){
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+size+'px Snow, sans-serif';ctx.lineJoin='round';ctx.lineWidth=size*.22;ctx.strokeStyle='#0a235b';ctx.strokeText(s,x,y+size*.04);
 ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.lineWidth=size*.035;ctx.strokeStyle=color;ctx.strokeText(s,x,y);ctx.restore()
}
function circle(x,y,r,fill,stroke,w=2){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function crown(x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.fillStyle='#ffcc15';ctx.strokeStyle='#913900';ctx.lineJoin='round';ctx.lineWidth=.075;
 ctx.beginPath();ctx.moveTo(-.42,.25);ctx.lineTo(-.55,-.28);ctx.lineTo(-.2,-.04);ctx.lineTo(0,-.43);ctx.lineTo(.21,-.04);ctx.lineTo(.55,-.28);ctx.lineTo(.42,.25);ctx.closePath();ctx.fill();ctx.stroke();
 circle(0,.04,.10,'#ff3156','#fff69d',.043);ctx.restore()
}
function geometry(f){
 const s=Math.min(H*(f.y>.5?.25:.214),F*(g.slots.length===5?.274:.323))*(f.boss?1.19:1);
 let x=screen(f.x),base=f.y*H+Math.min(s*.055,H*.009);
 return {s,x,base,y:base-s*.43+(1-f.up)*s*.86}
}
function friend(f){
 const {s,x,y,base}=geometry(f),w=s*1.22,wallY=base+s*.035;
 const j=Math.sin(g.world*4+f.phase),throwing=Math.sin(f.fire/.38*Math.PI);
 shade(x,wallY+s*.14,w*1.12);
 ctx.save();ctx.beginPath();ctx.rect(x-s,0,s*2,base);ctx.clip();
 const yy=y+Math.min(0,Math.sin(f.age*5))*.038*s+throwing*s*.07;
 if((f.boss||f.lit)&&f.up>.5){
  const a=ctx.createRadialGradient(x,yy,0,x,yy,s*.62);a.addColorStop(0,'#fff290bd');a.addColorStop(1,'#ffdd1200');circle(x,yy,s*.62,a);
 }
 sprite('front'+f.kind,x,yy,s,s*(1+.016*j),j*.043+throwing*.23-f.flash*1.4);
 ctx.restore();
 sprite('fort',x,wallY,w,w*.36);
 if(f.up>.65&&!f.down){
  if(f.lit)sprite('icons0',x,yy-s*.43,s*.39);
  if(f.boss)crown(x+s*.06,yy-s*.43,s*.34);
  if(f.warn){
   let r=Math.max(15,s*.126)*(1+Math.sin(time*13)*.06);
   circle(x+s*.339,yy-s*.35,r,'#ed2444','white',3);textAt('!',x+s*.339,yy-s*.35,r*1.46,'#fff684')
  }
 }
}
function aimAt(px,py,isHold=false){
 const b=g;if(!b||b.done||paused)return;
 let best=null,min=1;
 if(b.gift&&Math.hypot(px-screen(b.gift.x),py-b.gift.y*H)<Math.max(35,Math.min(H*.091,W*.109))){best=b.gift}
 if(!best)for(let f of b.foes){
  if(f.up<.31||f.down)continue;
  let {x,y,s}=geometry(f),d=Math.hypot((x-px)/Math.max(35,s*.63),(y+s*.06-py)/Math.max(43,s*.74));
  if(d<min){min=d;best=f}
 }
 if(!best&&isHold)return;
 if(!best&&py>H*.735&&!b.duel){if(py>H*.79)b.block();return}
 b.fire(best,best?.x??coord(px),best?best.y-(best===b.gift?0:.065):py/H)
}
$('arena').addEventListener('pointerdown',e=>{
 if(!g||paused||g.done||e.button>0)return;
 e.preventDefault();$('arena').setPointerCapture(e.pointerId);hold={id:e.pointerId,x:e.clientX,y:e.clientY};
 if(g.cool>0){queued={...hold};queueAge=.33}else aimAt(hold.x,hold.y)
});
$('arena').addEventListener('pointermove',e=>{if(hold?.id===e.pointerId){hold.x=e.clientX;hold.y=e.clientY}});
for(const t of ['pointerup','pointercancel','lostpointercapture'])$('arena').addEventListener(t,e=>{if(hold?.id===e.pointerId)hold=null});
function player(){
 const b=g,p=screen(b.player),j=Math.sin(b.clock*4),k=Math.sin(Math.PI*b.recoil/.24),dy=H-.422*P+P*(.077*k+.01*j+.15*b.ouch);
 shade(p,H-P*.045,P);
 if(b.guard>0){
  circle(p,H-.37*P,P*.585,'#6ae7ff92','#efffff',6);circle(p,H-.37*P,P*.54,null,'#29cfff',4)
 }
 sprite('back'+b.hero,p,dy,P,P,Math.sin(b.clock*3)*.033+k*-.26+b.ouch*.38);
 if(b.rescue)sprite('icons0',p+P*.26,dy-P*.32,P*.19);
 if(b.stun>0)for(let i=0;i<3;i++)sprite('icons0',p+Math.sin(time*9+i*2.1)*P*.4,dy-P*.42+Math.cos(time*9+i*2.1)*P*.08,P*.22)
}
function projectile(q,inbound){
 const pt=a=>{
  const t=inbound?a*a*.48+a*.52:a;
  return [screen(q.x0+(q.x-q.x0)*t),H*(q.y0+(q.y-q.y0)*t-(inbound?.113:.092)*4*t*(1-t))];
 };
 const a=q.t,[x,y]=pt(a),size=Math.min(H*.1,F*.144)*(inbound?.43+a*.88:1.02-.5*a);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<8;i++){
  const [x1,y1]=pt(Math.max(0,a-i*.034)),[x2,y2]=pt(Math.max(0,a-(i+1)*.034));
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=inbound?'#ff2857':q.magic?'#ad51ff':'#f3fcff';ctx.globalAlpha=(8-i)*.09;ctx.lineWidth=size*(.74-i*.078);ctx.stroke()
 }
 ctx.globalAlpha=1;
 if(inbound||q.magic)circle(x,y,size*.53,'white',inbound?'#fb2441':'#9733ff',size*.092);
 sprite('icons5',x,y,size,size,a*5);
 ctx.restore()
}
function puff(x,y,magic){
 for(let i=0;i<(profile.motion?22:7);i++){
  let a=Math.random()*Math.PI*2,speed=(.25+Math.random()*.76)*Math.min(F*.43,H*.44);
  fx.push({x,y,u:Math.cos(a)*speed,v:Math.sin(a)*speed-42,r:Math.random()*9+3,t:0,life:.28+.26*Math.random(),color:magic&&i%3===1?'#f9b9ff':i%3?'#fff':'#9aecff'})
 }
}
function label(x,y,s,color){fx.push({x,y,s,color,t:0,life:.79,u:0,v:-52})}
function effects(){
 for(const f of fx){
  const a=f.t/f.life,px=screen(f.x)+f.t*f.u,py=f.y*H+f.t*f.v;
  ctx.globalAlpha=Math.min(1,2.3*(1-a));
  if(f.s)textAt(f.s,px,py,Math.max(21,Math.min(F*.065,H*.046))*(1+.14*Math.sin(a*Math.PI)),f.color);
  else circle(px,py+f.t*f.t*390,f.r*(1-a),f.color)
 }
 ctx.globalAlpha=1
}
function draw(){
 const b=g;if(!b)return;
 ctx.drawImage(backdropOf(b.zone),0,0,W,H);
 b.foes.forEach(friend);
 if(b.gift){let s=Math.min(H*.158,F*.18),x=screen(b.gift.x),y=b.gift.y*H;shade(x,y+s*.45,s);sprite('icons3',x,y+Math.cos(time*4)*5,s,s,Math.sin(time*4)*.12)}
 player();
 for(const q of b.shots)projectile(q,false);
 for(const q of b.bad)projectile(q,true);
 effects();
 if(b.ouch>0){ctx.fillStyle='rgba(235,43,85,'+b.ouch*.38+')';ctx.fillRect(0,0,W,H)}
}

const flakes=Array.from({length:128},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function snowFall(){
 snow.clearRect(0,0,W,H);
 if(!profile.motion||page||document.hidden)return;
 const count=Math.min(g?62:128,Math.round(W*H/4700)+20);
 snow.fillStyle='white';
 for(let i=0;i<count;i++){
  let [x,y,z,t]=flakes[i];
  let a=((x*W+Math.sin(time*.65+t*6)*16+time*13+25)%(W+40))-20,b=(y*H+(15+32*t)*time)%(H+16)-8;
  snow.globalAlpha=.28+.64*z;snow.beginPath();snow.arc(a,b,(.6+z*z*2.9)*(g?.69:1),0,Math.PI*2);snow.fill()
 }
}
function celebrate(){
 if(!profile.motion)return;
 for(let i=0;i<105;i++)confetti.push({x:W*Math.random(),y:-Math.random()*H*.9,u:Math.random()*122-61,v:H*(.39+Math.random()*.32),z:i%4+3,color:['#ffda31','#f44257','#86efff','#63e356','#ff87dc','#fff'][i%6]})
}
function loop(stamp){
 const dt=now?Math.min((stamp-now)/1000,.33):0;now=stamp;time+=dt;
 if(!document.hidden){
  snowFall();
  if(roaming&&!g&&!page)walkFrame(dt);
  if(g&&!paused&&!page){
   let remain=dt;
   while(remain>0){
    const slice=Math.min(1/60,remain);remain-=slice;
    if(queued&&(queueAge-=slice)<=0)queued=null;
    if(queued&&g.cool<=0){aimAt(queued.x,queued.y);queued=null}
    else if(hold&&g.cool<=0)aimAt(hold.x,hold.y,true);
    g.step(slice)
   }
   fx=fx.filter(f=>(f.t+=dt)<f.life);
   if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)$('notice').textContent=''}
   updateHud();draw();
   if(finishTime>0){finishTime-=dt;if(finishTime<=0)finish()}
  }
  if(confetti.length||partyDirty){
   party.clearRect(0,0,W,H);partyDirty=!!confetti.length;
   confetti=confetti.filter(f=>{
    f.x+=f.u*dt;f.y+=f.v*dt;f.v+=75*dt;
    party.save();party.translate(f.x,f.y);party.rotate(f.z+time*6);party.fillStyle=f.color;party.fillRect(-f.z,-f.z,2*f.z,2*f.z*Math.sin(time*7+f.x*.01));party.restore();return f.y<H+16
   })
  }
 }
 requestAnimationFrame(loop)
}
let partyDirty=false;
$('shield').insertAdjacentHTML('afterbegin',pic('shield'));
$('power').insertAdjacentHTML('afterbegin',pic('snow'));
window.addEventListener('resize',resize);resize();updateHome();if(giftName)letter();requestAnimationFrame(loop);
// An installed copy can resume from the background without navigating.
if('serviceWorker' in navigator&&location.protocol==='https:'){
 window.addEventListener('load',async()=>{
  try{
   const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
   let checked=Date.now();
   document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&Date.now()-checked>15*60*1000){
     checked=Date.now();reg.update().catch(()=>{})
    }
   });
  }catch{} // Online play still works when offline storage is unavailable.
 })
}
$('heroesArt').addEventListener('pointerdown',e=>{
 if(page||g)return;
 const el=$('heroesArt');el.classList.add('pop');setTimeout(()=>el.classList.remove('pop'),370);
 playSound('hit',.88,1.25);
 if(!profile.motion)return;
 for(let i=0;i<29;i++){
  const a=Math.random()*Math.PI*2;
  confetti.push({x:e.clientX,y:e.clientY,u:Math.cos(a)*220,v:Math.sin(a)*130+35,z:3+Math.random()*4,color:i%4?'#fff':'#b4f6ff'})
 }
});
