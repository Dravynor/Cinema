/* paste a link (YouTube or a direct video file): the host's player is the clock, viewers follow it */
(()=>{
let pl=null,src='',last=null,apiReady=null;
const ytIdOf=u=>{const m=/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u);return m?m[1]:''};
const isLink=u=>/^https?:\/\/\S+$/i.test(u);
const loadApi=()=>(window.YT&&YT.Player)?Promise.resolve():apiReady||(apiReady=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{apiReady=null;no()};window.onYouTubeIframeAPIReady=ok;document.head.append(s)}));
const box=$('#yt'),stage=$('#ytbox');
function fail(msg){close();say(msg)}
function close(){if(pl)pl.destroy();pl=null;src='';last=null;box.hidden=true;box.style.display='none';stage.textContent=''}
/* one small interface for both kinds of player */
function fileAdapter(url){
  const v=document.createElement('video');v.controls=true;v.autoplay=isHost(); /* starts as soon as the host pastes */
  v.playsInline=true;v.preload='auto';v.style.cssText='width:100%;height:100%;object-fit:contain';
  let hls=null;const bad=()=>{if(src===url)fail('This link can’t play here. It may not be a direct video, or the site blocks other websites.')};
  if(/\.m3u8(\?|#|$)/i.test(url)&&window.Hls&&Hls.isSupported()){hls=new Hls();hls.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)bad()});hls.loadSource(url);hls.attachMedia(v)}
  else{v.src=url;v.onerror=bad}
  stage.append(v);
  return{ready:()=>v.readyState>=1,busy:()=>v.seeking||(!v.paused&&v.readyState<3),time:()=>v.currentTime,playing:()=>!v.paused&&!v.ended,
    seek:t=>v.currentTime=t,rate:r=>v.playbackRate=r,pause:()=>v.pause(),
    play:()=>{if(v.paused&&!v.ended)v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})},
    destroy:()=>{v.onerror=null;if(hls)hls.destroy();v.removeAttribute('src');v.load();v.remove()}};
}
async function ytAdapter(id){
  const d=document.createElement('div');stage.append(d);
  await loadApi();if(src!==id)return null;
  let ready=false;const p=new YT.Player(d,{width:'100%',height:'100%',videoId:id,playerVars:{playsinline:1,rel:0,autoplay:isHost()?1:0},
    events:{onReady:()=>ready=true,onError:e=>fail(e.data===101||e.data===150?'The owner doesn’t allow this video to play outside YouTube.':'This YouTube video can’t play here.')}});
  return{ready:()=>ready,busy:()=>false,time:()=>p.getCurrentTime(),playing:()=>p.getPlayerState()===1,
    seek:t=>p.seekTo(t,true),rate:()=>{},play:()=>p.playVideo(),pause:()=>p.pauseVideo(),destroy:()=>{try{p.destroy()}catch(e){}}};
}
window.ytOn=()=>!!src;
window.ytClose=close;
window.ytOpen=async s=>{ /* s is a YouTube id or a full video link */
  box.hidden=false;box.style.display='flex';
  if(src===s)return;
  if(pl)pl.destroy();pl=null;src=s;stage.textContent='';
  try{const a=isLink(s)?fileAdapter(s):await ytAdapter(s);if(a&&src===s)pl=a;else if(a)a.destroy()}
  catch(e){fail('Can’t load YouTube. Check your connection.')}
};
window.ytPlay=s=>s?ytOpen(s):close();
window.ytSync=m=>{last=m||last;sync()};
function sync(){
  if(!pl||!last||!pl.ready()||pl.busy())return;
  const m=last,at=m.at+(m.p?(Date.now()+clockOffset()-m.ts)/1000:0),off=at-pl.time();
  pl.rate(1);
  if(Math.abs(off)>(m.p?1.5:.5))pl.seek(at);else if(m.p&&Math.abs(off)>.3)pl.rate(off>0?1.05:.95);
  if(m.p)pl.play();else pl.pause();
}
setInterval(()=>{if(!src||!pl||!pl.ready())return;if(isHost())send({t:'v',p:pl.playing(),at:pl.time()});else sync()},1000);
$('#pasteF').onsubmit=e=>{e.preventDefault();const u=$('#pasteU').value.trim(),s=ytIdOf(u)||(isLink(u)?u:'');
  if(!s){say('Paste a full link that starts with https://');return}
  if(isLink(s)&&location.protocol==='https:'&&/^http:/i.test(s)){say('That link starts with http. Only https video links can play here.');return}
  $('#pasteU').value='';vid.pause();playing=false;send({t:'yt',vid:s});ytOpen(s)};
$('#ytx').onclick=()=>{if(isHost())send({t:'yt',vid:''});else say('You left the screening.');close()};
})();
