// ===== 콩콩펫 미니 축구 =====
const $=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

// 저장 규칙: 새 버전이 나와도 기록·모은 공은 그대로 둬요.
// DATA_VER의 숫자는 그 부분의 저장 형식이에요. 형식을 바꾸면 그 숫자만 올리면 그 부분만 새로 시작해요.
//  rec: 경기 기록, prog: 모은 골·고른 공
const DATA_VER={rec:1,prog:1};
const IDS=['crested','leopard','fattail','cat','dog','snake'];
let resetMsg='';
const num=(v,d)=>{v=+v;return isFinite(v)&&v>=0?v:(d||0)};
const SAVE=(function load(){
 let s=LS.get('kongSoccer.save',null);if(!s||typeof s!=='object')s={};
 const dv=s.dv&&typeof s.dv==='object'?s.dv:{},fresh=!s.dv,lost=[];
 if(dv.rec!==DATA_VER.rec){if(!fresh&&s.rec)lost.push('경기 기록');s.rec=null}
 if(dv.prog!==DATA_VER.prog){if(!fresh&&s.prog)lost.push('모은 공');s.prog=null}
 const r=s.rec&&typeof s.rec==='object'?s.rec:{};
 const tri=a=>[0,1,2].map(i=>num(Array.isArray(a)?a[i]:0));
 s.rec={matches:num(r.matches),goals:num(r.goals),list:Array.isArray(r.list)?r.list.slice(0,30):[],
  cw:tri(r.cpu&&r.cpu.w),cd:tri(r.cpu&&r.cpu.d),cl:tri(r.cpu&&r.cpu.l),wins:r.wins&&typeof r.wins==='object'?r.wins:{}};
 s.rec.cpu={w:s.rec.cw,d:s.rec.cd,l:s.rec.cl};delete s.rec.cw;delete s.rec.cd;delete s.rec.cl;
 const p=s.prog&&typeof s.prog==='object'?s.prog:{};
 s.prog={goals:num(p.goals),ball:Math.min(4,num(p.ball)),seen:num(p.seen)};
 s.dv=Object.assign({},DATA_VER);
 if(lost.length)resetMsg=`새 버전이라 ${lost.join(', ')}만 처음부터 다시 시작해요.`;
 return s})();
const saveAll=()=>LS.set('kongSoccer.save',SAVE);
const OPT=Object.assign({music:true,sound:true,mode:'2p',c1:'crested',f1:0,c2:'cat',f2:0,rule:'t2',field:'grass',lv:1},LS.get('kongSoccer.opt',{})||{});
const saveOpt=()=>LS.set('kongSoccer.opt',OPT);
if(!IDS.includes(OPT.c1))OPT.c1='crested';if(!IDS.includes(OPT.c2))OPT.c2='cat';
OPT.f1=Math.min(2,num(OPT.f1));OPT.f2=Math.min(2,num(OPT.f2));OPT.lv=Math.min(2,num(OPT.lv,1));

// 콩콩펫런에서 지어 준 이름 (같은 주소에서 열 때)
const GR_NAMES=LS.get('geckoRun.names',{})||{};
const BASE_NAME={crested:'크레스티드',leopard:'레오파드',fattail:'펫테일',cat:'고양이',dog:'강아지',snake:'꼬마 뱀'};
const nameOf=id=>{const v=GR_NAMES[id];return typeof v==='string'&&v.trim()?v.trim().slice(0,8):BASE_NAME[id]};

// ===== 운동장·규칙·공 =====
const L=900,W=540,GH=88,GD=44,PR=32,BR=15;
const FIELDS={
 grass:{n:'잔디 운동장',a:'#7ccc6a',b:'#6fbe5e',line:'rgba(255,255,255,.9)',out:'#4fa65a',bk:.75,resp:12,sp:1},
 beach:{n:'모래 해변',a:'#f4dc9f',b:'#ecd08b',line:'rgba(255,255,255,.95)',out:'#7fd0e6',bk:1.3,resp:9,sp:.93},
 snow:{n:'미끌미끌 눈밭',a:'#f3f8ff',b:'#e4eefb',line:'#9cc3ea',out:'#b9d6f2',bk:.35,resp:3,sp:1.05},
 night:{n:'별빛 공원',a:'#4d6aa8',b:'#45609c',line:'#ffe98a',out:'#2b335f',bk:.75,resp:12,sp:1}};
const RULES={t1:{n:'1분',t:60},t2:{n:'2분',t:120},t3:{n:'3분',t:180},g3:{n:'3골 먼저',g:3}};
const BALLS=[{n:'축구공',need:0},{n:'털실 공',need:10},{n:'수박 공',need:30},{n:'젤리콩 공',need:60},{n:'별 공',need:100}];
const BALLS_N=BALLS.length;
const ballOpen=i=>SAVE.prog.goals>=BALLS[i].need;
const LV=[{n:'살살',spd:.6,react:.45,kick:.35},{n:'보통',spd:.78,react:.25,kick:.7},{n:'잘해요',spd:.95,react:.12,kick:1}];
const PCOL=['#ff6f9f','#4f9dff'],PCOL_D=['#d94a7c','#2f74d0'];

// ===== 소리 =====
let ac=null,master=null,audioOk=false;
function actx(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=1;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume();return ac}
function tone(f1,f2,dur,type,vol,delay,force){if((!OPT.sound&&!force)||!audioOk)return;try{actx();const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.02)}catch(e){}}
let noiseBuf=null;
function noise(dur,f,vol,delay){if(!OPT.sound||!audioOk)return;try{actx();if(!noiseBuf){noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const t=ac.currentTime+(delay||0),s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=.8;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.25);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(bp).connect(g).connect(master);s.start(t);s.stop(t+dur+.05)}catch(e){}}
const sfx={
 tap(){tone(700,900,.06,'triangle',.07)},
 kick(){tone(180,60,.12,'sine',.3);noise(.08,900,.12)},
 sup(){tone(300,1200,.25,'triangle',.12);[0,4,7,12].forEach((s,i)=>tone(660*Math.pow(2,s/12),700*Math.pow(2,s/12),.1,'sine',.08,i*.04));tone(160,50,.15,'sine',.3)},
 wall(){tone(320,260,.05,'triangle',.06)},
 post(){tone(1200,1150,.25,'square',.05);tone(1800,1750,.2,'sine',.05)},
 beep(){tone(660,660,.12,'square',.06)},
 go(){tone(990,990,.3,'square',.07)},
 whistle(n){for(let i=0;i<(n||1);i++){tone(2400,2500,.22,'sine',.09,i*.3);tone(2600,2550,.22,'square',.02,i*.3)}},
 goal(){noise(1.6,1200,.22);noise(1.4,500,.15,.1);[0,4,7,12,16].forEach((s,i)=>tone(523*Math.pow(2,s/12),523*Math.pow(2,s/12),.18,'triangle',.11,.1+i*.08))},
 win(){[0,4,7,12,7,12,16,19].forEach((s,i)=>tone(523*Math.pow(2,s/12),523*Math.pow(2,s/12)*1.01,.2,'triangle',.12,i*.12))}};

// 배경음악: 직접 만든 짧은 곡을 Web Audio로 연주해요
const MEL=[0,4,7,4,9,7,4,2,0,2,4,7,5,4,2,-1,0,4,7,12,9,7,9,12,11,9,7,5,4,2,0,null];
const ROOT=[0,-3,-7,-5];
let musT=0,musStep=0,musTimer=null;
function musTick(){if(!OPT.music||!audioOk||!ac||document.hidden)return;const e=60/138/2;
 if(musT<ac.currentTime)musT=ac.currentTime+.05;
 while(musT<ac.currentTime+.3){const i=musStep%32,n=MEL[i],d=musT-ac.currentTime;
  if(n!=null)tone(523*Math.pow(2,n/12),523*Math.pow(2,n/12),e*.9,'triangle',.035,d,1);
  if(i%2===0){const r=ROOT[(i>>3)%4];tone(131*Math.pow(2,r/12)*(i%4?1.5:1),131*Math.pow(2,r/12)*(i%4?1.5:1),e*1.6,'sine',.06,d,1)}
  if(i%4===2)tone(5000,4000,.03,'square',.012,d,1);
  musT+=e;musStep++}}
function startMusic(){if(!musTimer)musTimer=setInterval(musTick,90)}
function unlockAudio(){if(audioOk)return;audioOk=true;try{actx()}catch(e){}startMusic()}
addEventListener('pointerdown',unlockAudio,{capture:true});addEventListener('keydown',unlockAudio,{capture:true});

// ===== 그리기 도우미 =====
function drawPet(c,id,form,t,run,mode){const pal=EVO[id][form||0].p;
 if(id==='cat')cat(c,t,run,mode,pal);else if(id==='dog')dog(c,t,run,mode,pal);else if(id==='snake')snake(c,t+20,run,mode,pal);else gecko(c,id,t,run,mode,pal)}
function drawBall(c,x,y,r,type,ang){c.save();c.translate(x,y);c.rotate(ang||0);
 c.beginPath();c.arc(0,0,r,0,7);c.clip();
 if(type===1){c.fillStyle='#ff9ec4';c.fillRect(-r,-r,2*r,2*r);c.strokeStyle='#e0628f';c.lineWidth=r*.14;for(let i=-2;i<=2;i++){c.beginPath();c.arc(i*r*.55,-r*1.2,r*1.4,.9,2.2);c.stroke()}c.strokeStyle='#ffd3e4';c.lineWidth=r*.08;c.beginPath();c.arc(-r*.3,r*.9,r*1.1,3.6,5.4);c.stroke()}
 else if(type===2){c.fillStyle='#5cb85c';c.fillRect(-r,-r,2*r,2*r);c.strokeStyle='#2e7d32';c.lineWidth=r*.22;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*r*.5,-r);c.quadraticCurveTo(i*r*.5+r*.2,0,i*r*.5,r);c.stroke()}}
 else if(type===3){c.fillStyle='#c39bff';c.fillRect(-r,-r,2*r,2*r);c.fillStyle='rgba(255,255,255,.55)';el(c,-r*.35,-r*.4,r*.35,r*.22,-.5)}
 else if(type===4){c.fillStyle='#ffd84a';c.fillRect(-r,-r,2*r,2*r);c.fillStyle='#fff3a6';star(c,0,0,r*.62,r*.28)}
 else{c.fillStyle='#fff';c.fillRect(-r,-r,2*r,2*r);c.fillStyle='#ff8fb5';for(let i=0;i<5;i++){const a=i*1.2566;poly(c,Math.cos(a)*r*.85,Math.sin(a)*r*.85,r*.36)}poly(c,0,0,r*.34)}
 c.restore();
 if(type===3){c.fillStyle='#3b2414';el(c,x-r*.28,y+r*.05,r*.1,r*.13);el(c,x+r*.28,y+r*.05,r*.1,r*.13);c.strokeStyle='#3b2414';c.lineWidth=Math.max(1,r*.08);c.beginPath();c.arc(x,y+r*.25,r*.16,.3,2.8);c.stroke()}
 c.strokeStyle='rgba(59,36,20,.75)';c.lineWidth=Math.max(1.5,r*.1);c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
function poly(c,x,y,r){c.beginPath();for(let i=0;i<5;i++){const a=i*1.2566-1.57;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.fill()}
function star(c,x,y,r1,r2){c.beginPath();for(let i=0;i<10;i++){const a=i*.6283-1.57,r=i%2?r2:r1;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.fill()}
function fitCanvas(cv){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cv.width=Math.max(1,r.width*d);cv.height=Math.max(1,r.height*d);const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return [c,r.width,r.height]}

// ===== 화면 크기 =====
const cv=$('cv'),cx=cv.getContext('2d');
const TOUCH=(window.matchMedia&&matchMedia('(pointer:coarse)').matches)||navigator.maxTouchPoints>0;
let VW=0,VH=0,DPR=1,port=false,S=1,OX=0,OY=0,KB=[];
function layout(){VW=innerWidth;VH=innerHeight;DPR=Math.min(2,devicePixelRatio||1);cv.width=VW*DPR;cv.height=VH*DPR;cv.style.width=VW+'px';cv.style.height=VH+'px';
 port=VH>VW*1.05;const fl=L+2*GD+24,fw=W+24;
 if(!port){const top=Math.max(8,Math.min(50,VH-560)),aw=VW-12,ah=VH-top-8;S=Math.min(aw/fl,ah/fw);OX=(VW-L*S)/2;OY=top+(ah-W*S)/2}
 else{const m=46,aw=VW-12,ah=VH-2*m;S=Math.min(aw/fw,ah/fl);OX=(VW-W*S)/2;OY=m+(ah-L*S)/2}
 const kr=Math.max(34,Math.min(50,Math.min(VW,VH)*.085)),km=kr+38;
 KB=port?[{x:VW-km,y:VH-km,r:kr},{x:km,y:km,r:kr}]:[{x:km,y:VH-km,r:kr},{x:VW-km,y:km,r:kr}];
 const bp=$('bPause');if(port){bp.style.left='8px';bp.style.top=(VH/2-23)+'px'}else{bp.style.left=(VW/2-20)+'px';bp.style.top='44px'}}
addEventListener('resize',layout);layout();
const toS=(fx,fy)=>port?[OX+fy*S,OY+(L-fx)*S]:[OX+fx*S,OY+fy*S];
const svToF=(dx,dy)=>port?[-dy,dx]:[dx,dy];

// ===== 경기 =====
let G=null,paused=false,tick=0;
function mkPlayer(i,id,form){return {i,id,form,x:i?L*.75:L*.25,y:W/2,vx:0,vy:0,sx:0,sy:0,face:i?-1:1,kickT:0,kcd:0,gauge:0,hop:0,touchCD:0,cel:0}}
function newGame(){
 const mode=OPT.mode,rule=RULES[OPT.rule];
 G={mode,rule:OPT.rule,field:FIELDS[OPT.field]?OPT.field:'grass',ballT:ballOpen(SAVE.prog.ball)?SAVE.prog.ball:0,
  p:[mkPlayer(0,OPT.c1,OPT.f1),mkPlayer(1,OPT.c2,OPT.f2)],b:{x:L/2,y:W/2,vx:0,vy:0,ang:0,sup:0,trail:[]},
  score:[0,0],time:rule.t||0,golden:false,state:'count',st:3.2,msg:'',fx:[],shake:0,ai:{t:0,tx:L*.75,ty:W/2},kicks:[0,0],lastTouch:-1,startAt:Date.now()};
 kickoff(true);sfx.whistle(1);
 paused=false;showOv(null);$('bPause').classList.add('on')}
function kickoff(first){const g=G;g.b.x=L/2;g.b.y=W/2;g.b.vx=g.b.vy=0;g.b.sup=0;g.b.trail=[];
 g.p.forEach((p,i)=>{p.x=i?L*.75:L*.25;p.y=W/2;p.vx=p.vy=0;p.kickT=0;p.cel=0});
 if(!first){g.state='ready';g.st=1.1}}
function fieldOf(){return FIELDS[G.field]}

// 입력: 손가락
const touches=new Map();const keys=new Set();
function zoneOf(x,y){if(G&&G.mode==='cpu')return 0;return port?(y>VH/2?0:1):(x<VW/2?0:1)}
function stickOf(i){for(const t of touches.values())if(t.p===i&&t.k==='s')return t;return null}
function pressKick(i){if(!G)return;const p=G.p[i];p.kickT=.2}
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!G||paused||G.state==='end')return;
 const x=e.clientX,y=e.clientY;
 if(TOUCH)for(let i=0;i<2;i++){if(G.mode==='cpu'&&i===1)continue;const k=KB[i];if(Math.hypot(x-k.x,y-k.y)<k.r+14){touches.set(e.pointerId,{p:i,k:'k'});pressKick(i);k.down=1;return}}
 const i=zoneOf(x,y);
 if(stickOf(i)){touches.set(e.pointerId,{p:i,k:'t'});pressKick(i);return}
 touches.set(e.pointerId,{p:i,k:'s',ox:x,oy:y,x,y,t0:performance.now(),moved:0});
 try{cv.setPointerCapture(e.pointerId)}catch(_){}},{passive:false});
cv.addEventListener('pointermove',e=>{const t=touches.get(e.pointerId);if(!t||t.k!=='s')return;t.x=e.clientX;t.y=e.clientY;
 const R=Math.min(70,Math.min(VW,VH)*.12),dx=t.x-t.ox,dy=t.y-t.oy,d=Math.hypot(dx,dy);t.moved=Math.max(t.moved,d);
 if(d>R*1.6){t.ox=t.x-dx/d*R*1.6;t.oy=t.y-dy/d*R*1.6}});
function upTouch(e){const t=touches.get(e.pointerId);if(!t)return;touches.delete(e.pointerId);
 if(t.k==='s'&&performance.now()-t.t0<220&&t.moved<14)pressKick(t.p);
 if(t.k==='k')KB[t.p].down=0}
cv.addEventListener('pointerup',upTouch);cv.addEventListener('pointercancel',upTouch);
const K1={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]},K2={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const KK1=['Space','KeyF','KeyG','ShiftLeft'],KK2=['Enter','NumpadEnter','Slash','KeyL','Numpad0','ShiftRight'];
addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if(G&&G.state!=='end'&&!$('o-end').classList.contains('on')){paused?resume():pause()}e.preventDefault();return}
 if(!G||paused)return;
 if(K1[e.code]||K2[e.code]||KK1.includes(e.code)||KK2.includes(e.code))e.preventDefault();
 if(e.repeat)return;keys.add(e.code);
 if(KK1.includes(e.code))pressKick(0);
 if(KK2.includes(e.code))pressKick(G.mode==='cpu'?0:1)});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
function inputOf(i){let sx=0,sy=0;const R=Math.min(70,Math.min(VW,VH)*.12);
 const t=stickOf(i);if(t){const dx=(t.x-t.ox)/R,dy=(t.y-t.oy)/R,d=Math.hypot(dx,dy);if(d>.12){const m=Math.min(1,d);sx=dx/d*m;sy=dy/d*m}}
 let kx=0,ky=0;const add=m=>{for(const k in m)if(keys.has(k)){kx+=m[k][0];ky+=m[k][1]}};
 if(i===0){add(K1);if(G.mode==='cpu')add(K2)}else add(K2);
 if(kx||ky){const d=Math.hypot(kx,ky);sx=kx/d;sy=ky/d}
 return svToF(sx,sy)}

// 컴퓨터 친구
function aiInput(p,dt){const g=G,b=g.b,lv=LV[OPT.lv],a=g.ai;a.t-=dt;
 const tg=0,og=L; // 컴퓨터(2P)는 왼쪽(0) 골대를 노려요
 if(a.t<=0){a.t=lv.react*(.7+Math.random()*.6);
  const bx=b.x+b.vx*.18,by=b.y+b.vy*.18;
  let gx=tg-bx,gy=W/2+(Math.random()-.5)*GH*1.2*(1-lv.kick*.5)-by;const gd=Math.hypot(gx,gy)||1;gx/=gd;gy/=gd;
  const bhx=bx-gx*(PR+BR+6),bhy=by-gy*(PR+BR+6);
  const dangerous=b.vx<-0?false:(b.vx>220&&b.x>L*.55&&p.x<b.x);
  if(dangerous){a.tx=Math.min(L-PR,b.x+(og-b.x)*.45);a.ty=b.y+(W/2-b.y)*.4;a.mode='def'}
  else if(p.x<bx-PR*.5){a.tx=bx+PR+BR+20;a.ty=by+(p.y<by?-1:1)*(PR+BR+30);a.mode='round'}
  else if(Math.hypot(p.x-bhx,p.y-bhy)>28){a.tx=bhx;a.ty=bhy;a.mode='line'}
  else{a.tx=bx+gx*40;a.ty=by+gy*40;a.mode='push'}
  const dbx=b.x-p.x,dby=b.y-p.y,dd=Math.hypot(dbx,dby);
  if(dd<PR+BR+22&&(dbx*gx+dby*gy)/dd>.55&&Math.random()<lv.kick)p.kickT=.2}
 let dx=a.tx-p.x,dy=a.ty-p.y;const d=Math.hypot(dx,dy);if(d<4)return[0,0];
 const m=Math.min(1,d/40)*lv.spd;return[dx/d*m,dy/d*m]}

function step(dt){const g=G,F=fieldOf(),b=g.b;
 if(g.state==='count'){g.st-=dt;const n=Math.ceil(g.st-.2);if(n!==g.lastN&&n>=1&&n<=3){g.lastN=n;sfx.beep()}if(g.st<=.2&&g.lastN!==0){g.lastN=0;sfx.go();g.msg='시작!';g.msgT=.8}if(g.st<=0)g.state='play'}
 else if(g.state==='ready'){g.st-=dt;if(g.st<=0){g.state='play';sfx.whistle(1)}}
 else if(g.state==='goal'){g.st-=dt;if(g.st<=0){if(isOver())endGame();else kickoff(false)}}
 else if(g.state==='end'){g.st-=dt;if(g.st<=0&&!g.shown){g.shown=1;showEnd()}}
 if(g.msgT>0)g.msgT-=dt;
 const live=g.state==='play';
 if(live&&g.rule!=='g3'&&!g.golden){g.time-=dt;if(g.time<=0){g.time=0;
  if(g.score[0]===g.score[1]){g.golden=true;g.msg='골든골! 먼저 넣으면 이겨요';g.msgT=2.2;sfx.whistle(2)}else{endGame();return}}}
 // 선수 움직이기
 for(const p of g.p){
  let inp=[0,0];
  if(live)inp=(g.mode==='cpu'&&p.i===1)?aiInput(p,dt):inputOf(p.i);
  const vmax=330*F.sp,k=1-Math.exp(-F.resp*dt);
  p.vx+=(inp[0]*vmax-p.vx)*k;p.vy+=(inp[1]*vmax-p.vy)*k;
  if(g.state==='goal'||g.state==='end'){p.vx*=.9;p.vy*=.9}
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  p.x=Math.max(PR,Math.min(L-PR,p.x));p.y=Math.max(PR,Math.min(W-PR,p.y));
  const svx=port?p.vy:p.vx;if(Math.abs(svx)>30)p.face=svx>0?1:-1;
  if(p.kickT>0)p.kickT-=dt;if(p.kcd>0)p.kcd-=dt;if(p.hop>0)p.hop-=dt;if(p.touchCD>0)p.touchCD-=dt;if(p.cel>0)p.cel-=dt}
 // 선수끼리 부딪히기
 {const a=g.p[0],c=g.p[1],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy)||1;if(d<PR*2){const o=(PR*2-d)/2,nx=dx/d,ny=dy/d;a.x-=nx*o;a.y-=ny*o;c.x+=nx*o;c.y+=ny*o;
  const rv=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(rv<0){a.vx+=rv*nx*.5;a.vy+=rv*ny*.5;c.vx-=rv*nx*.5;c.vy-=rv*ny*.5}}}
 // 공
 const bk=b.sup>0?F.bk*.3:F.bk,fr=Math.exp(-bk*dt);b.vx*=fr;b.vy*=fr;if(b.sup>0)b.sup-=dt;
 const sp=Math.hypot(b.vx,b.vy);if(sp>1400){b.vx*=1400/sp;b.vy*=1400/sp}
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.ang+=(port?b.vy:b.vx)*dt/BR*.6;
 for(const p of g.p){const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)||.01;
  if(live&&p.kickT>0&&p.kcd<=0&&d<PR+BR+18){kick(p);continue}
  if(d<PR+BR){const nx=dx/d,ny=dy/d;b.x=p.x+nx*(PR+BR);b.y=p.y+ny*(PR+BR);
   const rv=(b.vx-p.vx)*nx+(b.vy-p.vy)*ny;if(rv<0){b.vx-=1.35*rv*nx;b.vy-=1.35*rv*ny}
   const pn=p.vx*nx+p.vy*ny;const bn=b.vx*nx+b.vy*ny;if(bn<pn+25){b.vx+=(pn+25-bn)*nx;b.vy+=(pn+25-bn)*ny}
   if(live){g.lastTouch=p.i;if(p.touchCD<=0){p.touchCD=.25;p.gauge=Math.min(100,p.gauge+2)}}}}
 // 골대 기둥
 for(const gx of[0,L])for(const gy of[W/2-GH,W/2+GH]){const dx=b.x-gx,dy=b.y-gy,d=Math.hypot(dx,dy)||.01,R=BR+6;if(d<R){const nx=dx/d,ny=dy/d;b.x=gx+nx*R;b.y=gy+ny*R;const rv=b.vx*nx+b.vy*ny;if(rv<0){b.vx-=1.7*rv*nx;b.vy-=1.7*rv*ny;if(rv<-150)sfx.post()}}}
 // 벽
 const inMouth=Math.abs(b.y-W/2)<GH;
 if(b.y<BR&&b.x>0&&b.x<L){b.y=BR;if(b.vy<0){if(b.vy<-120)sfx.wall();b.vy*=-.8}}
 if(b.y>W-BR&&b.x>0&&b.x<L){b.y=W-BR;if(b.vy>0){if(b.vy>120)sfx.wall();b.vy*=-.8}}
 if(b.x<BR&&!inMouth&&b.x>-1){b.x=BR;if(b.vx<0){if(b.vx<-120)sfx.wall();b.vx*=-.8}}
 if(b.x>L-BR&&!inMouth&&b.x<L+1){b.x=L-BR;if(b.vx>0){if(b.vx>120)sfx.wall();b.vx*=-.8}}
 if(b.x<0||b.x>L){const top=W/2-GH+BR,bot=W/2+GH-BR;if(b.y<top){b.y=top;b.vy=Math.abs(b.vy)*.6}if(b.y>bot){b.y=bot;b.vy=-Math.abs(b.vy)*.6}
  if(b.x<-GD+BR){b.x=-GD+BR;b.vx=Math.abs(b.vx)*.3}if(b.x>L+GD-BR){b.x=L+GD-BR;b.vx=-Math.abs(b.vx)*.3}}
 if(live){if(b.x<-BR)goal(1);else if(b.x>L+BR)goal(0)}
 if(!live&&(b.x<0||b.x>L)){b.vx*=.95;b.vy*=.95}
 // 구석에 끼지 않게 살짝 밀어 줘요
 if(live&&(b.x<60||b.x>L-60)&&(b.y<60||b.y>W-60)&&sp<60){b.vx+=(L/2-b.x)*.06*dt*10;b.vy+=(W/2-b.y)*.06*dt*10}
 if(b.sup>0||sp>700){b.trail.push([b.x,b.y,b.sup>0?1:0]);if(b.trail.length>14)b.trail.shift()}else if(b.trail.length)b.trail.shift();
 // 효과
 for(const f of g.fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=f.g*dt;f.t-=dt}g.fx=g.fx.filter(f=>f.t>0);
 if(g.shake>0)g.shake-=dt}
function kick(p){const g=G,b=g.b;let dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
 const tx=p.i?0:L;let gx=tx-b.x,gy=W/2-b.y,gd=Math.hypot(gx,gy)||1;gx/=gd;gy/=gd;
 let mv=Math.hypot(p.vx,p.vy),mx=mv>40?p.vx/mv:0,my=mv>40?p.vy/mv:0;
 // 공 쪽 방향 + 상대 골대 쪽으로 조금 + 달리던 방향
 let kx=dx+gx*.5+mx*.6,ky=dy+gy*.5+my*.6;const kd=Math.hypot(kx,ky)||1;kx/=kd;ky/=kd;
 const sup=p.gauge>=100,pow=sup?1250:760;
 b.vx=kx*pow+p.vx*.15;b.vy=ky*pow+p.vy*.15;b.x=p.x+dx*(PR+BR+1);b.y=p.y+dy*(PR+BR+1);
 p.kickT=0;p.kcd=.28;p.hop=.25;g.lastTouch=p.i;g.kicks[p.i]++;
 if(sup){p.gauge=0;b.sup=1.1;sfx.sup();g.shake=.25;burst(b.x,b.y,16,null);g.msg='슈퍼 슛!';g.msgT=.9;g.msgP=p.i}
 else{p.gauge=Math.min(100,p.gauge+20);sfx.kick();burst(b.x,b.y,5,'#ffffff')}}
function burst(x,y,n,col){const R=['#ff6f9f','#ffb347','#ffe066','#7ed957','#5ec8ff','#a98bff'];
 for(let i=0;i<n;i++){const a=Math.random()*6.283,s=80+Math.random()*260;G.fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:0,t:.4+Math.random()*.4,c:col||R[i%6],r:3+Math.random()*4})}}
function goal(i){const g=G;g.score[i]++;g.state='goal';g.st=2.4;g.shake=.4;g.scorer=i;g.p[i].cel=2.4;
 g.msg=`${nameOf(g.p[i].id)} 골!`;g.msgT=2.2;g.msgP=-1;sfx.goal();sfx.whistle(1);
 if(g.mode==='2p'||i===0){SAVE.prog.goals++}
 const gx=i?0:L;for(let k=0;k<50;k++){const a=Math.random()*6.283,s=120+Math.random()*420;g.fx.push({x:gx,y:W/2+(Math.random()-.5)*GH*2,vx:Math.cos(a)*s,vy:Math.sin(a)*s-200,g:500,t:1+Math.random()*1.2,c:['#ff6f9f','#ffb347','#ffe066','#7ed957','#5ec8ff','#a98bff'][k%6],r:4+Math.random()*4,sq:1})}}
function isOver(){const g=G;if(g.rule==='g3')return Math.max(...g.score)>=RULES.g3.g;if(g.golden)return true;return g.time<=0&&g.score[0]!==g.score[1]}
function endGame(){const g=G;if(g.state==='end')return;g.state='end';g.st=1.4;sfx.whistle(3);
 const w=g.score[0]>g.score[1]?0:g.score[1]>g.score[0]?1:-1;g.winner=w;if(w>=0)g.p[w].cel=3;
 g.msg=w<0?'비겼어요!':`${w?(g.mode==='cpu'?'컴퓨터':'2P'):'1P'} 승리!`;g.msgT=3;g.msgP=-1;
 const R=SAVE.rec;R.matches++;R.goals+=g.score[0]+g.score[1];
 if(g.mode==='cpu'){if(w===0)R.cpu.w[OPT.lv]++;else if(w===1)R.cpu.l[OPT.lv]++;else R.cpu.d[OPT.lv]++}
 if(w>=0){const id=g.p[w].id;R.wins[id]=num(R.wins[id])+1}
 R.list.unshift({d:Date.now(),m:g.mode,lv:OPT.lv,c1:g.p[0].id,c2:g.p[1].id,s:g.score.slice()});R.list.length=Math.min(R.list.length,30);
 saveAll();$('bPause').classList.remove('on')}

// ===== 그리기 =====
const STARS=Array.from({length:60},()=>[Math.random(),Math.random(),Math.random()]);
function drawField(c){const F=fieldOf(),g=G;
 c.fillStyle=F.out;c.fillRect(-2000,-2000,L+4000,W+4000);
 if(G.field==='night'){c.fillStyle='#fff7c2';for(const s of STARS){const x=-200+s[0]*(L+400),y=-200+s[1]*(W+400);if(x>-10&&x<L+10&&y>-10&&y<W+10)continue;c.globalAlpha=.4+.6*Math.abs(Math.sin(tick*.02+s[2]*9));el(c,x,y,2.5,2.5)}c.globalAlpha=1}
 if(G.field==='beach'){c.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<8;i++){const y=-60+((tick*.4+i*30)%40);c.fillRect(-300,y-i*0,L+600,3)}}
 // 잔디 줄무늬
 rr(c,-6,-6,L+12,W+12,26);c.fillStyle=F.b;c.fill();
 c.save();rr(c,0,0,L,W,20);c.clip();for(let i=0;i<10;i++){c.fillStyle=i%2?F.a:F.b;c.fillRect(i*L/10,0,L/10,W)}
 if(G.field==='snow'){c.fillStyle='rgba(255,255,255,.7)';for(const s of STARS)el(c,s[0]*L,s[1]*W,3,3)}
 if(G.field==='beach'){c.fillStyle='rgba(190,150,90,.35)';for(const s of STARS)el(c,s[0]*L,s[1]*W,2,2)}
 c.restore();
 c.strokeStyle=F.line;c.lineWidth=5;rr(c,0,0,L,W,20);c.stroke();
 c.beginPath();c.moveTo(L/2,0);c.lineTo(L/2,W);c.stroke();c.beginPath();c.arc(L/2,W/2,80,0,7);c.stroke();
 c.fillStyle=F.line;el(c,L/2,W/2,6,6);
 for(const [x,s] of[[0,1],[L,-1]]){c.strokeStyle=F.line;c.strokeRect(Math.min(x,x+s*150),W/2-180,150,360);c.strokeRect(Math.min(x,x+s*60),W/2-120,60,240);
  c.beginPath();c.arc(x+s*150,W/2,50,s>0?-1.57:1.57,s>0?1.57:4.71);c.stroke()}
 // 하트 무늬 가운데
 c.fillStyle='rgba(255,255,255,.18)';heart(c,L/2,W/2-2,30);
 // 골대
 for(let i=0;i<2;i++){const x=i?L:0,s=i?1:-1,col=PCOL[i];
  c.fillStyle='rgba(255,255,255,.55)';c.fillRect(Math.min(x,x+s*GD),W/2-GH,GD,GH*2);
  c.strokeStyle='rgba(120,120,140,.45)';c.lineWidth=1.5;for(let k=1;k<6;k++){const xx=x+s*GD*k/6;c.beginPath();c.moveTo(xx,W/2-GH);c.lineTo(xx,W/2+GH);c.stroke()}
  for(let y=W/2-GH+12;y<W/2+GH;y+=12){c.beginPath();c.moveTo(x,y);c.lineTo(x+s*GD,y);c.stroke()}
  c.strokeStyle=col;c.lineWidth=7;c.lineJoin='round';c.beginPath();c.moveTo(x,W/2-GH);c.lineTo(x+s*GD,W/2-GH);c.lineTo(x+s*GD,W/2+GH);c.lineTo(x,W/2+GH);c.stroke();
  c.fillStyle='#fff';el(c,x,W/2-GH,7,7);el(c,x,W/2+GH,7,7);c.fillStyle=col;el(c,x,W/2-GH,4,4);el(c,x,W/2+GH,4,4)}}
function heart(c,x,y,r){c.beginPath();c.moveTo(x,y+r*.9);c.bezierCurveTo(x-r*1.4,y,x-r*.7,y-r*1.1,x,y-r*.35);c.bezierCurveTo(x+r*.7,y-r*1.1,x+r*1.4,y,x,y+r*.9);c.fill()}
function drawPlayer(c,p){const g=G,[x,y]=toS(p.x,p.y),k=S*.74;
 // 그림자 + 팀 고리
 c.fillStyle='rgba(0,0,0,.18)';el(c,x,y+PR*S*.55,PR*S*1.05,PR*S*.42);
 c.strokeStyle=PCOL[p.i];c.lineWidth=Math.max(3,S*5);c.beginPath();c.ellipse(x,y+PR*S*.55,PR*S*1.05,PR*S*.42,0,0,7);c.stroke();
 let hop=0;if(p.hop>0)hop=Math.sin(p.hop/.25*Math.PI)*8*S;if(p.cel>0)hop=Math.abs(Math.sin(p.cel*9))*22*S;
 const run=Math.hypot(p.vx,p.vy)>40;
 const mode=g.state==='end'&&g.winner>=0&&g.winner!==p.i?'blink':(tick%180<7?'blink':'');
 c.save();c.translate(x,y+PR*S*.55-hop);c.scale(k*p.face,k);drawPet(c,p.id,p.form,tick,run,mode);c.restore();
 // 슈퍼 게이지 (발밑 작은 막대)
 if(p.gauge>0&&g.state!=='end'){const w=PR*S*1.4,yy=y+PR*S*1.15;c.fillStyle='rgba(0,0,0,.25)';rr(c,x-w/2,yy,w,5*Math.max(1,S),3);c.fill();
  c.fillStyle=p.gauge>=100?`hsl(${tick*6%360},90%,60%)`:PCOL[p.i];rr(c,x-w/2,yy,w*p.gauge/100,5*Math.max(1,S),3);c.fill()}
 if(g.mode==='2p'||p.i===0){c.font=`${Math.max(12,16*S+4)}px Jua, sans-serif`;c.textAlign='center';c.fillStyle='#fff';c.strokeStyle=PCOL_D[p.i];c.lineWidth=3;const lb=p.i?'2P':'1P',ly=y-PR*S*2.3-hop;c.strokeText(lb,x,ly);c.fillText(lb,x,ly)}}
function drawBallS(c){const b=G.b;
 b.trail.forEach((t,i)=>{const[x,y]=toS(t[0],t[1]);c.globalAlpha=(i+1)/b.trail.length*.5;c.fillStyle=t[2]?`hsl(${(i*30+tick*8)%360},90%,62%)`:'rgba(255,255,255,.8)';el(c,x,y,BR*S*(.4+.6*i/b.trail.length),BR*S*(.4+.6*i/b.trail.length))});c.globalAlpha=1;
 const[x,y]=toS(b.x,b.y);c.fillStyle='rgba(0,0,0,.2)';el(c,x+3*S,y+BR*S*.8,BR*S,BR*S*.45);
 drawBall(c,x,y,BR*S*1.05,G.ballT,b.ang)}
function txt(c,s,x,y,size,fill,stroke,rot){c.save();c.translate(x,y);c.rotate(rot||0);c.font=`${size}px Jua, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=Math.max(3,size*.14);c.strokeStyle=stroke;c.strokeText(s,0,0);c.fillStyle=fill;c.fillText(s,0,0);c.restore()}
function fmtT(t){t=Math.ceil(t);return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`}
function hud(c,x,y,rot,me){const g=G;c.save();c.translate(x,y);c.rotate(rot);
 const w=Math.min(280,VW*.5),h=36;c.globalAlpha=.92;c.fillStyle='rgba(255,248,236,.95)';rr(c,-w/2,-h/2,w,h,20);c.fill();c.strokeStyle='#3b2414';c.lineWidth=2;c.stroke();
 const a=me===0?0:1,bq=1-a; // 내 점수를 왼쪽에
 c.font='24px Jua, sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=PCOL[a];rr(c,-w/2+5,-h/2+4,58,h-8,14);c.fill();c.fillStyle=PCOL[bq];rr(c,w/2-63,-h/2+4,58,h-8,14);c.fill();
 c.fillStyle='#fff';c.fillText(g.score[a],-w/2+35,2);c.fillText(g.score[bq],w/2-35,2);
 c.fillStyle='#3b2414';c.font='20px Jua, sans-serif';
 const mid=g.rule==='g3'?'3골 먼저':g.golden?'골든골!':fmtT(g.time);c.fillText(mid,0,2);
 c.restore()}
function drawKickBtns(c){const g=G;if(!TOUCH){if(g.state==='count'||g.state==='ready'){const s=g.mode==='cpu'?'W A S D 또는 방향키로 달리고, 스페이스로 슛!':'1P: W A S D + 스페이스   ·   2P: 방향키 + 엔터';txt(c,s,VW/2,VH-30,20,'#fff','#3b2414',0)}return}for(let i=0;i<2;i++){if(g.mode==='cpu'&&i===1)continue;const k=KB[i],p=g.p[i],full=p.gauge>=100;
  c.save();c.translate(k.x,k.y);if(port&&i===1)c.rotate(Math.PI);else if(!port&&i===1)c.rotate(0);
  c.globalAlpha=.88;c.fillStyle=k.down||p.kickT>0?PCOL_D[i]:PCOL[i];el(c,0,0,k.r,k.r);
  c.lineWidth=7;c.strokeStyle='rgba(255,255,255,.5)';c.beginPath();c.arc(0,0,k.r+6,0,7);c.stroke();
  c.strokeStyle=full?`hsl(${tick*6%360},90%,60%)`:'#fff';c.beginPath();c.arc(0,0,k.r+6,-1.57,-1.57+6.283*p.gauge/100);c.stroke();
  c.globalAlpha=1;txt(c,full?'슈퍼!':'슛!',0,0,k.r*(full?.5:.62),'#fff',PCOL_D[i],0);c.restore()}}
function drawSticks(c){for(const t of touches.values()){if(t.k!=='s')continue;const R=Math.min(70,Math.min(VW,VH)*.12);
  c.globalAlpha=.35;c.fillStyle='#fff';el(c,t.ox,t.oy,R,R);c.globalAlpha=.8;c.fillStyle=PCOL[t.p];
  let dx=t.x-t.ox,dy=t.y-t.oy;const d=Math.hypot(dx,dy);if(d>R){dx*=R/d;dy*=R/d}el(c,t.ox+dx,t.oy+dy,R*.45,R*.45);c.globalAlpha=1}}
function draw(){const c=cx,g=G;c.setTransform(DPR,0,0,DPR,0,0);
 if(!g){drawIdle(c);return}
 let sh=g.shake>0?(Math.random()-.5)*14*g.shake:0;
 c.setTransform(DPR,0,0,DPR,sh*DPR,sh*DPR);
 c.fillStyle=fieldOf().out;c.fillRect(-20,-20,VW+40,VH+40);
 if(port)c.setTransform(0,-S*DPR,S*DPR,0,(OX+sh)*DPR,(OY+L*S+sh)*DPR);else c.setTransform(S*DPR,0,0,S*DPR,(OX+sh)*DPR,(OY+sh)*DPR);
 drawField(c);
 for(const f of g.fx){c.globalAlpha=Math.min(1,f.t*2);c.fillStyle=f.c;if(f.sq){c.fillRect(f.x-f.r,f.y-f.r*.6,f.r*2,f.r*1.2)}else el(c,f.x,f.y,f.r,f.r)}c.globalAlpha=1;
 c.setTransform(DPR,0,0,DPR,sh*DPR,sh*DPR);
 // 자리 나눔 표시 (경기 처음 몇 초)
 if(g.mode==='2p'&&(g.state==='count'||(g.state==='play'&&Date.now()-g.startAt<6000))){c.globalAlpha=.12;for(let i=0;i<2;i++){c.fillStyle=PCOL[i];if(port)c.fillRect(0,i?0:VH/2,VW,VH/2);else c.fillRect(i?VW/2:0,0,VW/2,VH)}c.globalAlpha=1}
 const ents=[...g.p.map(p=>({y:toS(p.x,p.y)[1],f:()=>drawPlayer(c,p)})),{y:toS(g.b.x,g.b.y)[1]+2,f:()=>drawBallS(c)}];
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
 c.setTransform(DPR,0,0,DPR,0,0);
 drawKickBtns(c);drawSticks(c);
 // 점수판
 if(port){hud(c,VW/2,VH-26,0,0);if(g.mode==='2p')hud(c,VW/2,26,Math.PI,1);else hud(c,VW/2,26,0,0)}
 else hud(c,VW/2,22,0,0);
 // 큰 글자
 const big=Math.min(VW,VH)*.13;
 const say=(s,size)=>{if(port&&g.mode==='2p'){txt(c,s,VW/2,VH*.68,size,'#fff','#3b2414',0);txt(c,s,VW/2,VH*.32,size,'#fff','#3b2414',Math.PI)}else txt(c,s,VW/2,VH/2,size,'#fff','#3b2414',0)};
 if(g.state==='count'&&g.st>.2)say(String(Math.ceil(g.st-.2)),big*1.5);
 else if(g.state==='ready')say('준비!',big);
 else if(g.msgT>0){if(g.msgP>=0&&g.msg==='슈퍼 슛!'){const[x,y]=toS(g.p[g.msgP].x,g.p[g.msgP].y);txt(c,g.msg,x,y-PR*S*3.8,big*.45,'#fff',PCOL_D[g.msgP],port&&g.msgP===1&&g.mode==='2p'?Math.PI:0)}else say(g.msg,big*(g.msg.length>8?.55:1))}}
// 처음 화면 뒤 배경: 잔디 줄무늬
function drawIdle(c){c.fillStyle='#6fbe5e';c.fillRect(0,0,VW,VH);c.fillStyle='#7ccc6a';for(let i=0;i<VW/60;i+=2)c.fillRect(i*60,0,60,VH)}

let last=performance.now(),acc=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;
 if(G&&!paused){acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120}tick++}
 draw();if(!G||paused){}}
requestAnimationFrame(frame);

// ===== 화면들 =====
const OVS=['o-home','o-pick','o-pause','o-end','o-rec','o-help'];
let backTo='o-home';
function showOv(id){for(const o of OVS)$(o).classList.toggle('on',o===id);if(id==='o-home')drawHome();if(id==='o-pick')buildPick();if(id==='o-rec')buildRec();refreshTog()}
function refreshTog(){for(const id of['hMus','pMus'])$(id).textContent='음악 '+(OPT.music?'켬':'끔');for(const id of['hSnd','pSnd'])$(id).textContent='효과음 '+(OPT.sound?'켬':'끔')}
function togMus(){OPT.music=!OPT.music;saveOpt();refreshTog();sfx.tap()}
function togSnd(){OPT.sound=!OPT.sound;saveOpt();refreshTog();sfx.tap()}
['hMus','pMus'].forEach(i=>$(i).onclick=togMus);['hSnd','pSnd'].forEach(i=>$(i).onclick=togSnd);
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{sfx.tap();showOv(backTo)});
$('h2p').onclick=()=>{OPT.mode='2p';saveOpt();sfx.tap();backTo='o-home';showOv('o-pick')};
$('hCpu').onclick=()=>{OPT.mode='cpu';saveOpt();sfx.tap();backTo='o-home';showOv('o-pick')};
$('hRec').onclick=()=>{sfx.tap();backTo='o-home';showOv('o-rec')};
$('hHelp').onclick=()=>{sfx.tap();backTo='o-home';showOv('o-help')};
$('pkGo').onclick=()=>{sfx.tap();touches.clear();newGame()};
function pause(){if(!G||paused||G.state==='end')return;paused=true;touches.clear();keys.clear();showOv('o-pause');$('bPause').classList.remove('on')}
function resume(){if(!paused)return;paused=false;last=performance.now();showOv(null);$('bPause').classList.add('on')}
$('bPause').onclick=()=>{sfx.tap();pause()};
$('pGo').onclick=()=>{sfx.tap();resume()};
$('pRe').onclick=()=>{sfx.tap();newGame()};
$('pHome').onclick=()=>{sfx.tap();G=null;paused=false;$('bPause').classList.remove('on');showOv('o-home')};
$('eAgain').onclick=()=>{sfx.tap();newGame()};
$('ePick').onclick=()=>{sfx.tap();G=null;backTo='o-home';showOv('o-pick')};
$('eHome').onclick=()=>{sfx.tap();G=null;showOv('o-home')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();keys.clear();if(ac)ac.suspend()}else if(ac)ac.resume()});

function drawHome(){if(resetMsg){$('hReset').textContent=resetMsg;$('hReset').style.display=''}
 requestAnimationFrame(()=>{const[c,w,h]=fitCanvas($('homeArt'));const k=Math.min(1.1,h/95);
  c.fillStyle='#7ccc6a';rr(c,0,0,w,h,18);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(w/2,6);c.lineTo(w/2,h-6);c.stroke();c.beginPath();c.arc(w/2,h/2,h*.3,0,7);c.stroke();
  c.save();c.translate(w/2-60*k-30,h*.82);c.scale(k,k);drawPet(c,OPT.c1,OPT.f1,10,true,'');c.restore();
  c.save();c.translate(w/2+60*k+30,h*.82);c.scale(-k,k);drawPet(c,OPT.c2,OPT.f2,30,true,'');c.restore();
  drawBall(c,w/2,h*.62,14*k,SAVE.prog.ball,0.4)})}

function buildPick(){const cpu=OPT.mode==='cpu';
 $('pk1T').textContent='1P '+(cpu?'(나)':'');$('pk2T').textContent=cpu?'컴퓨터':'2P';
 for(const n of[1,2]){const box=$('chs'+n);box.innerHTML='';
  IDS.forEach(id=>{const b=document.createElement('button');b.type='button';b.className='ch'+(OPT['c'+n]===id?' sel':'');b.innerHTML=`<canvas></canvas>${nameOf(id)}`;b.setAttribute('aria-label',nameOf(id));
   b.onclick=()=>{OPT['c'+n]=id;OPT['f'+n]=0;saveOpt();sfx.tap();buildPick()};box.appendChild(b)});}
 const lv=$('lvRow');lv.style.display=cpu?'':'none';lv.innerHTML='';
 if(cpu)LV.forEach((l,i)=>{const b=document.createElement('button');b.type='button';b.className='chip'+(OPT.lv===i?' sel':'');b.textContent=l.n;b.onclick=()=>{OPT.lv=i;saveOpt();sfx.tap();buildPick()};lv.appendChild(b)});
 const chips=(row,list,cur,set,dis)=>{const r=$(row);r.innerHTML='';list.forEach(([k,n])=>{const b=document.createElement('button');b.type='button';b.className='chip'+(cur===k?' sel':'');b.textContent=n;if(dis&&dis(k)){b.disabled=true}b.onclick=()=>{set(k);saveOpt();sfx.tap();buildPick()};r.appendChild(b)})};
 chips('ruleRow',Object.keys(RULES).map(k=>[k,RULES[k].n]),OPT.rule,k=>OPT.rule=k);
 chips('fieldRow',Object.keys(FIELDS).map(k=>[k,FIELDS[k].n]),OPT.field,k=>OPT.field=k);
 chips('ballRow',BALLS.map((b,i)=>[i,ballOpen(i)?b.n:`🔒 ${b.n} (골 ${b.need})`]),SAVE.prog.ball,k=>{SAVE.prog.ball=k;saveAll()},k=>!ballOpen(k));
 $('ballNote').textContent=`· 모은 골 ${SAVE.prog.goals}`;
 requestAnimationFrame(()=>{
  for(const n of[1,2]){const id=OPT['c'+n],f=OPT['f'+n];$('form'+n).textContent='🎨 색 바꾸기: '+EVO[id][f].n;
   $('form'+n).onclick=()=>{OPT['f'+n]=(OPT['f'+n]+1)%3;saveOpt();sfx.tap();buildPick()};
   const[c,w,h]=fitCanvas($('pv'+n));const k=Math.min(1.2,h/80);c.fillStyle=n===1?'#fff0f5':'#eef5ff';rr(c,0,0,w,h,14);c.fill();
   c.fillStyle='rgba(0,0,0,.12)';el(c,w/2,h*.88,50*k,10*k);c.save();c.translate(w/2,h*.88);c.scale(n===1?k:-k,k);drawPet(c,id,f,10,false,'');c.restore();
   $('chs'+n).querySelectorAll('canvas').forEach((cc,i)=>{const[q,ww,hh]=fitCanvas(cc);q.save();q.translate(ww/2,hh*.95);q.scale(.42,.42);drawPet(q,IDS[i],0,0,false,'');q.restore()})}})}

function showEnd(){const g=G,w=g.winner,cpu=g.mode==='cpu';
 $('eTitle').textContent=w<0?'비겼어요! 둘 다 잘했어요':cpu?(w===0?'이겼어요! 대단해요':'아쉬워요! 다시 해 볼까요?'):`${w?'2P':'1P'} ${nameOf(g.p[w].id)} 승리!`;
 $('eScore').innerHTML=`<span style="color:${PCOL[0]}">${g.score[0]}</span> : <span style="color:${PCOL[1]}">${g.score[1]}</span>`;
 $('eInfo').textContent=`슛 ${g.kicks[0]}번 · ${g.kicks[1]}번 · 지금까지 모은 골 ${SAVE.prog.goals}`;
 let nb=-1;for(let i=BALLS_N-1;i>=0;i--)if(ballOpen(i)&&i>SAVE.prog.seen){nb=i;break}
 if(nb>0){$('eNew').textContent=`새 공 "${BALLS[nb].n}"이 열렸어요! 친구 바꾸기에서 골라요`;$('eNew').style.display='';SAVE.prog.seen=nb;saveAll()}else $('eNew').style.display='none';
 showOv('o-end');
 requestAnimationFrame(()=>{const[c,ww,h]=fitCanvas($('endArt'));const k=Math.min(1.2,h/100);
  g.p.forEach((p,i)=>{const x=ww/2+(i?1:-1)*ww*.22,happy=w<0||w===i;c.fillStyle=PCOL[i];el(c,x,h*.9,48*k,9*k);
   c.save();c.translate(x,h*.88-(happy?10:0));c.scale((i?-1:1)*k,k);drawPet(c,p.id,p.form,20,happy,happy?'':'blink');c.restore();
   if(happy&&w>=0){c.fillStyle='#ffd84a';star(c,x,h*.12,14,6)}});
  drawBall(c,ww/2,h*.75,13,g.ballT,0)})}

function buildRec(){const R=SAVE.rec;
 const top=Object.entries(R.wins).sort((a,b)=>b[1]-a[1])[0];
 $('recStat').innerHTML=`<div><b>${R.matches}</b>경기</div><div><b>${R.goals}</b>골</div><div><b>${top?nameOf(top[0]):'-'}</b>최다 승리</div>`;
 $('recCpu').innerHTML=LV.map((l,i)=>`<div>${l.n}<b>${R.cpu.w[i]}·${R.cpu.d[i]}·${R.cpu.l[i]}</b></div>`).join('');
 $('recBody').innerHTML=R.list.length?R.list.slice(0,12).map(m=>{const d=new Date(m.d);return `<tr><td>${d.getMonth()+1}/${d.getDate()}</td><td>${nameOf(m.c1)}</td><td>${m.s[0]} : ${m.s[1]}</td><td>${m.m==='cpu'?'컴퓨터('+LV[m.lv||0].n+')':nameOf(m.c2)}</td></tr>`}).join(''):'<tr><td colspan="4" class="note">아직 경기가 없어요</td></tr>'}

saveAll();showOv('o-home');
