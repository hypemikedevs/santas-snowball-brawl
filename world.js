'use strict';
// Quest coordinates are on a walkable grid. The world is much larger than the camera.
const chapters=[
 {name:'The runaway star',guide:1,friend:0,thing:'bells',icon:'bell',verb:'Find',seed:23,props:[0,1,2,3,8],
  intro:'I saw the North Star tumble into the snow! Nine sparks flew out. Can your little nose find my three sleigh bells?',
  clue:'That tag on your scarf glows when you’re near a spark. I saw a golden paw print too!',
  battle:'Ring all three bells at once! A snowball match will shake the first spark loose.',
  end:'There it is! The first spark curled right up in your tag. Follow that peppermint smell!',
  goal:[9,40,3,3.9,'gifts','Jingle bell toss']},
 {name:'The cookie post',guide:3,friend:4,thing:'parcels',icon:'gift',verb:'Rescue',seed:54,props:[6,0,1,6,2],
  intro:'My mail sled tipped over! Three parcels are in the snow. One is humming like a star.',
  clue:'I almost ate the mailbox. In my defense, it was gingerbread.',
  battle:'That spark is stuck in a bow. Slip, slide and hit the targets to untie it!',
  end:'The last parcel has mittens for a snowman. And something shiny for you!',
  goal:[14,39,4,3.4,'slide','Parcel scramble']},
 {name:'Hearts of ice',guide:2,friend:5,thing:'crystals',icon:'crystal',verb:'Wake',seed:71,props:[5,7,5,0,3],
  intro:'A spark skated under the palace! Wake the three singing crystals. Their song can bring it back.',
  clue:'A paw print in solid ice? That’s one hot dog.',
  battle:'Hear them singing? Hit the golden friends to make the crystals sing twice as loud!',
  end:'The ice melted just enough. I can see the next spark riding a little red gondola!',
  goal:[18,42,4,3.2,'glow','Crystal chorus']},
 {name:'Up, up, and away',guide:5,friend:1,thing:'lamps',icon:'lamp',verb:'Light',seed:26,props:[1,7,0,8,3],
  intro:'The cable cars stopped! Light the three trail lamps so I can see the way to the top.',
  clue:'Those giant footprints belong to my friend Yeti. His sneezes start snowstorms!',
  battle:'Race me to the next spark! I’ve got four hooves. You’ve got four paws. Seems fair.',
  end:'The gondolas are running! Look down there. The whole waterfall is glowing.',
  goal:[22,41,5,3,'rush','Gondola dash']},
 {name:'A very big sneeze',guide:7,friend:2,thing:'hearts',icon:'heart',verb:'Gather',seed:18,props:[5,0,7,5,3],
  intro:'Aaa… CHOO! I sneezed the spark right into the falls. Three warm hearts will stop my shivers.',
  clue:'Yeti has the best hugs in the world. He also gives the wettest ones.',
  battle:'One last sneeze! Can you catch my crown before I blow it into the sky?',
  end:'No more sniffles! The fifth spark smells like mint. Know any candy royalty?',
  goal:[10,44,5,2.95,'boss','Yeti’s big sneeze',7]},
 {name:'A peppermint wish',guide:8,friend:3,thing:'sweets',icon:'sweet',verb:'Find',seed:107,props:[6,6,1,2,3],
  intro:'I used a spark as a birthday candle. Oops! Find three peppermints to make a wish.',
  clue:'My wish? A cookie that gets bigger with every bite.',
  battle:'Make your wish, Piper! Send the snowballs flying to blow out the candle.',
  end:'You wished for a spark instead of a biscuit? Now that’s a hero.',
  goal:[26,45,5,2.85,'gifts','Birthday blizzard']},
 {name:'March of the toys',guide:9,friend:8,thing:'bells',icon:'bell',verb:'Collect',seed:119,props:[1,8,0,2,3],
  intro:'Left, right… squeak? The toy train lost three bells. Let’s get the parade moving!',
  clue:'The train driver is a teddy bear. Be careful. He stops for every picnic.',
  battle:'Hear that beat? March with the toys and catch my crown to free the spark!',
  end:'All aboard! This train goes straight to the forest of a thousand lights.',
  goal:[12,46,5,2.75,'boss','Tin soldier parade',9]},
 {name:'The sleepy forest',guide:4,friend:7,thing:'lamps',icon:'lamp',verb:'Light',seed:83,props:[0,2,0,2,3],
  intro:'The trees fell asleep before Christmas! Light the three little lanterns to wake them.',
  clue:'I tried telling the trees a joke. They just kept snoring.',
  battle:'Quick, light up the sky! Aim for the golden glow. Each hit counts twice.',
  end:'The forest woke up and pointed every branch toward the last spark.',
  goal:[32,48,5,2.6,'glow','Light up the night']},
 {name:'One bright little paw',guide:0,friend:1,thing:'stars',icon:'star',verb:'Catch',seed:40,props:[5,3,8,2,0],
  intro:'Eight sparks in one tiny tag! Gather the three falling stars. I have one more surprise for you.',
  clue:'You know what makes a dog a star? A whole sky full of friends.',
  battle:'You’ve made it to the very top, Piper. One last snowball fight for the North Star!',
  end:'Nine sparks! Give your scarf a shake and run into the gate. The sky is waiting for you.',
  goal:[16,52,5,2.5,'boss','The North Star',0]}
];
const cols=36,rows=29;
const slot=(x,y)=>y*cols+x;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function makeWorld(z){
 const ch=chapters[z],r=seedRandom(ch.seed*7777);
 const props=[],walkable=new Uint8Array(cols*rows).fill(1);
 const river=10+Math.floor(r()*8),vertical=z%3===1,bridges=[5+Math.floor(r()*4),18+Math.floor(r()*5)];
 const clutter=[],features=[];
 const safe=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows&&!!walkable[slot(x,y)];
 const obj=(type,x,y,extra={})=>({type,x,y,...extra});
 const start=obj('piper',17,23),guide=obj('guide',z%2?14:20,20,{hero:ch.guide});
 const door=obj('gate',14+Math.floor(r()*9),1);
 const pick=(l,h)=>l+Math.floor(r()*(h-l+1));
 const pond=(x,y)=>Math.abs((vertical?x:y)-river)<=1;
 const plank=(x,y)=>bridges.some(b=>Math.abs((vertical?y:x)-b)<=1);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  if(pond(x,y)&&!plank(x,y))walkable[slot(x,y)]=0;
 }
 // A village must never spawn across the player's feet, the arch or an encounter.
 if(vertical){
  for(const o of [start,guide,door])if(pond(o.x,o.y))o.x=river+3;
  if(dist(guide,start)<4)guide.x=start.x+3
 }
 const nodes=[start,guide,door];
 function choose(type,l,h,t,b,extra){
  for(let i=0;i<200;i++){
   const o=obj(type,pick(l,h),pick(t,b),extra);
   if(!pond(o.x,o.y)&&nodes.every(n=>dist(n,o)>4)){nodes.push(o);return o}
  }
  throw Error('Unreachable area in '+ch.name)
 }
 const friend=choose('friend',10,26,5,11,{hero:ch.friend});
 const paw=choose('paw',z%2?1:30,z%2?5:34,2,24);
 const pickups=[choose('item',2,10,3,10,{id:0}),choose('item',24,33,3,14,{id:1}),choose('item',z%2?26:2,z%2?33:10,19,27,{id:2})];
 const landmarks=[...nodes];
 const prop=(id,x,y,size)=>obj('prop',x,y,{id,size});
 // Open trails leading to each objective, and stone or wood crossings through the middle.
 const tracks=[...nodes.slice(1).map((o,i)=>[nodes[i],o]),[guide,pickups[2]]];
 for(let i=0;i<180;i++){
  const x=pick(0,cols-1),y=pick(0,rows-1),id=ch.props[pick(0,ch.props.length-1)],size=([4.4,5.1,4.6,2.9,4,3.3,3.1,2.6,3.6][id])*(.87+r()*.23);
  const o=prop(id,x,y,size);
  const bank=(vertical?x:y)-river;
  if(pond(x,y)||Math.abs(bank)<=4&&bridges.some(b=>Math.abs((vertical?y:x)-b)<4))continue;
  if(!vertical&&bank>1&&bank<size*.86+1.7)continue;
  if(vertical&&Math.abs(bank)<size*.42+1.6)continue;
  if(nodes.some(n=>Math.abs(n.x-x)<size*.46+.65&&y>n.y&&y-n.y<size+.75))continue;
  if(z===0&&id===8&&props.some(other=>other.id===8&&dist(o,other)<12))o.id=2;
  if(landmarks.some(a=>dist(o,a)<(a.type==='prop'?3.65:4.0)))continue;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=0;dy++){
   if((id===3||id===7)&&(dx||dy))continue;
   if(safe(x+dx,y+dy))walkable[slot(x+dx,y+dy)]=0;
  }
  props.push(o);landmarks.push(o)
 }
 for(let x=-5;x<cols+6;x+=2.45){
  if(Math.abs(x-door.x)>3)clutter.push(prop(ch.props[pick(0,2)],x,-1,4+r()*1.5));
  clutter.push(prop(0,x,rows+3+r(),4+r()*2))
 }
 for(let y=0;y<rows+4;y+=2){
  for(const x of [-2.2,cols+1.2])clutter.push(prop(y%6?0:ch.props[0],x,y,4+r()*2))
 }
 for(let i=0;i<650;i++)features.push([r()*(cols+10)-5,r()*(rows+10)-5,r()]);
 const route=(from,to)=>{
  const sx=Math.round(from.x),sy=Math.round(from.y);
  if(!safe(sx,sy))return [];
  const prev=new Int16Array(cols*rows).fill(-1),head=slot(sx,sy),q=[head];
  prev[head]=head;
  let best=head,d=Infinity;
  for(let i=0;i<q.length;i++){
   const cur=q[i],x=cur%cols,y=(cur-x)/cols,range=(to.x-x)**2+(to.y-y)**2;
   if(range<d){d=range;best=cur;if(!d)break}
   for(const [u,v] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
    if(!safe(u,v))continue;
    const n=slot(u,v);if(prev[n]<0){q.push(n);prev[n]=cur}
   }
  }
  const path=[];
  for(let i=best;i!==head;i=prev[i])path.push({x:i%cols,y:Math.floor(i/cols)});
  return path.reverse()
 };
 return {z,ch,start,guide,friend,door,paw,pickups,nodes,props:[...props,...clutter],features,tracks,
  river,vertical,bridges,pond,plank,route,safe}
}
if(typeof module!=='undefined')module.exports={chapters,makeWorld,cols,rows,dist};
