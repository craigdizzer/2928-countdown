// Fast and Bonita: a small racing game seen from behind the kart.
// The road is made of slices that are projected one by one, far away to close by.
{
const $=i=>document.getElementById(i),box=$('race'),cv=$('raceC'),g=cv.getContext('2d');
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pic=s=>{const i=new Image();i.src=s;return i};
const FACES=pic('img/friends.webp'),SKY=pic('img/background.webp'),CABIN=pic('img/cabin-lit.webp');
let best=0;try{best=+localStorage.getItem('bonita')||0}catch{}

// Everyone from the group picture, in reading order: name, what they give, effect.
const FRIENDS=[
 ['Coma','Smooth talk: time slows down','slow'],
 ['Englio','Bodyguard: shield','shield'],
 ['Captain P','Super P power: nothing can stop you','super'],
 ['The Carrot King','Carrot turbo','boost'],
 ['The cookie lady','Fresh cookies: extra heart','heart'],
 ['The cat lady','Nine lives: extra heart','heart'],
 ['Cyberhex','Metal scream: road cleared','clear'],
 ['Yulia','Flying knives: 5 obstacles gone','knives'],
 ['Wandlewolf','The plan works: double points','double'],
 ['The lady in red','Glamour: crowns come to you','magnet'],
 ['The bee','Sting in the back: turbo','boost'],
 ['The sheep','Wool airbag: shield','shield'],
 ['Craig','Pep talk from himself: unstoppable','super'],
 ['The dragon lady','Dragon breath: road cleared','clear'],
 ['The Spaghetti King','Sticky spaghetti: crowns come to you','magnet'],
 ['The little dragon','Champagne: double points','double']];
const LAST={slow:6,super:7,boost:4.5,double:10,magnet:10};
const LABEL={slow:'Slow motion',super:'Unstoppable',boost:'Turbo',double:'Double points',magnet:'Crown magnet',shield:'Shield',knives:'Knives'};
const COLOR={slow:'#8fd8ff',super:'#ff7ae0',boost:'#ff9a2e',double:'#ffd24a',magnet:'#c79bff',shield:'#7fe3ff',knives:'#e8eef5'};

const SEG=200,DRAW=95,CAMH=1050,DEPTH=.9,ROAD=1050,PZ=CAMH*DEPTH+260,CHECK=70000,LANES=[-.72,-.24,.24,.72];
const curve=n=>n<60?0:2.6*Math.sin(n/83)*Math.sin(n/211+1)+1.3*Math.sin(n/47);
const hill=n=>n<40?0:(620*Math.sin((n-40)/61)+420*Math.sin((n-40)/29)*Math.sin(n/150))*Math.min(1,(n-40)/120);

let W=0,H=0,S=1,state='idle',raf=0,last=0,s;
const size=()=>{const d=Math.min(devicePixelRatio||1,2),r=cv.getBoundingClientRect();if(!r.width)return;W=Math.round(r.width*d);H=Math.round(r.height*d);S=W/390;cv.width=W;cv.height=H;if(state!=='run'&&s)render()};

const deck=()=>{const d=FRIENDS.map((_,i)=>i);for(let i=15;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d};
const fresh=()=>({z:0,x:0,aim:0,lean:0,v:0,hearts:3,score:0,crowns:0,hurt:0,spin:0,shake:0,fx:{},shield:0,knives:0,objs:[],row:9000,check:CHECK,deck:deck(),met:0,say:null,bits:[],fly:[],t:0,sky:0});

// One row of obstacles always leaves at least one lane open; crowns mark a safe lane.
const fill=()=>{const far=s.z+DRAW*SEG;
 while(s.row<far+4000){
  if(Math.abs(s.row-s.check)<3600){if(s.row>s.check){s.objs.push({z:s.check,k:'gate',who:s.deck[0]});s.deck.push(s.deck.shift());s.check+=CHECK}s.row+=1300;continue}
  const hard=Math.min(1,s.row/420000),n=Math.random()<.35+hard*.35?2:1,l=[0,1,2,3].sort(()=>Math.random()-.5);
  for(let i=0;i<n;i++)s.objs.push({z:s.row+rnd(-200,200),x:LANES[l[i]]+rnd(-.05,.05),k:['snowman','ice','barrel','ball'][Math.floor(Math.random()*4)],slide:hard>.25&&Math.random()<.22?rnd(.5,.9)*(Math.random()<.5?-1:1):0});
  if(Math.random()<.6)for(let i=0;i<5;i++)s.objs.push({z:s.row-700+i*330,x:LANES[l[3]],k:'crown'});
  s.row+=Math.min(6200+s.row/75,11800)*rnd(.6,.8)*(1-hard*.12)}
 s.objs.sort((a,b)=>a.z-b.z)};

const spark=(x,y,n,c,v=260)=>{for(let i=0;i<n;i++){const a=rnd(0,6.3),w=rnd(.2,1)*v*S;s.bits.push({x,y,vx:Math.cos(a)*w,vy:Math.sin(a)*w-90*S,c:c[i%c.length],t:0,l:rnd(.4,.9)})}};
const kart=()=>[W/2+s.x*(1-.55)*DEPTH/PZ*ROAD*W/2,H*.86];
const smash=o=>{o.dead=1;const p=o.at||[W/2,H*.6];spark(p[0],p[1],14,['#fff','#bfe6ff','#ffd24a']);s.score+=25*(s.fx.double?2:1)};
const gift=i=>{const [name,text,k]=FRIENDS[i];s.met++;s.say={i,name,text,t:0};s.score+=200*(s.fx.double?2:1);
 if(k==='heart')s.hearts=Math.min(5,s.hearts+1);else if(k==='shield')s.shield=1;else if(k==='knives')s.knives=5;
 else if(k==='clear'){for(const o of s.objs)if(o.x!==undefined&&o.k!=='crown'&&o.z<s.z+DRAW*SEG)smash(o);s.shake=.5}
 else s.fx[k]=LAST[k];
 const [x,y]=kart();spark(x,y-60*S,34,['#ffd24a','#ff7ae0','#8fd8ff','#fff'],380)};
const crash=o=>{if(s.fx.super||s.fx.boost){smash(o);return}
 o.dead=1;const [x,y]=kart();spark(x,y-40*S,26,['#fff','#cfe8ff','#ff8a5c'],340);s.shake=.45;
 if(s.shield){s.shield=0;s.hurt=1.2;return}
 s.hearts--;s.hurt=1.9;s.spin=.75;s.v*=.45;if(s.hearts<=0)over()};

const step=dt=>{
 s.t+=dt;for(const k in s.fx)if((s.fx[k]-=dt)<=0)delete s.fx[k];
 const top=Math.min(6200+s.z/75,11800),want=top*(s.fx.boost?1.45:1)*(s.fx.slow?.58:1);
 s.v+=(want-s.v)*Math.min(1,dt*(s.v<want?.9:2.5));
 const old=s.z;s.z+=s.v*dt;s.score+=s.v*dt/200*(s.fx.double?2:1)*.5;
 const n=(s.z+PZ)/SEG,c=curve(n);s.sky+=c*s.v*dt/9e5;
 if(keys)s.aim=clamp(s.aim+keys*dt*2.6,-1,1);
 const px=s.x;s.x+=(s.aim-s.x)*Math.min(1,dt*7);s.x=clamp(s.x-c*dt*.05*(s.v/9000),-1.02,1.02);
 s.lean+=(clamp((s.x-px)/dt*.16,-.32,.32)-s.lean)*Math.min(1,dt*9);
 s.hurt=Math.max(0,s.hurt-dt);s.spin=Math.max(0,s.spin-dt);s.shake=Math.max(0,s.shake-dt);
 fill();
 const a=old+PZ,b=s.z+PZ;
 for(const o of s.objs){if(o.dead)continue;
  if(o.slide){o.x+=o.slide*dt*.6;if(Math.abs(o.x)>.8)o.slide*=-1,o.x=clamp(o.x,-.8,.8)}
  if(o.k==='crown'&&s.fx.magnet&&o.z<b+3200)o.x+=(s.x-o.x)*Math.min(1,dt*7);
  if(s.knives>0&&o.k!=='crown'&&o.k!=='gate'&&!o.mark&&o.z>b+500&&o.z<b+4200&&Math.abs(o.x-s.x)<.5){o.mark=1;s.knives--;s.fly.push({o,t:0})}
  if(o.z<a||o.z>=b)continue;
  if(o.k==='gate')gift(o.who);
  else if(o.k==='crown'){if(Math.abs(o.x-s.x)<.27){o.dead=1;s.crowns++;s.score+=50*(s.fx.double?2:1);const [x,y]=kart();spark(x,y-70*S,7,['#ffd24a','#fff0b0'],170)}}
  else if(Math.abs(o.x-s.x)<.31&&!(s.hurt>0))crash(o);
  if(state!=='run')return}
 s.objs=s.objs.filter(o=>!o.dead&&o.z>s.z-200);
 for(const f of s.fly){f.t+=dt/.28;if(f.t>=1&&!f.o.dead)smash(f.o)}s.fly=s.fly.filter(f=>f.t<1);
 for(const p of s.bits){p.t+=dt;p.vy+=520*S*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}s.bits=s.bits.filter(p=>p.t<p.l);
 if(s.say&&(s.say.t+=dt)>3)s.say=null};

// ---- drawing ----
const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
const disc=(x,y,r,c,q=1)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.abs(r),Math.abs(r*q),0,0,7);g.fill()};
const ball=(x,y,r,a,b)=>{const G=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);G.addColorStop(0,a);G.addColorStop(1,b);disc(x,y,r,G)};
const text=(t,x,y,z,c='#fff',al='center',o='#0b2146')=>{g.font=`400 ${z}px 'Lilita One',Outfit,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=z*.26;g.strokeStyle=o;g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};
const crown=(x,y,w,c='#ffd24a')=>{const h=w*.62;poly('#8a5606',x-w*.55,y+h*.08,x-w*.58,y-h*1.02,x,y-h*1.35,x+w*.58,y-h*1.02,x+w*.55,y+h*.08);poly(c,x-w*.46,y,x-w*.5,y-h*.9,x-w*.24,y-h*.45,x,y-h*1.15,x+w*.24,y-h*.45,x+w*.5,y-h*.9,x+w*.46,y);disc(x,y-h*.28,w*.09,'#e0218a')};
const face=(i,x,y,r)=>{g.save();g.beginPath();g.arc(x,y,r,0,7);g.fillStyle='#17407f';g.fill();g.clip();if(FACES.naturalWidth)g.drawImage(FACES,(i%4)*150,Math.floor(i/4)*150,150,150,x-r,y-r,r*2,r*2);g.restore();g.lineWidth=r*.13;g.strokeStyle='#ffd24a';g.beginPath();g.arc(x,y,r,0,7);g.stroke()};
const THING={
 snowman(x,y,w){disc(x,y,w*.55,'#0b214640',.25);ball(x,y-w*.38,w*.46,'#fff','#a9c4ee');ball(x,y-w*.98,w*.33,'#fff','#b4ccf0');poly('#e0218a',x-w*.3,y-w*.76,x+w*.3,y-w*.76,x+w*.27,y-w*.64,x-w*.27,y-w*.64);disc(x-w*.11,y-w*1.03,w*.04,'#17233f');disc(x+w*.11,y-w*1.03,w*.04,'#17233f');poly('#ff8a1c',x-w*.05,y-w*.98,x+w*.05,y-w*.98,x,y-w*.82);g.fillStyle='#17233f';g.fillRect(x-w*.3,y-w*1.28,w*.6,w*.07);g.fillRect(x-w*.19,y-w*1.58,w*.38,w*.32)},
 ice(x,y,w){disc(x,y,w*.55,'#0b214640',.22);poly('#3b93ea',x-w*.5,y,x-w*.36,y-w*.8,x-w*.14,y-w*.4,x+w*.06,y-w*1.25,x+w*.3,y-w*.5,x+w*.42,y-w*.85,x+w*.52,y);poly('#bfeaff',x-w*.5,y,x-w*.36,y-w*.8,x-w*.26,y,x-w*.12,y,x+w*.06,y-w*1.25,x+w*.1,y,x+w*.3,y,x+w*.42,y-w*.85,x+w*.4,y);disc(x,y,w*.54,'#fff',.16)},
 barrel(x,y,w){disc(x,y,w*.5,'#0b214640',.22);const G=g.createLinearGradient(x-w*.42,0,x+w*.42,0);G.addColorStop(0,'#5a3115');G.addColorStop(.35,'#c07a3a');G.addColorStop(1,'#54290f');g.fillStyle=G;g.beginPath();g.roundRect(x-w*.4,y-w*.98,w*.8,w*.98,w*.14);g.fill();g.fillStyle='#33435e';g.fillRect(x-w*.42,y-w*.8,w*.84,w*.1);g.fillRect(x-w*.42,y-w*.28,w*.84,w*.1);disc(x,y-w*.98,w*.42,'#fff',.3);disc(x-w*.1,y-w*.52,w*.13,'#ffb02e')},
 ball(x,y,w){disc(x,y,w*.58,'#0b214640',.22);ball(x,y-w*.5,w*.54,'#fff','#8fb0e4');g.strokeStyle='#7f9fd4';g.lineWidth=w*.04;g.beginPath();g.arc(x,y-w*.5,w*.34,.5+s.t*5,2.2+s.t*5);g.stroke()},
 crown(x,y,w){crown(x,y-w*(.42+.08*Math.sin(s.t*6)),w*.62)},
 tree(x,y,w){g.fillStyle='#4a2c17';g.fillRect(x-w*.07,y-w*.3,w*.14,w*.3);for(const [a,b,c] of [[.25,.5,.9],[.7,.4,.8],[1.1,.29,.7]]){poly('#14506b',x-w*b,y-w*a,x,y-w*(a+c),x+w*b,y-w*a);poly('#eaf4ff',x-w*b*.62,y-w*(a+c*.38),x,y-w*(a+c),x+w*b*.62,y-w*(a+c*.38),x+w*b*.2,y-w*(a+c*.48),x-w*b*.15,y-w*(a+c*.36))}},
 cabin(x,y,w){if(CABIN.naturalWidth)g.drawImage(CABIN,x-w*.75,y-w*1.7,w*1.5,w*1.87)}};
const gate=(x,y,u,o)=>{const w=u*1.22,h=u*1.25,p=u*.11;for(const d of [-1,1]){g.fillStyle='#5a3115';g.fillRect(x+d*w-p/2,y-h,p,h);g.fillStyle='#ffffff30';g.fillRect(x+d*w-p/2,y-h,p*.35,h);disc(x+d*w,y,p*1.3,'#fff',.4)}
 g.fillStyle='#0b2146';g.fillRect(x-w*1.08,y-h*1.1,w*2.16,h*.3);g.fillStyle='#e0218a';g.fillRect(x-w*1.06,y-h*1.08,w*2.12,h*.26);for(let i=0;i<14;i++)for(const r of [0,1]){g.fillStyle=(i+r)%2?'#fff':'#101a30';g.fillRect(x-w*1.06+i*w*2.12/14,y-h*(.82-r*.035),w*2.12/14+.5,h*.036)}
 disc(x,y-h*1.13,w*.75,'#fff',.05);if(u>30*S)text('CHECKPOINT',x,y-h*.95,u*.2);
 face(o.who,x+w*.98,y-u*.5,u*.27)};

// Craig from behind, drawn once on a 300 x 300 tile.
const CRAIG=document.createElement('canvas');
const paintCraig=()=>{CRAIG.width=CRAIG.height=600;const q=CRAIG.getContext('2d');q.scale(2,2);
 const D=(x,y,r,c,k=1)=>{q.fillStyle=c;q.beginPath();q.ellipse(x,y,r,r*k,0,0,7);q.fill()},B=(x,y,r,a,b,k=1)=>{const G=q.createRadialGradient(x-r*.4,y-r*.45,r*.1,x,y,r);G.addColorStop(0,a);G.addColorStop(1,b);D(x,y,r,G,k)},R=(x,y,w,h,r,c)=>{q.fillStyle=c;q.beginPath();q.roundRect(x,y,w,h,r);q.fill()},L=(a,b)=>{const G=q.createLinearGradient(0,a,0,b);return G};
 // front wheels, steering arms
 R(38,176,30,44,9,'#10131c');R(232,176,30,44,9,'#10131c');
 q.lineCap='round';q.strokeStyle='#c98a63';q.lineWidth=24;for(const d of [-1,1]){q.beginPath();q.moveTo(150+d*72,150);q.quadraticCurveTo(150+d*100,176,150+d*74,194);q.stroke()}
 // skirt spilling over the sides
 for(const [x,y,r] of [[66,206,34],[234,206,34],[92,216,34],[208,216,34],[122,220,32],[178,220,32]])B(x,y,r,'#6fb6ff','#1c4fc0',.8);
 // body and puffy sleeves
 let G=L(96,214);G.addColorStop(0,'#4c97ff');G.addColorStop(1,'#1a47b0');q.fillStyle=G;q.beginPath();q.moveTo(92,112);q.quadraticCurveTo(150,92,208,112);q.lineTo(202,214);q.lineTo(98,214);q.fill();
 D(150,106,40,'#cf9068',.36);
 q.strokeStyle='#dcecff';q.lineWidth=4;for(let i=0;i<5;i++){q.beginPath();q.moveTo(138,130+i*14);q.lineTo(162,140+i*14);q.moveTo(162,130+i*14);q.lineTo(138,140+i*14);q.stroke()}
 for(const d of [-1,1]){B(150+d*68,128,35,'#8cc6ff','#1f55c8');D(150+d*78,156,18,'#fff',.42)}
 for(let i=0;i<34;i++)D(70+(i*47)%165,112+(i*31)%104,1.5,'#ffffffb0');
 for(let i=0;i<9;i++)D(118+i*8,110+Math.sin(i/8*3.14)*6,4.3,'#fff');
 // curls and tiara
 for(const [x,y] of [[108,92],[192,92],[104,112],[196,112],[116,128],[184,128],[134,134],[166,134],[150,138],[128,118],[172,118],[150,122]])B(x,y,15,'#84552f','#3a2111');
 B(150,66,40,'#6b4327','#2f1a0d');for(let i=0;i<18;i++){const a=i/18*6.28;B(150+Math.cos(a)*36,70+Math.sin(a)*37,14,'#7a4d2d','#321c0e')}for(const [x,y] of [[128,60],[150,54],[172,60],[138,82],[162,82],[150,72],[124,100],[176,100],[150,104]])B(x,y,14,'#84552f','#3a2111');
 q.fillStyle='#e9f3ff';q.strokeStyle='#7fa7dc';q.lineWidth=2;q.beginPath();q.moveTo(110,40);q.lineTo(106,16);q.lineTo(127,27);q.lineTo(150,2);q.lineTo(173,27);q.lineTo(194,16);q.lineTo(190,40);q.quadraticCurveTo(150,26,110,40);q.fill();q.stroke();D(150,20,6,'#2f7bff');D(120,28,3.6,'#2f7bff');D(180,28,3.6,'#2f7bff');
 // kart: seat, bumper, exhausts, rear wheels
 R(104,188,92,34,14,'#141a2a');
 G=L(212,262);G.addColorStop(0,'#58a6ff');G.addColorStop(.5,'#1f5fd8');G.addColorStop(1,'#123a92');R(62,212,176,46,16,'#0b2146');R(66,215,168,39,13,G);R(74,219,152,7,4,'#ffffff70');
 q.fillStyle='#fff';q.font="400 25px 'Lilita One',Outfit,sans-serif";q.textAlign='center';q.fillText('CRAIG',150,247);
 for(const x of [96,204]){D(x,264,9,'#8b98ad');D(x,264,5.5,'#1b2030')}
 for(const x of [22,232]){R(x,206,46,72,15,'#0c0f17');for(let i=0;i<6;i++)R(x+4,212+i*11,38,5,2,'#2b3345')}
};
const drawKart=()=>{const [x,y]=kart(),z=W*.4,b=Math.sin(s.t*34)*1.3*S*(s.v/9000);
 disc(x,y+z*.27,z*.42,'#0b214670',.2);
 g.save();g.translate(x,y+b);g.rotate(s.lean+(s.spin>0?Math.sin(s.spin/.75*6.28)*.55:0));
 if(s.fx.boost||s.fx.super)for(const d of [-1,1]){const l=z*rnd(.2,.38);for(const [k,c] of [[1,'#ff6a1c'],[.62,'#ffd24a'],[.32,'#fff']])poly(c,d*z*.18-z*.05*k,z*.39,d*z*.18+z*.05*k,z*.39,d*z*.18,z*.39+l*k)}
 if(!(s.hurt>0&&Math.floor(s.t*14)%2))g.drawImage(CRAIG,-z/2,-z*.5,z,z);
 g.restore();
 if(s.shield||s.fx.super){g.strokeStyle=s.fx.super?`hsl(${s.t*400%360} 95% 70%)`:'#7fe3ff';g.lineWidth=4*S;g.globalAlpha=.85;g.beginPath();g.ellipse(x,y,z*.56,z*.55,0,0,7);g.stroke();g.globalAlpha=.16;g.fillStyle=g.strokeStyle;g.fill();g.globalAlpha=1}};

const render=()=>{if(!W)return;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;const hz=H*.4;
 g.save();if(s.shake>0)g.translate(rnd(-8,8)*S*s.shake*2,rnd(-6,6)*S*s.shake*2);
 // sky slides along with the bends
 g.fillStyle='#173a78';g.fillRect(-20,-20,W+40,H+40);
 if(SKY.naturalWidth){const w=Math.max(W*1.7,H*.95),off=clamp(s.sky*W,-(w-W)/2,(w-W)/2);g.drawImage(SKY,0,0,1024,600,(W-w)/2-off,-H*.03,w,w*600/1024)}
 const base=Math.floor(s.z/SEG),part=(s.z%SEG)/SEG,pn=(s.z+PZ)/SEG,py=hill(pn),cam=py+CAMH;
 const P=[];let x=0,dx=-(curve(base)*part);
 for(let i=0;i<=DRAW;i++){const n=base+i,wz=n*SEG-s.z,k=DEPTH/Math.max(wz,60);
  P.push({n,k,x:W/2+k*(x-s.x*ROAD*.55)*W/2,y:Math.round(hz-k*(hill(n)-cam)*H*.52),w:k*ROAD*W/2});x+=dx;dx+=curve(n)}
 // far to near keeps nearer hills in front
 for(let i=DRAW;i>0;i--){const b=P[i],a=P[i-1];if(a.y<=b.y)continue;const alt=Math.floor(a.n/4)%2,fog=clamp((i-55)/40,0,1);
  g.fillStyle=alt?'#dfeaff':'#cbdcfb';g.fillRect(-20,b.y,W+40,a.y-b.y+1);
  poly(alt?'#e0218a':'#fff',a.x-a.w*1.1,a.y+1,a.x+a.w*1.1,a.y+1,b.x+b.w*1.1,b.y,b.x-b.w*1.1,b.y);
  poly(alt?'#4d6596':'#465d8c',a.x-a.w,a.y+1,a.x+a.w,a.y+1,b.x+b.w,b.y,b.x-b.w,b.y);
  if(alt)for(const l of [-.48,0,.48])poly('#c9dcff',a.x+a.w*(l-.018),a.y+1,a.x+a.w*(l+.018),a.y+1,b.x+b.w*(l+.018),b.y,b.x+b.w*(l-.018),b.y);
  if(fog){g.fillStyle=`rgba(168,200,248,${fog*.75})`;g.fillRect(-20,b.y,W+40,a.y-b.y+1)}}
 const put=z=>{const f=(z-base*SEG)/SEG,i=Math.floor(f);if(i<0||i>=DRAW)return null;const a=P[i],b=P[i+1],t=f-i;
  const wz=z-s.z,k=DEPTH/Math.max(wz,60),u=k*ROAD*W/2,q=clamp((k-a.k)/((b.k-a.k)||1),0,1);return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,u,a:clamp((DRAW-f)/14,0,1)}};
 // roadside, obstacles and gates, sorted by distance
 const L=[];for(let n=Math.ceil((base+3)/7)*7;n<base+DRAW-1;n+=7){const r=Math.abs(Math.sin(n*12.9898)*43758.5453)%1,d=(n/7)%2?1:-1;L.push({z:n*SEG,x:d*(1.55+r*1.5),k:r<.16?'cabin':'tree',big:.55+r*.4})}
 for(const o of s.objs)if(!o.dead&&o.z>s.z+500)L.push(o);
 L.sort((a,b)=>b.z-a.z);let kd=false;
 for(const o of L){if(!kd&&o.z<s.z+PZ){drawKart();kd=true}
  const p=put(o.z);if(!p)continue;g.globalAlpha=p.a;
  if(o.k==='gate')gate(p.x,p.y,p.u,o);else{const X=p.x+o.x*p.u;o.at=[X,p.y-p.u*.15];THING[o.k](X,p.y,p.u*(o.big||(o.k==='crown'?.26:.34)))}g.globalAlpha=1}
 if(!kd)drawKart();
 for(const f of s.fly){const [kx,ky]=kart(),q=f.o.at||[W/2,hz],X=kx+(q[0]-kx)*f.t,Y=ky-60*S+(q[1]-ky+60*S)*f.t;g.save();g.translate(X,Y);g.rotate(f.t*22);const z=16*S*(1.4-f.t);poly('#e8eef5',-z*.2,0,0,-z*1.3,z*.2,0);poly('#7a4a26',-z*.16,0,z*.16,0,z*.13,z*.8,-z*.13,z*.8);g.restore()}
 for(const p of s.bits){g.globalAlpha=1-p.t/p.l;g.fillStyle=p.c;g.fillRect(p.x-3*S,p.y-3*S,6*S,6*S)}g.globalAlpha=1;
 // speed lines
 if(s.fx.boost){g.strokeStyle='#ffffff90';g.lineWidth=2*S;for(let i=0;i<14;i++){const a=rnd(0,6.28),r=rnd(.45,.6)*W,e=r+rnd(.1,.3)*W;g.beginPath();g.moveTo(W/2+Math.cos(a)*r,hz+Math.sin(a)*r);g.lineTo(W/2+Math.cos(a)*e,hz+Math.sin(a)*e);g.stroke()}}
 g.restore();hud()};

const heart=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x,y+r);g.bezierCurveTo(x-r*1.7,y-r*.2,x-r*.8,y-r*1.35,x,y-r*.4);g.bezierCurveTo(x+r*.8,y-r*1.35,x+r*1.7,y-r*.2,x,y+r);g.fill()};
const hud=()=>{for(let i=0;i<Math.max(3,s.hearts);i++){heart(22*S+i*25*S,24*S,11.5*S,'#0b2146');heart(22*S+i*25*S,24*S,8.5*S,i<s.hearts?'#ff3f7f':'#5b6f97')}
 text(Math.floor(s.score).toLocaleString('en-US'),W-14*S,25*S,25*S,'#ffd75c','right');text(Math.round(s.v*.0175)+' km/h',W-14*S,51*S,15*S,'#fff','right');
 text(Math.max(0,Math.ceil((nextGate()-s.z-PZ)/200))+' m to checkpoint',14*S,51*S,14*S,'#cfe6ff','left');
 let y=74*S;const chips=Object.keys(s.fx).map(k=>[k,s.fx[k]/LAST[k]]);if(s.shield)chips.push(['shield',1]);if(s.knives)chips.push(['knives',s.knives/5]);
 for(const [k,f] of chips){g.fillStyle='#0b2146c0';g.beginPath();g.roundRect(12*S,y,118*S,22*S,8*S);g.fill();g.fillStyle=COLOR[k];g.beginPath();g.roundRect(14*S,y+17*S,114*S*clamp(f,0,1),3.5*S,2*S);g.fill();g.font=`600 ${13*S}px Outfit,sans-serif`;g.textAlign='left';g.fillStyle='#fff';g.fillText(LABEL[k],19*S,y+9.5*S);y+=26*S}
 if(s.say){const t=s.say.t,e=Math.min(1,t*5)*Math.min(1,(3-t)*5),Y=182*S-(1-e)*70*S;g.globalAlpha=e;g.fillStyle='#0b2146e8';g.strokeStyle='#ffd24a';g.lineWidth=3*S;g.beginPath();g.roundRect(28*S,Y-38*S,W-56*S,76*S,18*S);g.fill();g.stroke();face(s.say.i,68*S,Y,33*S);
  text(s.say.name,110*S,Y-14*S,20*S,'#ffd75c','left');g.fillStyle='#fff';g.textAlign='left';let z=14.5*S;do{g.font=`600 ${z}px Outfit,sans-serif`;z-=.5*S}while(g.measureText(s.say.text).width>W-152*S&&z>9*S);g.fillText(s.say.text,110*S,Y+14*S);g.globalAlpha=1}};
const nextGate=()=>{const o=s.objs.find(o=>o.k==='gate'&&o.z>s.z+PZ);return o?o.z:s.check};

// ---- states ----
const loop=now=>{if(state!=='run')return;const dt=Math.min((now-last)/1000,.05);last=now;const w=$('wish');if(w&&!w.hidden){pause();return}step(dt);if(state==='run'){render();raf=requestAnimationFrame(loop)}else render()};
const go=()=>{state='run';box.className='pal run';last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)};
const start=()=>{paintCraig();s=fresh();fill();size();box.scrollIntoView({block:'center',behavior:'instant'});go()};
const pause=()=>{if(state!=='run')return;state='pause';keys=0;box.className='pal';$('raceBtn').textContent='Continue';$('raceTxt').textContent='Paused at '+Math.floor(s.score).toLocaleString('en-US')+' points'};
const over=()=>{state='over';keys=0;const p=Math.floor(s.score),rec=p>best;if(rec){best=p;try{localStorage.setItem('bonita',best)}catch{}}
 setTimeout(()=>{box.className='pal';$('raceBtn').textContent='Race again';$('raceTxt').textContent=(rec?'New record! ':'')+p.toLocaleString('en-US')+' points, '+s.crowns+(s.crowns===1?' crown':' crowns')+' and '+s.met+(s.met===1?' friend':' friends')+' met.'+(rec?'':' Best: '+best.toLocaleString('en-US'))},650)};
let keys=0;
$('raceBtn').onclick=()=>{state==='pause'?go():start()};
$('raceP').onclick=pause;
const steer=e=>{if(state!=='run')return;const r=cv.getBoundingClientRect();s.aim=clamp(((e.clientX-r.left)/r.width*2-1)*1.35,-1,1)};
cv.addEventListener('pointerdown',e=>{steer(e);try{cv.setPointerCapture(e.pointerId)}catch{}});cv.addEventListener('pointermove',steer);
cv.addEventListener('contextmenu',e=>e.preventDefault());
const KEY={ArrowLeft:-1,a:-1,ArrowRight:1,d:1};
addEventListener('keydown',e=>{if(state!=='run')return;if(KEY[e.key]){keys=KEY[e.key];e.preventDefault()}if(e.key==='Escape'||e.key==='p')pause()});
addEventListener('keyup',e=>{if(KEY[e.key]===keys)keys=0});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const ro=new ResizeObserver(size);ro.observe(cv);
const io=new IntersectionObserver(e=>{if(!e[e.length-1].isIntersecting)pause()});io.observe(cv);
if(best)$('raceTxt').textContent='Your best: '+best.toLocaleString('en-US')+' points';
}
