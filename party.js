(()=>{
let au,G=0,gOn=false,party=false,beat=0,frame=0,last=0,me=0,them=0;
function beep(f,d,type,v,to){if(!au)return;const o=au.createOscillator(),g=au.createGain(),n=au.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(au.destination);o.start(n);o.stop(n+d)}
/* popcorn war */
const kG=new THREE.IcosahedronGeometry(.08,0),kM=[bas(0xfff1b8),bas(0xffd166),bas(0xffffff)],ks=[],rnd=()=>(Math.random()-.5)*1.8;
function toss(from,to){
  const a=from.m.position,o=new THREE.Vector3(a.x,a.y+1.35,a.z),T=.6;
  const d=to?new THREE.Vector3(to.m.position.x,to.m.position.y+1.2,to.m.position.z).sub(o):new THREE.Vector3(Math.sin(yaw),tilt,Math.cos(yaw)).multiplyScalar(6);
  d.divideScalar(T);d.y+=4.5*T*(1-G);
  for(let i=0;i<14&&ks.length<220;i++){const m=mesh(kG,pick(kM),o.x,o.y,o.z);S.add(m);ks.push({m,from,life:5,v:new THREE.Vector3(d.x+rnd(),d.y+rnd(),d.z+rnd())})}
  beep(500,.09,'square',.08,120);
}
function throwMine(){
  let best=null,score=99;
  friends.forEach(f=>{const x=f.x-P.x,z=f.z-P.z,n=Math.hypot(x,z),a=Math.abs(turn(Math.atan2(x,z),yaw));if(a<.6&&n<15&&n+a*6<score){score=n+a*6;best=f}});
  toss(P,best);send({t:'pop',to:best?best.pid:null});
}
/* disco */
const ball=mesh(new THREE.IcosahedronGeometry(.7,1),new THREE.MeshStandardMaterial({color:0xdde6ff,metalness:.6,roughness:.2,flatShading:true,emissive:0x444466}),0,11,-1);
const spots=[0xff2d75,0x22d3ee,0xa3ff12].map(c=>{const l=new THREE.PointLight(c,0,16);S.add(l);return l});S.add(ball);
setInterval(()=>{if(!party||(playing&&useVid))return;beat++;beat%2?beep(5000,.04,'square',.02,3000):beep(150,.18,'sine',.3,40);if(beat%4===3)beep(pick([220,262,330,392]),.2,'sawtooth',.05,220)},240);
function toggle(id,on){$(id).setAttribute('aria-pressed',on)}
$('#pop').onclick=throwMine;
$('#grav').onclick=()=>{gOn=!gOn;toggle('#grav',gOn);send({t:'fx',g:gOn,d:party});say(gOn?'Gravity is off. Hold your snacks!':'Gravity is back.');beep(gOn?200:800,.5,'sine',.2,gOn?800:200)};
$('#disco').onclick=()=>{party=!party;toggle('#disco',party);send({t:'fx',g:gOn,d:party});say(party?'Dance party!':'Back to the movie.')};
addEventListener('keydown',e=>{if(e.target.matches('input,select')||e.repeat)return;const b={p:'#pop',g:'#grav',f:'#disco'}[e.key.toLowerCase()];if(b)$(b).click()});
/* screen colour spills into the room */
const ac=document.createElement('canvas');ac.width=ac.height=4;const a2=ac.getContext('2d'),tint=new THREE.Color(0x9b7bff);
const draw=R.render.bind(R);
let drawn=0;
R.render=(scene,c)=>{
  if(vid.style.zIndex==='10'||(playing&&clock.elapsedTime-drawn<.03))return;drawn=clock.elapsedTime;
  const t=clock.elapsedTime,dt=Math.min(t-last,.05);last=t;
  G+=((gOn?1:0)-G)*Math.min(1,dt*2);
  ents.forEach(e=>{
    const u=e.m.userData,w=t*8+e.ph;
    if(e.pid&&e.walk&&!e.sit){u.legL.rotation.x=Math.sin(w)*.7;u.legR.rotation.x=-Math.sin(w)*.7}
    e.m.position.y+=G*(1.3+Math.sin(t*1.3+e.ph)*.5)+(party?Math.abs(Math.sin(w))*.25:0);
    e.m.rotation.z=G*Math.sin(t*.8+e.ph)*.5;
    u.armL.rotation.z=party?Math.sin(w/2)*.5:-G;u.armR.rotation.z=party?Math.sin(w/2)*.5:G;
    if(party){u.armL.rotation.x=-2.7+Math.sin(w)*.5;u.armR.rotation.x=-2.7-Math.sin(w)*.5}
  });
  seatMeshes.forEach((s,i)=>s.position.y=fy(s.position.z)+G*(.35+Math.sin(t+i)*.25));
  ball.position.y+=((party?8:11)-ball.position.y)*Math.min(1,dt*3);ball.rotation.y=t;
  spots.forEach((l,i)=>{const a=t*2+i*2.09;l.position.set(Math.sin(a)*6,6,Math.cos(a)*6-1);l.intensity=party?1.8:0});
  for(let i=ks.length-1;i>=0;i--){
    const k=ks[i],p=k.m.position;k.life-=dt;k.v.y-=9*(1-G)*dt;p.addScaledVector(k.v,dt);k.m.rotation.x+=dt*k.v.length();
    const floor=fy(p.z)+.07;if(p.y<floor){p.y=floor;k.v.set(0,0,0)}
    if(k.v.lengthSq()>4)for(const e of ents){
      const q=e.m.position;
      if(e===k.from||(e!==P&&k.from!==P)||Math.hypot(p.x-q.x,p.z-q.z)>.45||Math.abs(p.y-q.y-1.1)>.55)continue;
      k.life=0;
      if(t-(e.hit||0)>1.5){e.hit=t;
        if(e===P){them++;say('Popcorn to the face!')}else{me++;bubble(e,'Hey!!');}
        $('#score').textContent='Popcorn hits: you '+me+', friends '+them;}
      break;
    }
    if(k.life<=0){S.remove(k.m);ks.splice(i,1)}
  }
  if(playing&&frame++%8===0)try{a2.drawImage(useVid?vid:sc,0,0,4,4);const d=a2.getImageData(0,0,4,4).data;let r=0,g=0,b=0;for(let i=0;i<64;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}tint.setRGB(r/4080,g/4080,b/4080).offsetHSL(0,.2,.15)}catch(e){}
  glow.color.lerp(tint,.1);
  const y=c.position.y;c.position.y=Math.min(9.7,y+G*1.2);c.updateMatrixWorld();
  ents.forEach(e=>proj(e));draw(scene,c);c.position.y=y;
};
/* rooms and streaming go through the server: nothing is peer-to-peer */
window.isHost=()=>host;window.clockOffset=()=>offset;
let host=false,ws,myId='',name='',code='',hostKey='',offset=0,state=null,hls=null,mediaUrl='';
const others=new Map(),COL=[0xc2410c,0x0f766e,0x6d28d9,0xbe185d,0x4d7c0f,0x0e7490];
const rules={chars:true,fun:true,chat:true};
document.querySelectorAll('[data-r]').forEach(x=>x.onchange=()=>{rules[x.dataset.r]=x.checked;pulse()});
function applyRules(r){Object.assign(rules,r);['#pop','#grav','#disco'].forEach(i=>$(i).disabled=!rules.fun);document.querySelectorAll('#cf input,#cf button,#reacts button').forEach(x=>x.disabled=!rules.chat)}
send=m=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(m))};
function drop(id){const e=others.get(id);if(!e)return;S.remove(e.m);e.lab.remove();if(e.img)e.img.remove();ents.splice(ents.indexOf(e),1);friends.splice(friends.indexOf(e),1);if(occ.get(key(e.gx,e.gz))===e)occ.delete(key(e.gx,e.gz));others.delete(id)}
function enter(){
  $('#login').hidden=true;const b=$('#invite');b.hidden=false;b.textContent='Invite: '+code;
  b.onclick=async()=>{const url=location.origin+'/#'+code;
    try{if(navigator.share)await navigator.share({text:'Join my movie room. Code: '+code,url});else{await navigator.clipboard.writeText(url);say('Copied')}}
    catch(x){if(x.name!=='AbortError')prompt('Copy this and send it to friends',url)}};
  if(host){$('#pasteF').hidden=false;$('#room').hidden=false;navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}
  else{$('#up').hidden=true;$('#play').hidden=true;$('#seek').disabled=true}
}
function watch(url){ if(window.ytOn&&ytOn())ytClose(); /* viewers buffer about 30 seconds of small chunks; nothing is saved */
  if(url===mediaUrl)return;mediaUrl=url;if(hls)hls.destroy();hls=null;
  if(window.Hls&&Hls.isSupported()){hls=new Hls({maxBufferLength:30,maxMaxBufferLength:60,backBufferLength:30});hls.loadSource(url);hls.attachMedia(vid);
    hls.on(Hls.Events.ERROR,(_,d)=>{if(!d.fatal)return;if(d.type==='mediaError')hls.recoverMediaError();else setTimeout(()=>hls&&hls.startLoad(),2000)})}
  else vid.src=url;
  useVid=true;curFile=null;scrMat.map=vtex;scrMat.needsUpdate=true;lastSec=-1;say('Movie ready.');
}
function follow(){ /* keep viewers on the host's timestamp */
  if(host||!state||!useVid||vid.readyState<1||vid.seeking||(state.p&&!vid.paused&&vid.readyState<3))return;
  const at=state.at+(state.p?(Date.now()+offset-state.ts)/1000:0),off=at-vid.currentTime;
  playing=state.p;$('#play').textContent=state.p?'Pause':'Play';vid.playbackRate=1;
  if(Math.abs(off)>(state.p?1.5:.3))vid.currentTime=at;else if(state.p&&Math.abs(off)>.2)vid.playbackRate=off>0?1.05:.95;
  if(!state.p)vid.pause();else if(vid.paused&&at<vid.duration)vid.play().catch(()=>$('#tap').hidden=false);
}
function on(m){
  let e=others.get(m.id);
  if(m.t==='hello'){myId=m.id;enter()}
  else if(m.t==='noroom'){code='';$('#login').hidden=false;$('#err').textContent='No room with that code. Check it with your host.'}
  else if(m.t==='pong')offset=m.now-(m.s+Date.now())/2;
  else if(m.t==='s'){
    if(!e){e=makeEnt(String(m.n).slice(0,16),COL[others.size%6],false);e.pid=m.id;e.x=e.gx=+m.x;e.z=e.gz=+m.z;others.set(m.id,e);friends.push(e);say(e.name+' joined')}
    e.look=String(m.c||'');e.rx=+m.x;e.rz=+m.z;e.fy=+m.r;e.sit=!!m.sit;
  }else if(m.t==='bye')drop(m.id);
  else if(m.t==='fx'){gOn=!!m.g;party=!!m.d;toggle('#grav',gOn);toggle('#disco',party)}
  else if(m.t==='status')say(m.m);
  else if(m.t==='set'&&!host)applyRules(m.s);
  else if(m.t==='media'&&!host)watch(m.url);
  else if(m.t==='yt'&&!host)ytPlay(m.vid);
  else if(m.t==='v'&&!host){state=m;if(window.ytOn&&ytOn())ytSync(m);else follow()}
  else if(e&&m.t==='c')bubble(e,String(m.m).slice(0,120));
  else if(e&&m.t==='pop')toss(e,m.to===myId?P:others.get(m.to));
  else if(e&&m.t==='r'&&EMOJI.includes(m.em)){const[x,y]=proj(e,1),f=document.createElement('span');f.className='fl';f.textContent=m.em;f.style.left=x+'px';f.style.top=y+'px';$('#labels').append(f);setTimeout(()=>f.remove(),1700)}
}
function connect(){
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?room='+code+(host?'&host=1&key='+hostKey:''));
  ws.onopen=()=>send({t:'ping',s:Date.now()});ws.onmessage=e=>on(JSON.parse(e.data));
  ws.onclose=()=>{if(!code)return;others.forEach((_,id)=>drop(id));say('Reconnecting…');setTimeout(connect,2000)};
}
function upload(f){
  const x=new XMLHttpRequest();x.open('POST','/upload?room='+code+'&key='+hostKey);
  x.upload.onprogress=e=>say('Uploading for friends: '+Math.round(e.loaded/e.total*100)+'%');
  x.onload=()=>say(x.status===200?'Friends can watch now.':x.responseText||'Upload failed.');
  x.onerror=()=>say('Upload failed. Choose the video again.');x.send(f);
}
/* the host plays the local file (no server data used) and uploads it for viewers */
$('#file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&host){loadFile(f);upload(f)}};
const pulse=()=>{if(!host)return;if(!(window.ytOn&&ytOn()))send({t:'v',p:playing,at:vid.currentTime||0});send({t:'set',s:rules})};
setInterval(pulse,2000);['play','pause','seeked'].forEach(n=>vid.addEventListener(n,()=>setTimeout(pulse,0)));
setInterval(follow,500);setInterval(()=>send({t:'ping',s:Date.now()}),5000);
setInterval(()=>{if(!myId||!code)return;P.look=host||rules.chars?$('#look').value:'';send({t:'s',n:name,c:P.look,x:P.x,z:P.z,r:P.m.rotation.y,sit:P.sit})},150);
[...document.querySelectorAll('#reacts button')].forEach(b=>b.addEventListener('click',()=>send({t:'r',em:b.textContent})));
$('#tap').onclick=()=>{vid.play();$('#tap').hidden=true};
const small=vid.style.cssText;
$('#big').onclick=()=>{if(!useVid){say('No video yet.');return}vid.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:10';$('#shut').hidden=false};
$('#shut').onclick=()=>{vid.style.cssText=small;$('#shut').hidden=true};
vid.onclick=()=>{if(host)$('#play').click()};
$('#code').value=location.hash.slice(1);
$('#lf').onsubmit=ev=>{
  ev.preventDefault();name=$('#nm').value.trim();if(!name)return;
  try{au=new(window.AudioContext||window.webkitAudioContext)()}catch(x){}
  code=$('#code').value.trim().toUpperCase();host=!code;
  if(host){code=Math.random().toString(36).slice(2,8).toUpperCase().padEnd(6,'X');hostKey=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')}
  $('#err').textContent='Connecting…';if(ws){ws.onclose=null;ws.close()}connect();
};
/* smooth friends' walking */
(function walk(){requestAnimationFrame(walk);others.forEach(e=>{
  const dx=e.rx-e.x,dz=e.rz-e.z;e.x+=dx*.25;e.z+=dz*.25;e.m.position.x=e.x;e.m.position.z=e.z;e.walk=Math.hypot(dx,dz)>.03;
  const cx=Math.round(e.x),cz=Math.round(e.z);
  if(cx!==e.gx||cz!==e.gz){if(occ.get(key(e.gx,e.gz))===e)occ.delete(key(e.gx,e.gz));e.gx=cx;e.gz=cz;if(!occ.has(key(cx,cz)))occ.set(key(cx,cz),e)}
})})();
})();
