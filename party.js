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
/* real friends: host keeps the room, guests connect to it */
const rules={chars:true,fun:true,chat:true};
document.querySelectorAll('[data-r]').forEach(x=>x.onchange=()=>rules[x.dataset.r]=x.checked);
function applyRules(r){Object.assign(rules,r);['#pop','#grav','#disco'].forEach(i=>$(i).disabled=!rules.fun);document.querySelectorAll('#cf input,#cf button,#reacts button').forEach(x=>x.disabled=!rules.chat)}
let peer,host=false,hostConn,name='';
const conns=new Map(),calls=new Map(),others=new Map(),COL=[0xc2410c,0x0f766e,0x6d28d9,0xbe185d,0x4d7c0f,0x0e7490];
send=m=>{m.id=host?'host':peer&&peer.id;(host?[...conns.values()]:hostConn?[hostConn]:[]).forEach(c=>c.open&&c.send(m))};
function drop(id){const e=others.get(id);if(!e)return;S.remove(e.m);e.lab.remove();if(e.img)e.img.remove();ents.splice(ents.indexOf(e),1);friends.splice(friends.indexOf(e),1);if(occ.get(key(e.gx,e.gz))===e)occ.delete(key(e.gx,e.gz));others.delete(id)}
function on(m){
  let e=others.get(m.id);
  if(m.t==='s'){
    if(!e){e=makeEnt(String(m.n).slice(0,16),COL[others.size%6],false);e.pid=m.id;e.x=e.gx=+m.x;e.z=e.gz=+m.z;others.set(m.id,e);friends.push(e);say(e.name+' joined')}
    e.look=String(m.c||'');e.rx=+m.x;e.rz=+m.z;e.fy=+m.r;e.sit=!!m.sit;
  }else if(m.t==='bye')drop(m.id);
  else if(m.t==='fx'){gOn=!!m.g;party=!!m.d;toggle('#grav',gOn);toggle('#disco',party)}
  else if(m.t==='set'&&!host)applyRules(m.s);
  else if(m.t==='pong')lag=(performance.now()-m.s)/2000;
  else if(m.t==='off'&&!host){vid.srcObject=null;$('#time').hidden=false;if(!vid.src)showSim()}
  else if(m.t==='v'&&!host){
    if(vid.srcObject){playing=m.p;$('#play').textContent=m.p?'Pause':'Play';if(m.p&&vid.paused)vid.play().catch(()=>$('#tap').hidden=false);return}
    if(!useVid||!vid.duration){playing=false;if(m.d)say('Tap Choose video and pick the same file as the host.');return}
    if(m.d&&Math.abs(vid.duration-m.d)>2){playing=false;vid.pause();say('Different video. Choose the same file as the host.');return}
    playing=m.p;$('#play').textContent=m.p?'Pause':'Play';
    const at=m.at+(m.p?lag:0),off=at-vid.currentTime;vid.playbackRate=1;
    if(!vid.seeking){if(Math.abs(off)>(m.p?1.2:.2))vid.currentTime=at;else if(m.p&&Math.abs(off)>.15)vid.playbackRate=off>0?1.06:.94}
    if(!m.p)vid.pause();else if(vid.paused)vid.play().catch(()=>$('#tap').hidden=false);
  }else if(e&&m.t==='c')bubble(e,String(m.m).slice(0,120));
  else if(e&&m.t==='pop')toss(e,m.to===peer.id||(m.to==='host'&&host)?P:others.get(m.to));
  else if(e&&m.t==='r'&&EMOJI.includes(m.em)){const[x,y]=proj(e,1),f=document.createElement('span');f.className='fl';f.textContent=m.em;f.style.left=x+'px';f.style.top=y+'px';$('#labels').append(f);setTimeout(()=>f.remove(),1700)}
}
[...document.querySelectorAll('#reacts button')].forEach(b=>b.addEventListener('click',()=>send({t:'r',em:b.textContent})));
/* live stream: the friend needs no file. 480p, capped bitrate, 2 second buffer */
let live=true,stage='';
function tune(call){const pc=call.peerConnection;if(pc)pc.getSenders().forEach(x=>{if(!x.track||x.track.kind!=='video')return;const p=x.getParameters();if(!p.encodings||!p.encodings.length)return;
  Object.assign(p.encodings[0],{maxBitrate:1200000,maxFramerate:30,scaleResolutionDownBy:Math.max(1,(vid.videoHeight||480)/480)});p.degradationPreference='maintain-framerate';x.setParameters(p).catch(()=>{})})}
function share(){
  if(!host||!live||!useVid||vid.paused||!conns.size)return;
  const get=vid.captureStream||vid.mozCaptureStream;
  if(!get){say('This browser can’t stream. Friends must choose the same file.');return}
  const st=get.call(vid);
  if(!st.getTracks().length){setTimeout(share,500);return} /* not ready yet */
  conns.forEach((c,id)=>{const old=calls.get(id);if(old&&old.src===vid.src)return;if(old)old.call.close();
    const call=peer.call(id,st);calls.set(id,{src:vid.src,call});[1500,5000].forEach(ms=>setTimeout(()=>tune(call),ms))});
}
vid.addEventListener('playing',()=>setTimeout(share,300));
$('#live').onclick=()=>{live=!live;$('#live').textContent='Live stream: '+(live?'on':'off');
  if(live)share();else{calls.forEach(v=>v.call.close());calls.clear();send({t:'off'})}};
$('#tap').onclick=()=>{vid.play();$('#tap').hidden=true};
setInterval(()=>{if(!peer)return;P.look=host||rules.chars?$('#look').value:'';send({t:'s',n:name,c:P.look,x:P.x,z:P.z,r:P.m.rotation.y,sit:P.sit});},100);
const tick=()=>{if(host)send({t:'set',s:rules});if(host)send({t:'v',p:playing,at:vid.currentTime||0,d:useVid?vid.duration||0:0})};
let lag=0;setInterval(tick,500);['play','pause','seeked'].forEach(n=>vid.addEventListener(n,()=>setTimeout(tick,0)));
setInterval(()=>{if(!host)send({t:'ping',s:performance.now()})},3000);
/* full screen: plain video, no 3D work, smoothest on weak phones */
const small=vid.style.cssText;
$('#big').onclick=()=>{if(!useVid){say('Choose a video first.');return}vid.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:10';$('#shut').hidden=false};
$('#shut').onclick=()=>{vid.style.cssText=small;$('#shut').hidden=true};
vid.onclick=()=>{if(host)$('#play').click()};
$('#code').value=location.hash.slice(1);
$('#lf').onsubmit=ev=>{
  ev.preventDefault();name=$('#nm').value.trim();if(!name)return;
  try{au=new(window.AudioContext||window.webkitAudioContext)()}catch(x){}
  if(!window.Peer){$('#err').textContent='Online rooms could not load. Open the hosted link in your browser.';return}
  let code=$('#code').value.trim().toUpperCase();host=!code;
  if(host)code=Math.random().toString(36).slice(2,8).toUpperCase();
  $('#err').textContent='Connecting…';
  const enter=()=>{$('#login').hidden=true;const b=$('#invite');b.hidden=false;b.textContent='Invite: '+code;
    b.onclick=async()=>{const web=/^https?:/.test(location.protocol),link=web?location.href.split('#')[0]+'#'+code:'',text='Join my movie room. Code: '+code;
      try{if(navigator.share)await navigator.share(web?{text,url:link}:{text});else{await navigator.clipboard.writeText(link||code);say('Copied')}}
      catch(x){if(x.name!=='AbortError')prompt('Copy this and send it to friends',link||code)}}};
  if(peer){peer.destroy();peer=null}
  clearTimeout(window.jt);window.jt=setTimeout(()=>{if(!$('#login').hidden&&peer){peer.destroy();peer=null;$('#err').textContent=stage==='server'?'Can’t reach the connection service. Turn off VPN or ad blocker and try again.':'Can’t reach the host. Keep the host’s cinema open on screen. On different networks, add the relay in config.js.'}},20000);
  const relay=window.RELAY||[],opts=relay.length?{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},...relay]}}:undefined;
  stage='server';peer=host?new Peer('gcinema-'+code,opts):new Peer(opts);
  peer.on('call',call=>{call.answer();call.on('stream',st=>{
    try{call.peerConnection.getReceivers().forEach(r=>{if('jitterBufferTarget'in r)r.jitterBufferTarget=2000;else r.playoutDelayHint=2})}catch(x){}
    if(vid.srcObject!==st)vid.srcObject=st;useVid=true;scrMat.map=vtex;scrMat.needsUpdate=true;$('#time').hidden=true;vid.play().catch(()=>$('#tap').hidden=false)})});
  peer.on('error',x=>{$('#err').textContent=x.type==='peer-unavailable'?'No room with that code. Check it with your host.':'Connection problem ('+x.type+'). Open the https link in Chrome or Safari, not inside another app.';if(!$('#login').hidden){peer.destroy();peer=null}});
  const p=peer,again=()=>setTimeout(()=>{if(!p.destroyed&&p.disconnected)p.reconnect()},1000);
  p.on('disconnected',again);document.addEventListener('visibilitychange',()=>{if(!document.hidden)again()});
  let joined=false;
  peer.on('open',()=>{
    if(joined)return;joined=true;
    if(host){$('#room').hidden=false;$('#live').hidden=false;enter();navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{});return}
    stage='host';
    $('#seek').disabled=true;$('#play').hidden=true;
    hostConn=peer.connect('gcinema-'+code,{reliable:true});
    hostConn.on('open',enter);hostConn.on('data',on);
    hostConn.on('close',()=>say('The host left the room.'));
  });
  peer.on('connection',c=>{
    c.on('open',()=>{conns.set(c.peer,c);setTimeout(share,500)});
    c.on('data',m=>{if(m.t==='ping'){c.send({t:'pong',s:m.s});return}
      if(['set','v'].includes(m.t)||(!rules.fun&&['pop','fx'].includes(m.t))||(!rules.chat&&['c','r'].includes(m.t)))return;if(!rules.chars)m.c='';m.id=c.peer;on(m);conns.forEach(o=>o!==c&&o.open&&o.send(m))});
    c.on('close',()=>{conns.delete(c.peer);calls.delete(c.peer);drop(c.peer);send0({t:'bye',id:c.peer})});
  });
};
function send0(m){conns.forEach(c=>c.open&&c.send(m))}
/* smooth friends' walking */
(function walk(){requestAnimationFrame(walk);others.forEach(e=>{
  const dx=e.rx-e.x,dz=e.rz-e.z;e.x+=dx*.25;e.z+=dz*.25;e.m.position.x=e.x;e.m.position.z=e.z;e.walk=Math.hypot(dx,dz)>.03;
  const cx=Math.round(e.x),cz=Math.round(e.z);
  if(cx!==e.gx||cz!==e.gz){if(occ.get(key(e.gx,e.gz))===e)occ.delete(key(e.gx,e.gz));e.gx=cx;e.gz=cz;if(!occ.has(key(cx,cz)))occ.set(key(cx,cz),e)}
})})();
})();
