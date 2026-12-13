if(!window.THREE){document.body.innerHTML='<p style="padding:20px">The 3D library could not load. Check your connection and reload.</p>';throw new Error('three missing')}
let send=()=>{};
const $=s=>document.querySelector(s),pick=a=>a[Math.random()*a.length|0];
const GX=9,GZ=10,SEAT_X=[-6,-5,-4,-1,0,1,4,5,6],SEAT_Z=[-6,-4,-2,0,2];
const D=[[0,-1],[0,1],[-1,0],[1,0]];
const KEYS={ArrowUp:[0,-1],w:[0,-1],W:[0,-1],ArrowDown:[0,1],s:[0,1],S:[0,1],ArrowLeft:[-1,0],a:[-1,0],A:[-1,0],ArrowRight:[1,0],d:[1,0],D:[1,0]};
const FRIENDS=[];
const LINES=['Okay, I am ready!','Who brought the popcorn?','That trailer was hype','Shh, it is starting','Pause, I need a snack','Love this scene'];
const EMOJI=['😂','😮','😭','👏','🔥','❤️'];
const MOVIES=[{t:'Movie night',d:7200}];
const key=(x,z)=>x+','+z,isSeat=(x,z)=>SEAT_X.includes(x)&&SEAT_Z.includes(z),inb=(x,z)=>x>=-GX&&x<=GX&&z>=-8&&z<=GZ;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
/* stadium tiers: one step up per row, highest at the back */
const STEP=.55,EDGES=[-5.5,-3.5,-1.5,.5,2.5];
const fy=z=>z<-7.7?.4:EDGES.reduce((h,e)=>h+STEP*clamp((z-e+.45)/.5,0,1),0);
const occ=new Map(),SEATS=[],FLOORS=[];
for(let x=-GX;x<=GX;x++)for(let z=-GZ;z<=GZ;z++)(isSeat(x,z)?SEATS:FLOORS).push([x,z]);
let mi=0,pos=0,playing=false,dirty=true;

/* ---------- scene ---------- */
const cv=$('#c');let R;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true})}catch(err){document.body.innerHTML='<p style="padding:20px">This page needs WebGL to show the 3D cinema. Try another browser.</p>';throw err}
R.setPixelRatio(Math.min(devicePixelRatio,1.25));
const S=new THREE.Scene();S.background=new THREE.Color(0x120d18);
const cam=new THREE.PerspectiveCamera(52,1,.1,100);
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?Math.min(82,52/Math.sqrt(cam.aspect)):52;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

const amb=new THREE.AmbientLight(0xffffff,.9),lamp=new THREE.PointLight(0xfff1d6,.8,40),glow=new THREE.PointLight(0x9b7bff,0,30);
lamp.position.set(0,8.5,2);glow.position.set(0,3.5,-8.5);S.add(amb,lamp,glow);
const M={},mat=c=>M[c]||(M[c]=new THREE.MeshStandardMaterial({color:c,roughness:.8}));
const bas=c=>new THREE.MeshBasicMaterial({color:c});
const mesh=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);return o};

S.add(mesh(new THREE.BoxGeometry(20,10,22),new THREE.MeshStandardMaterial({color:0x3a2030,side:THREE.BackSide,roughness:.9}),0,5,0));
const cc=document.createElement('canvas');cc.width=cc.height=64;const cx=cc.getContext('2d');
cx.fillStyle='#3b1626';cx.fillRect(0,0,64,64);cx.strokeStyle='#9a6a2f';cx.lineWidth=2;
cx.beginPath();cx.moveTo(32,6);cx.lineTo(58,32);cx.lineTo(32,58);cx.lineTo(6,32);cx.closePath();cx.stroke();cx.fillStyle='#9a6a2f';cx.fillRect(30,30,4,4);
const ct=new THREE.CanvasTexture(cc);
const carpet=(w,d,tint)=>{const t=ct.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/1.5,d/1.5);return new THREE.MeshStandardMaterial({map:t,color:tint,roughness:1})};
const floors=[],front=mesh(new THREE.PlaneGeometry(20,5.5),carpet(20,5.5,0xffffff),0,.01,-8.25);
front.rotation.x=-Math.PI/2;floors.push(front);S.add(front);
EDGES.forEach((z0,i)=>{
  const z1=i<EDGES.length-1?EDGES[i+1]:11,h=STEP*(i+1),side=mat(0x2a1020);
  const tier=mesh(new THREE.BoxGeometry(20,h,z1-z0),[side,side,carpet(20,z1-z0,i%2?0xffffff:0xb795aa),side,side,side],0,h/2,(z0+z1)/2);
  floors.push(tier);S.add(tier,mesh(new THREE.BoxGeometry(20,.05,.09),bas(0xffb347),0,h+.02,z0+.05));
  [-8,-2.5,2.5,8].forEach(x=>{ /* half steps in the aisles */
    const st=mesh(new THREE.BoxGeometry(1.9,STEP/2,.34),mat(0x5a2a45),x,h-STEP*.75,z0-.17);
    floors.push(st);S.add(st,mesh(new THREE.BoxGeometry(1.9,.04,.07),bas(0xffd166),x,h-STEP/2+.02,z0-.3));
  });
});
S.add(mesh(new THREE.BoxGeometry(20,.4,3.2),mat(0x6b4423),0,.2,-9.4));
[-1,1].forEach(s=>{for(let i=0;i<6;i++)S.add(mesh(new THREE.BoxGeometry(.5,9.4,.4),mat(i%2?0x8c1020:0x6e0b18),s*(9.2-i*.45),5,-10.3))});
S.add(mesh(new THREE.BoxGeometry(20,.7,.6),mat(0x6e0b18),0,9.6,-10.2),mesh(new THREE.BoxGeometry(20,.08,.62),bas(0xd4a63a),0,9.23,-10.2));
for(let i=0;i<5;i++)[-4,4].forEach(x=>S.add(mesh(new THREE.CylinderGeometry(.35,.35,.08,16),bas(0xffe2a8),x,9.9,-7+i*4.5)));
SEAT_Z.forEach(z=>[-3.3,-1.7,1.7,3.3].forEach(x=>S.add(mesh(new THREE.BoxGeometry(.12,.06,.5),bas(0xffb347),x,fy(z)+.04,z))));
[-1,1].forEach(s=>[-7,-3.5,0,3.5,7].forEach((z,i)=>{S.add(mesh(new THREE.BoxGeometry(.3,4,2.6),mat(i%2?0x5a1f2e:0x3d1624),s*9.85,fy(z)+2.6,z),mesh(new THREE.BoxGeometry(.12,.5,.5),bas(0xffc66b),s*9.65,fy(z+1.75)+3.2,z+1.75))}));
[-1,1].forEach(s=>S.add(mesh(new THREE.BoxGeometry(.2,3,1.6),mat(0x4a2c17),s*9.9,fy(9.6)+1.5,9.6),mesh(new THREE.BoxGeometry(.1,.3,.9),bas(0x33dd66),s*9.75,fy(9.6)+3.4,9.6)));

const sc=document.createElement('canvas');sc.width=512;sc.height=288;
const sx=sc.getContext('2d'),tex=new THREE.CanvasTexture(sc);
S.add(mesh(new THREE.BoxGeometry(10.2,6,.3),mat(0x0a0a10),0,3.6,-10.85),mesh(new THREE.BoxGeometry(10.4,.12,.34),bas(0xd4a63a),0,6.66,-10.85),mesh(new THREE.BoxGeometry(10.4,.12,.34),bas(0xd4a63a),0,.54,-10.85),mesh(new THREE.BoxGeometry(.12,6.2,.34),bas(0xd4a63a),-5.15,3.6,-10.85),mesh(new THREE.BoxGeometry(.12,6.2,.34),bas(0xd4a63a),5.15,3.6,-10.85));
const scrMat=new THREE.MeshBasicMaterial({map:tex}),scr=mesh(new THREE.PlaneGeometry(9.6,5.4),scrMat,0,3.6,-10.68);S.add(scr);
const beam=mesh(new THREE.ConeGeometry(5.2,21.6,24,1,true),new THREE.MeshBasicMaterial({color:0xcfd8ff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),0,4.7,.15);beam.rotation.x=Math.PI/2-.1;S.add(beam,mesh(new THREE.BoxGeometry(1.6,.9,.1),mat(0x0a0a10),0,5.8,10.95));
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function drawScreen(t){
  const total=MOVIES[mi].d*60;
  if(!playing){sx.fillStyle='#14122a';sx.fillRect(0,0,512,288)}
  else{
    const h=(t*20)%360,g=sx.createLinearGradient(0,0,512,288);
    g.addColorStop(0,`hsl(${h},70%,35%)`);g.addColorStop(1,`hsl(${(h+80)%360},70%,25%)`);
    sx.fillStyle=g;sx.fillRect(0,0,512,288);
    for(let i=0;i<5;i++){sx.fillStyle=`hsla(${(h+i*50)%360},80%,60%,.25)`;sx.beginPath();sx.arc(256+Math.sin(t*.7+i*1.3)*180,144+Math.cos(t*.9+i)*80,40+i*10,0,7);sx.fill()}
  }
  sx.textAlign='center';sx.fillStyle='#ffe9b3';sx.font='bold 24px system-ui';
  sx.fillText(playing||pos>0?MOVIES[mi].t:'No video yet',256,148);
  sx.font='16px system-ui';sx.fillStyle='#c9bde0';sx.fillText(playing?'Lights down, everyone is watching':pos>0?'Paused for the room':'',256,178);
  sx.fillStyle='#ffffff33';sx.fillRect(40,252,432,8);sx.fillStyle='#ff5d7a';sx.fillRect(40,252,432*pos/total,8);
  tex.needsUpdate=true;
}

/* leather recliners and wedge wall speakers */
function rbox(w,h,d,r){const g=new THREE.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(clamp(v.x,r-w/2,w/2-r),clamp(v.y,r-h/2,h/2-r),clamp(v.z,r-d/2,d/2-r));v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(c);p.setXYZ(i,v.x,v.y,v.z)}
  return g}
function merge(list){const pos=[],nor=[];list.forEach(([g,x,y,z,rx])=>{const q=g.toNonIndexed();if(rx)q.rotateX(rx);q.translate(x,y,z);pos.push(...q.attributes.position.array);nor.push(...q.attributes.normal.array)});
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return o}
const leather=c=>new THREE.MeshStandardMaterial({color:c,roughness:.45}),tan=leather(0xc98a3d),brown=leather(0x8a5322);
const arm=rbox(.16,.46,.8,.07),pad=rbox(.17,.07,.5,.03);
const tanG=merge([[rbox(.62,.17,.72,.07),0,.42,-.02],[rbox(.62,.27,.14,.06),0,.24,-.37],[rbox(.66,.56,.2,.09),0,.74,.36,.12],[rbox(.56,.32,.22,.1),0,1.15,.42,.12],[arm,-.4,.45,0],[arm,.4,.45,0]]);
const brownG=merge([[rbox(.92,.3,.7,.05),0,.19,.05],[pad,-.4,.7,.08],[pad,.4,.7,.08]]);
const tableG=merge([[new THREE.BoxGeometry(.22,.03,.24),.4,.75,-.28],[new THREE.CylinderGeometry(.012,.012,.14,6),.4,.83,-.28]]);
const shadeG=new THREE.CylinderGeometry(.05,.09,.11,10);
const seatMeshes=[];
SEATS.forEach(([x,z],i)=>{
  const g=new THREE.Group();g.position.set(x,fy(z),z);g.userData.cell=[x,z];seatMeshes.push(g);
  g.add(mesh(tanG,tan),mesh(brownG,brown),mesh(tableG,mat(0x3a2414)));
  if(i%2===0)g.add(mesh(shadeG,bas(0xfff0c8),.4,.94,-.28));
  S.add(g);
});
{const side=new THREE.Shape();[[0,-.55],[.24,-.55],[.46,.55],[0,.62]].forEach(([d,y],i)=>i?side.lineTo(d,y):side.moveTo(d,y));
  const body=new THREE.ExtrudeGeometry(side,{depth:.8,bevelEnabled:false});body.rotateY(-Math.PI/2);body.translate(.4,0,0); /* depth now points +z, width along x */
  const tilt=Math.atan2(.22,1.1),grille=new THREE.BoxGeometry(.66,.98,.04),screw=new THREE.SphereGeometry(.022,6,6),cab=mat(0x34343c),cloth=mat(0x0d0d11),steel=bas(0x9a9aa2);
  [-1,1].forEach(s=>[-7,-3.5,0,3.5,7].forEach(z=>{
    const sp=new THREE.Group(),face=new THREE.Group();sp.position.set(s*9.7,fy(z)+3.5,z);sp.rotation.y=-s*Math.PI/2;
    face.position.set(0,0,.35);face.rotation.x=tilt;face.add(mesh(grille,cloth,0,0,.02));
    [-.27,.27].forEach(a=>[-.43,.43].forEach(b=>face.add(mesh(screw,steel,a,b,.045))));
    sp.add(mesh(body,cab),face);S.add(sp);
  }));}

/* ---------- characters ---------- */
function limb(w,h,d,m,px,py){const p=new THREE.Group();p.position.set(px,py,0);p.add(mesh(new THREE.BoxGeometry(w,h,d),m,0,-h/2,0));return p}
function makeChar(color,skin,me){
  const g=new THREE.Group(),shirt=mat(color),pants=mat(0x2b2f45),sk=mat(skin),eye=bas(0x111111);
  const u={legL:limb(.2,.6,.22,pants,-.13,.62),legR:limb(.2,.6,.22,pants,.13,.62),armL:limb(.14,.52,.14,shirt,-.34,1.2),armR:limb(.14,.52,.14,shirt,.34,1.2)};
  const head=u.head=new THREE.Group();head.position.set(0,1.42,0);head.rotation.order='YXZ';
  head.add(mesh(new THREE.SphereGeometry(.22,16,12),sk),mesh(new THREE.BoxGeometry(.05,.05,.03),eye,-.08,.03,.2),mesh(new THREE.BoxGeometry(.05,.05,.03),eye,.08,.03,.2));
  g.add(mesh(new THREE.BoxGeometry(.5,.6,.28),shirt,0,.92,0),head,u.legL,u.legR,u.armL,u.armR);
  const hair=mat(pick([0x2b1b12,0x111111,0x6b3f1d,0xc9a227,0x8b1a1a])),shoe=mat(0x15151c);
head.add(mesh(new THREE.SphereGeometry(.235,16,10,0,Math.PI*2,0,Math.PI*.42),hair,0,.02,-.01),mesh(new THREE.BoxGeometry(.4,.26,.12),hair,0,-.04,-.16));
g.add(mesh(new THREE.BoxGeometry(.52,.08,.3),mat(0x222222),0,.64,0));
u.legL.add(mesh(new THREE.BoxGeometry(.22,.1,.32),shoe,0,-.57,.05));u.legR.add(mesh(new THREE.BoxGeometry(.22,.1,.32),shoe,0,-.57,.05));
u.armL.add(mesh(new THREE.SphereGeometry(.08,10,8),sk,0,-.54,0));u.armR.add(mesh(new THREE.SphereGeometry(.08,10,8),sk,0,-.54,0));
const sh=mesh(new THREE.CircleGeometry(.32,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35}),0,.03,0);sh.rotation.x=-Math.PI/2;g.add(sh);
  if(me){const c=mesh(new THREE.ConeGeometry(.1,.22,8),bas(0xffd166),0,1.9,0);c.rotation.x=Math.PI;g.add(c);u.cone=c}
  g.userData=u;return g;
}
const ents=[];
function makeEnt(name,color,me){
  const m=makeChar(color,pick([0xf1c27d,0xc68642,0x8d5524,0xffdbac]),me);S.add(m);
  const lab=document.createElement('div');lab.className='lab';lab.innerHTML='<span class="bub"></span><b></b>';
  lab.querySelector('b').textContent=name;$('#labels').append(lab);
  const e={name,color,me,m,lab,bub:lab.querySelector('.bub'),gx:0,gz:0,x:0,z:0,tx:0,tz:0,path:[],goal:null,step:false,moving:false,sit:false,sp:0,fy:Math.PI,ph:Math.random()*6,bt:0};
  ents.push(e);return e;
}
const P=makeEnt('You',0x1d4ed8,true),friends=FRIENDS.map(f=>makeEnt(f[0],f[1],false));
const free=(x,z,e)=>inb(x,z)&&(!occ.has(key(x,z))||occ.get(key(x,z))===e);
function put(e,x,z){occ.set(key(x,z),e);e.gx=e.x=e.tx=x;e.gz=e.z=e.tz=z;e.sit=isSeat(x,z);e.sp=e.sit?1:0;e.m.position.set(x,fy(z),z);e.m.rotation.y=Math.PI}

function route(e,tx,tz){
  if(!free(tx,tz,e))return null;
  const sx0=e.step?e.tx:e.gx,sz0=e.step?e.tz:e.gz;
  if(sx0===tx&&sz0===tz)return[];
  const W=GX*2+1,id=(x,z)=>(z+GZ)*W+(x+GX),prev=new Map([[id(sx0,sz0),null]]),q=[[sx0,sz0]];
  while(q.length){
    const[x,z]=q.shift();if(x===tx&&z===tz)break;
    for(const[dx,dz]of D){
      const nx=x+dx,nz=z+dz;
      if(!inb(nx,nz)||prev.has(id(nx,nz))||!free(nx,nz,e))continue;
      if(isSeat(nx,nz)&&!(nx===tx&&nz===tz))continue;
      prev.set(id(nx,nz),[x,z]);q.push([nx,nz]);
    }
  }
  if(!prev.has(id(tx,tz)))return null;
  const path=[];let c=[tx,tz];
  while(c[0]!==sx0||c[1]!==sz0){path.unshift(c);c=prev.get(id(c[0],c[1]))}
  return path;
}
function walkTo(e,x,z){const p=route(e,x,z);if(!p)return false;e.path=p;e.goal=[x,z];return true}

/* ---------- input ---------- */
const stick={x:0,y:0},keys=new Set();
let lock=false,fresh=true,push=0,yaw=Math.PI,tilt=0,eyes=false,joyId=null,look=null;
function axis(){
  let x=stick.x,y=stick.y;
  keys.forEach(k=>{x+=KEYS[k][0];y+=KEYS[k][1]});
  const l=Math.hypot(x,y);return l>1?[x/l,y/l]:[x,y];
}
const keyName=ev=>ev.key.length===1?ev.key.toLowerCase():ev.key;
addEventListener('keydown',ev=>{
  if(ev.target.matches('input,select'))return;
  const k=keyName(ev);
  if(KEYS[k]){ev.preventDefault();keys.add(k)}
  else if(ev.key===' '){ev.preventDefault();standUp()}
});
addEventListener('keyup',ev=>keys.delete(keyName(ev)));
addEventListener('blur',()=>keys.clear());

const joy=$('#joy'),knob=$('#knob');
function joyMove(ev){
  const r=joy.getBoundingClientRect(),max=r.width/2-18;
  let dx=ev.clientX-r.left-r.width/2,dy=ev.clientY-r.top-r.height/2;
  const l=Math.hypot(dx,dy);if(l>max){dx*=max/l;dy*=max/l}
  knob.style.transform=`translate(${dx}px,${dy}px)`;
  const dead=l<max*.18;stick.x=dead?0:dx/max;stick.y=dead?0:dy/max;
}
function joyEnd(ev){if(ev.pointerId!==joyId)return;joyId=null;stick.x=stick.y=0;knob.style.transform=''}
joy.addEventListener('pointerdown',ev=>{ev.preventDefault();if(joyId!==null)return;joyId=ev.pointerId;joy.setPointerCapture(joyId);joyMove(ev)});
joy.addEventListener('pointermove',ev=>{if(ev.pointerId===joyId)joyMove(ev)});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>joy.addEventListener(t,joyEnd));

/* drag turns your head; a tap without dragging still walks there */
cv.addEventListener('pointerdown',ev=>{
  if(look)return;
  look={id:ev.pointerId,x:ev.clientX,y:ev.clientY,sx:ev.clientX,sy:ev.clientY,drag:false};cv.setPointerCapture(ev.pointerId);
});
cv.addEventListener('pointermove',ev=>{
  if(!look||ev.pointerId!==look.id)return;
  if(Math.hypot(ev.clientX-look.sx,ev.clientY-look.sy)>8)look.drag=true;
  if(look.drag){
    yaw-=(ev.clientX-look.x)*.006;
    tilt=clamp(tilt-(ev.clientY-look.y)*.004,eyes?-.9:-.4,eyes?.9:.45);
    if(P.sit)yaw=Math.PI+clamp(turn(yaw,Math.PI),-1.7,1.7);
  }
  look.x=ev.clientX;look.y=ev.clientY;
});
cv.addEventListener('pointerup',ev=>{if(!look||ev.pointerId!==look.id)return;if(!look.drag)tapAt(ev);look=null});
cv.addEventListener('pointercancel',()=>look=null);
$('#stand').onclick=standUp;
function faceScreen(){yaw=Math.atan2(-P.x,-10.7-P.z);tilt=clamp(Math.atan2(3.6-(fy(P.z)+1.37),Math.hypot(P.x,P.z+10.7)),-.4,.6)}
$('#view').onclick=()=>{
  eyes=!eyes;$('#view').textContent=eyes?'Behind view':'Eye view';
  const u=P.m.userData;u.head.visible=u.cone.visible=!eyes;
  tilt=0;if(eyes&&P.sit)faceScreen();
};

function tryMove(d){
  const x=P.gx+d[0],z=P.gz+d[1];
  if(!free(x,z,P)){say(occ.has(key(x,z))?'Someone is sitting there.':'That is a wall.');return}
  if(P.sit&&isSeat(x,z))return;
  P.path=[[x,z]];P.goal=null;
}
const walkable=(x,z)=>free(x,z,P)&&!isSeat(x,z);
/* smooth walking, relative to where you are looking */
function drive(e,dt){
  const[ax,ay]=axis();
  if(!ax&&!ay){lock=false;fresh=true;push=0;return}
  if(lock)return;
  e.path=[];e.goal=null;
  const s=Math.sin(yaw),c=Math.cos(yaw);
  let vx=-c*ax-s*ay,vz=s*ax-c*ay;
  if(Math.abs(vx)<Math.abs(vz)*.6)vx=0;else if(Math.abs(vz)<Math.abs(vx)*.6)vz=0; /* follow aisles and rows */
  const horiz=Math.abs(vx)>Math.abs(vz),d=horiz?[Math.sign(vx),0]:[0,Math.sign(vz)];
  if(e.sit){fresh=false;tryMove(d);return}
  const sp=3.4*dt,R=.22,sx=e.gx+d[0],sz=e.gz+d[1];
  const square=Math.max(Math.abs(vx),Math.abs(vz))>Math.hypot(vx,vz)*.9;
  const atSeat=isSeat(sx,sz)&&square&&Math.abs(horiz?e.z-e.gz:e.x-e.gx)<.3;
  const touching=atSeat&&!walkable(Math.round(e.x+d[0]*(R+sp)),Math.round(e.z+d[1]*(R+sp)));
  if(touching&&fresh&&free(sx,sz,e)){push+=dt;if(push>.3){e.path=[[sx,sz]];push=0;return}}else push=0;
  let hit=false;
  const mx=vx*sp,mz=vz*sp;
  if(mx){if(walkable(Math.round(e.x+mx+Math.sign(mx)*R),Math.round(e.z)))e.x+=mx;else hit=horiz}
  if(mz){if(walkable(Math.round(e.x),Math.round(e.z+mz+Math.sign(mz)*R)))e.z+=mz;else hit=hit||!horiz}
  if(hit&&!atSeat){ /* slide around the corner into a row */
    const k=horiz?'z':'x',o=horiz?'x':'z',ahead=Math.round(e[o]+d[horiz?0:1]*(R+sp));
    for(const n of[Math.floor(e[k]),Math.ceil(e[k])]){
      const gap=n-e[k];
      const open=horiz?walkable(ahead,n)&&walkable(Math.round(e.x),n):walkable(n,ahead)&&walkable(n,Math.round(e.z));
      if(open&&Math.abs(gap)>.01&&Math.abs(gap)<.85){e[k]+=Math.sign(gap)*Math.min(Math.abs(gap),sp*.8);break}
    }
  }
  const cx=Math.round(e.x),cz=Math.round(e.z);
  if(cx!==e.gx||cz!==e.gz){occ.delete(key(e.gx,e.gz));occ.set(key(cx,cz),e);e.gx=cx;e.gz=cz}
  e.moving=true;e.fy=Math.atan2(vx,vz);e.m.position.x=e.x;e.m.position.z=e.z;
}
function standUp(){
  if(!P.sit||P.step)return;
  for(const[dx,dz]of D){const x=P.gx+dx,z=P.gz+dz;if(!isSeat(x,z)&&free(x,z,P)){P.path=[[x,z]];P.goal=null;return}}
  say('No space to stand up here.');
}
const ray=new THREE.Raycaster(),nd=new THREE.Vector2();
function tapAt(ev){
  nd.set(ev.clientX/innerWidth*2-1,-(ev.clientY/innerHeight)*2+1);ray.setFromCamera(nd,cam);
  const found=ray.intersectObjects(floors.concat(seatMeshes),true)[0];if(!found)return;
  let o=found.object;while(o.parent&&!o.userData.cell)o=o.parent;
  const[x,z]=o.userData.cell||[Math.round(found.point.x),Math.round(found.point.z)];
  if(!inb(x,z))return;
  if(occ.has(key(x,z))&&occ.get(key(x,z))!==P){say('Someone is sitting there.');return}
  if(!walkTo(P,x,z))say('You can’t get there from here.');
}

/* ---------- ui ---------- */
let stT=0;
function status(){$('#status').textContent=''}
function say(msg){$('#status').textContent=msg;clearTimeout(stT);stT=setTimeout(status,2200)}
function bubble(e,t){e.bub.textContent=t;e.bub.style.display='block';clearTimeout(e.bt);e.bt=setTimeout(()=>e.bub.style.display='none',3800)}
const v3=new THREE.Vector3();
function proj(e,spawn){
  v3.set(e.x,(e.sit?1.7:1.95)+e.m.position.y,e.z).project(cam);
  const px=(v3.x*.5+.5)*innerWidth,py=(-v3.y*.5+.5)*innerHeight;
  if(spawn)return[px,py];
  e.lab.style.transform=`translate(${px}px,${py}px) translate(-50%,-100%)`;e.lab.style.display=v3.z<1&&!(eyes&&e.me)?'':'none';
}
EMOJI.forEach(em=>{
  const b=document.createElement('button');b.className='btn rx';b.textContent=em;b.setAttribute('aria-label','Send '+em);
  b.onclick=()=>{const[x,y]=eyes?[innerWidth/2,innerHeight*.6]:proj(P,1),s=document.createElement('span');s.className='fl';s.textContent=em;s.style.left=x+'px';s.style.top=y+'px';$('#labels').append(s);setTimeout(()=>s.remove(),1700)};
  $('#reacts').append(b);
});
$('#cf').onsubmit=ev=>{
  ev.preventDefault();const v=$('#msg').value.trim();if(!v)return;$('#msg').value='';bubble(P,v);if(eyes)say('You: '+v);
  send({t:'c',m:v});
};
MOVIES.forEach((m,i)=>$('#movie').append(new Option(m.t,i)));
const vid=document.createElement('video');
vid.setAttribute('playsinline','');vid.preload='auto';vid.volume=.8;
vid.style.cssText='position:fixed;left:-9999px;width:2px;height:2px';document.body.append(vid);
const vtex=new THREE.VideoTexture(vid);vtex.minFilter=THREE.LinearFilter;
let useVid=false,blobUrl='',curFile=null,triedData=false;
const dur=()=>useVid?(vid.duration||0):MOVIES[mi].d*60;
function setPlaying(p){
  if(useVid){if(p)vid.play().catch(()=>{playing=false;$('#play').textContent='Play';say('Press Play again to start the video.')});else vid.pause()}
  playing=p;$('#play').textContent=p?'Pause':'Play';dirty=true;
}
function fitScreen(){const ar=vid.videoWidth/vid.videoHeight;if(!ar)return;const k=16/9;scr.scale.set(ar>k?1:ar/k,ar>k?k/ar:1,1)}
function showSim(){useVid=false;vid.pause();scrMat.map=tex;scrMat.needsUpdate=true;scr.scale.set(1,1,1);lastSec=-1;dirty=true}
function showVid(){if(!vid.src)return;useVid=true;setPlaying(false);pos=vid.currentTime||0;scrMat.map=vtex;scrMat.needsUpdate=true;fitScreen();lastSec=-1}
$('#play').onclick=()=>{if(!playing&&dur()>0&&pos>=dur()-.1){pos=0;if(useVid)vid.currentTime=0}setPlaying(!playing);say(playing?'Movie started. Lights down!':'Movie paused.')};
$('#movie').onchange=e=>{
  if(e.target.value==='vid'){showVid();return}
  showSim();mi=+e.target.value;pos=0;setPlaying(false);
};
$('#up').onclick=()=>$('#file').click();
function loadFile(f){
  if(blobUrl)URL.revokeObjectURL(blobUrl);
  setPlaying(false);curFile=f;triedData=false;useVid=true;pos=0;lastSec=-1;
  blobUrl=URL.createObjectURL(f);vid.src=blobUrl;vid.load();
  scrMat.map=vtex;scrMat.needsUpdate=true;
  let o=$('#movie option[value="vid"]');if(!o){o=new Option('','vid');$('#movie').append(o)}
  o.textContent='Your video: '+f.name;$('#movie').value='vid';
  say('Video loaded. Press Play.');
}
$('#file').onchange=e=>{const f=e.target.files[0];if(f)loadFile(f);e.target.value=''};
vid.onresize=vid.onloadedmetadata=fitScreen;
vid.onerror=()=>{
  if(!useVid||!curFile)return;
  if(!triedData&&curFile.size<150*1024*1024){
    triedData=true;say('Trying another way to load the video…');
    const fr=new FileReader();fr.onload=()=>{vid.src=fr.result;vid.load()};fr.readAsDataURL(curFile);
  }else say('This video can’t play here. Try an MP4 (H.264) or WebM file.');
};
$('#seek').oninput=e=>{const d=dur();if(!d)return;pos=e.target.value/1000*d;if(useVid)vid.currentTime=pos;lastSec=-1;dirty=true};
$('#vol').oninput=e=>{vid.volume=e.target.value/100};

/* ---------- loop ---------- */
function update(e,dt,t){
  e.moving=false;
  if(e.me&&!e.step)drive(e,dt);
  if(!e.step&&e.path.length){
    const[nx,nz]=e.path[0];
    if(!free(nx,nz,e)){const p=e.goal?route(e,e.goal[0],e.goal[1]):null;e.path=p||[];if(!p)e.goal=null}
    else{
      e.path.shift();occ.delete(key(e.gx,e.gz));occ.set(key(nx,nz),e);
      e.tx=nx;e.tz=nz;e.step=true;e.sit=false;e.fy=Math.atan2(nx-e.gx,nz-e.gz);
      if(e.me)status();
    }
  }
  if(e.step){
    const dx=e.tx-e.x,dz=e.tz-e.z,dist=Math.hypot(dx,dz),sp=3.4*dt;
    if(dist<=sp){
      e.x=e.gx=e.tx;e.z=e.gz=e.tz;e.step=false;
      if(!e.path.length){e.goal=null;if(isSeat(e.gx,e.gz)){e.sit=true;e.fy=Math.PI;if(e.me){lock=true;yaw=Math.PI;tilt=0;if(eyes)faceScreen();status()}}}
    }else{e.x+=dx/dist*sp;e.z+=dz/dist*sp}
    e.m.position.x=e.x;e.m.position.z=e.z;
  }
  const u=e.m.userData;e.sp+=((e.sit?1:0)-e.sp)*Math.min(1,dt*8);
  const going=e.step||e.moving,w=going?Math.sin(t*10+e.ph)*.7:0;
  u.legL.rotation.x=w*(1-e.sp)-1.5*e.sp;u.legR.rotation.x=-w*(1-e.sp)-1.5*e.sp;
  u.armL.rotation.x=-w*(1-e.sp)-.6*e.sp;u.armR.rotation.x=w*(1-e.sp)-.6*e.sp;
  e.m.position.y=fy(e.z)-.1*e.sp+(going?Math.abs(Math.sin(t*10+e.ph))*.05:0);
  const df=((e.fy-e.m.rotation.y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  e.m.rotation.y+=df*Math.min(1,dt*10);
  if(e.me){ /* head follows your view, body catches up when you stand still */
    const rel=turn(yaw,e.m.rotation.y),still=!going&&!e.sit;
    if(still&&Math.abs(rel)>1.15)e.fy=yaw;
    const want=going&&Math.abs(rel)>2.3?0:clamp(rel,-1.7,1.7),q=Math.min(1,dt*14);
    u.head.rotation.y+=(want-u.head.rotation.y)*q;u.head.rotation.x+=(-tilt*.8-u.head.rotation.x)*q;
  }
  if(u.cone)u.cone.position.y=1.9+Math.sin(t*3)*.06;
}
const clock=new THREE.Clock();let lastSec=-1,camInit=false;
const camTarget=new THREE.Vector3(),lookAt=new THREE.Vector3();
function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(clock.getDelta(),.1),t=clock.elapsedTime;
  if(useVid){pos=vid.currentTime||0;if(vid.readyState>=2)vtex.needsUpdate=true;if(playing&&vid.ended){setPlaying(false);say('The movie has ended.')}}
  else if(playing){pos+=dt;const total=MOVIES[mi].d*60;if(pos>=total){pos=total;setPlaying(false);say('The movie has ended.')}}
  ents.forEach(e=>update(e,dt,t));
  const k=Math.min(1,dt*3);
  amb.intensity+=((playing?.3:.9)-amb.intensity)*k;lamp.intensity+=((playing?.15:.8)-lamp.intensity)*k;glow.intensity+=((playing?1.3:0)-glow.intensity)*k;beam.material.opacity+=((playing?.07:0)-beam.material.opacity)*k;
  if(!useVid&&(playing||dirty))drawScreen(t);dirty=false;
  const sec=Math.floor(pos);if(sec!==lastSec){lastSec=sec;$('#time').textContent=fmt(pos)+' / '+fmt(dur());if(document.activeElement!==$('#seek'))$('#seek').value=dur()?pos/dur()*1000:0}
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  if(eyes){
    cam.position.set(P.x+dx*.2,P.m.position.y+1.47,P.z+dz*.2);
    lookAt.set(cam.position.x+dx*Math.cos(tilt),cam.position.y+Math.sin(tilt),cam.position.z+dz*Math.cos(tilt));
  }else{
    const py=P.m.position.y+1.4,bx=clamp(P.x-dx*6,-9.4,9.4),bz=clamp(P.z-dz*6,-7.6,10.7);
    camTarget.set(bx,clamp(py+2.5-tilt*3,fy(bz)+.9,9.6),bz);
    if(!camInit){cam.position.copy(camTarget);camInit=true}else cam.position.lerp(camTarget,Math.min(1,dt*9));
    lookAt.set(P.x+dx*4,py+tilt*6,P.z+dz*4);
  }
  cam.lookAt(lookAt);cam.updateMatrixWorld();
  ents.forEach(e=>proj(e));
  R.render(S,cam);
}

/* ---------- start ---------- */
put(P,(Math.random()*13|0)-6,6);yaw=Math.PI;P.m.rotation.y=P.fy=yaw;
[...SEATS].sort(()=>Math.random()-.5).slice(0,friends.length).forEach(([x,z],i)=>put(friends[i],x,z));
status();say('Drag the screen to turn your head.');loop();
