// The Grand Cinema server: website, rooms, host-only upload and chunked (HLS) streaming
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto'),{spawn}=require('child_process');
const FF=process.env.FFMPEG||require('ffmpeg-static'),MEDIA=path.join(os.tmpdir(),'cinema'),ABR=process.env.ABR==='1',MAX=(+process.env.MAX_MB||1500)*1e6;
fs.rmSync(MEDIA,{recursive:true,force:true});
const rooms=new Map(),rm=d=>d&&fs.rm(d,{recursive:true,force:true},()=>{});
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gif:'image/gif',m3u8:'application/vnd.apple.mpegurl',ts:'video/mp2t'};
const text=(res,code,msg)=>{res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8'});res.end(msg)};

function file(req,res,f,cache){ // supports HTTP range requests
  fs.stat(f,(e,s)=>{const type=TYPES[path.extname(f).slice(1)];if(e||!s.isFile()||!type)return text(res,404,'Not found');
    const h={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':cache};let a=0,b=s.size-1,code=200;
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
    if(m&&(m[1]||m[2])){if(m[1]){a=+m[1];if(m[2])b=Math.min(+m[2],b)}else a=Math.max(0,s.size-m[2]);
      if(a>b){res.writeHead(416,{'Content-Range':'bytes */'+s.size});return res.end()}code=206;h['Content-Range']=`bytes ${a}-${b}/${s.size}`}
    h['Content-Length']=b-a+1;res.writeHead(code,h);
    if(req.method==='HEAD'||!s.size)return res.end();
    const r=fs.createReadStream(f,{start:a,end:b});r.on('error',()=>res.destroy());res.on('close',()=>r.destroy());r.pipe(res)});
}
const ffmpeg=(args,probe)=>new Promise((ok,no)=>{const p=spawn(FF,['-hide_banner',...args]);let log='';p.stderr.on('data',d=>log=(log+d).slice(-8000));p.on('error',no);
  p.on('close',c=>c===0||probe?ok(log):no(Error('The video could not be processed.')))});
const hls=d=>['-f','hls','-hls_time','4','-hls_playlist_type','vod','-hls_segment_filename',d+'/s%05d.ts',d+'/index.m3u8'];

async function upload(req,res,room){
  if(room.busy)return text(res,409,'Another video is still processing.');
  room.busy=true;const dir=path.join(MEDIA,crypto.randomBytes(16).toString('hex')),src=dir+'/upload.mp4';fs.mkdirSync(dir+'/src',{recursive:true});
  try{
    let n=0;await new Promise((ok,no)=>{const w=fs.createWriteStream(src);req.on('data',d=>{if((n+=d.length)>MAX){no(Error('That file is too big.'));req.destroy()}});
      req.on('aborted',()=>no(Error('Upload stopped.')));w.on('error',no);w.on('finish',ok);req.pipe(w)});
    tell(room,{t:'status',m:'Preparing the movie for friends…'});
    const info=await ffmpeg(['-i',src],true),dur=/Duration: (\d+):(\d+):([\d.]+)/.exec(info);
    if(!dur||!/Video: h264[^\n]*yuvj?420p(?!10)/.test(info))throw Error('Friends need an MP4 with 8-bit H.264 video.');
    const secs=dur[1]*3600+dur[2]*60+ +dur[3];
    await ffmpeg(['-y','-i',src,'-map','0:v:0','-map','0:a:0?','-c:v','copy','-c:a',/Audio: aac/.test(info)?'copy':'aac',...hls(dir+'/src')]);
    fs.rmSync(src); // the original is never served and is deleted here
    let master='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH='+Math.ceil(n*8/secs*1.2)+'\nsrc/index.m3u8\n';
    if(ABR){fs.mkdirSync(dir+'/480');
      await ffmpeg(['-y','-i',dir+'/src/index.m3u8','-vf','scale=-2:480','-c:v','libx264','-preset','veryfast','-b:v','800k','-maxrate','900k','-bufsize','1800k','-force_key_frames','expr:gte(t,n_forced*4)','-c:a','aac','-b:a','96k',...hls(dir+'/480')]);
      master+='#EXT-X-STREAM-INF:BANDWIDTH=1000000\n480/index.m3u8\n'}
    fs.writeFileSync(dir+'/master.m3u8',master);
    if(![...rooms.values()].includes(room))throw Error('The room has closed.');
    rm(room.media);room.media=dir;room.state=null;
    tell(room,{t:'media',url:'/media/'+path.basename(dir)+'/master.m3u8'},'host');text(res,200,'ok');
  }catch(e){rm(dir);text(res,400,e.message)}finally{room.busy=false;fs.rm(src,{force:true},()=>{})}
}

function send(s,o){const d=Buffer.from(JSON.stringify(o)),n=d.length;if(n<65536&&s.writable)s.write(Buffer.concat([Buffer.from(n<126?[129,n]:[129,126,n>>8,n&255]),d]))}
function tell(room,m,except){room.peers.forEach((s,id)=>id!==except&&send(s,m))}

function socket(req,sock){
  const q=new URL(req.url,'http://x').searchParams,code=q.get('room'),isHost=q.has('host');
  sock.on('error',()=>{});
  const accept=crypto.createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
  let room=rooms.get(code);
  if(!room&&isHost&&/^[A-Z0-9]{4,8}$/.test(code)&&q.get('key'))rooms.set(code,room={key:q.get('key'),peers:new Map(),n:0});
  if(!room||(isHost&&q.get('key')!==room.key)){send(sock,{t:'noroom'});return sock.end()}
  clearTimeout(room.timer);
  const id=isHost?'host':'g'+(++room.n);if(room.peers.has(id))room.peers.get(id).destroy();room.peers.set(id,sock);
  send(sock,{t:'hello',id});
  if(!isHost){if(room.rules)send(sock,{t:'set',s:room.rules});if(room.media)send(sock,{t:'media',url:'/media/'+path.basename(room.media)+'/master.m3u8'});if(room.state)send(sock,room.state);if(room.yt)send(sock,{t:'yt',vid:room.yt})}
  function message(m){
    if(m.t==='ping')return send(sock,{t:'pong',s:m.s,now:Date.now()});
    m.id=id;const r=room.rules;
    if(!isHost){if(!['s','c','r','pop','fx'].includes(m.t))return;if(r&&((!r.fun&&['pop','fx'].includes(m.t))||(!r.chat&&['c','r'].includes(m.t))))return;if(r&&!r.chars)m.c=''}
    else if(m.t==='set')room.rules=m.s;else if(m.t==='yt')room.yt=m.vid;else if(m.t==='v'){m.ts=Date.now();room.state=m}
    tell(room,m,id);
  }
  let buf=Buffer.alloc(0);
  sock.on('data',d=>{buf=Buffer.concat([buf,d]);
    while(buf.length>=2){const op=buf[0]&15;let n=buf[1]&127,o=2;
      if(n===127)return sock.destroy();if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);o=4}
      if(buf.length<o+4+n)return;const mask=buf.subarray(o,o+4),data=Buffer.from(buf.subarray(o+4,o+4+n));
      for(let i=0;i<n;i++)data[i]^=mask[i&3];buf=buf.subarray(o+4+n);
      if(op===8)return sock.end();if(op===1)try{message(JSON.parse(data))}catch(e){}}});
  sock.on('end',()=>sock.end());
  sock.on('close',()=>{if(room.peers.get(id)!==sock)return;room.peers.delete(id);tell(room,{t:'bye',id});
    if(!room.peers.size)room.timer=setTimeout(()=>{rm(room.media);rooms.delete(code)},10*60e3)});
}

const server=http.createServer((req,res)=>{
  let url,p;try{url=new URL(req.url,'http://x');p=decodeURIComponent(url.pathname)}catch(e){return text(res,400,'Bad request')}
  if(req.method==='POST'&&p==='/upload'){const room=rooms.get(url.searchParams.get('room'));
    if(!room||url.searchParams.get('key')!==room.key){req.resume();return text(res,403,'Only the host can upload.')}return upload(req,res,room)}
  const media=/^\/media\/([a-f0-9]{32}\/(?:(?:src|480)\/)?(?:master\.m3u8|index\.m3u8|s\d+\.ts))$/.exec(p);
  if(media)return file(req,res,path.join(MEDIA,media[1]),'no-store');
  const rel=path.posix.normalize(p).slice(1)||'index.html';
  if(/(^|\/)(\.|node_modules)|^(server\.js|package(-lock)?\.json)$/.test(rel))return text(res,404,'Not found');
  file(req,res,path.join(__dirname,rel),'no-cache');
});
server.requestTimeout=0; // slow phone uploads of big files must not be cut off
server.on('upgrade',socket);server.listen(process.env.PORT||3000,()=>console.log('Cinema running'));
