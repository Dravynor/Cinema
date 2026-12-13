/* custom characters: the list is items.json, which admin.html writes */
(()=>{
let items=[];const mixers=new Set(),clk=new THREE.Clock(),v=new THREE.Vector3();
fetch('items.json?'+Date.now()).then(r=>r.ok?r.json():[]).then(l=>{items=l;l.forEach(i=>$('#look').append(new Option(i.name,i.name)))}).catch(()=>{});
function apply(e,name){
  if(e.model)e.m.remove(e.model);if(e.mix)mixers.delete(e.mix);if(e.img)e.img.remove();
  e.model=e.mix=e.img=null;e.applied=name;e.m.children.forEach(c=>c.visible=true);
  const it=items.find(i=>i.name===name);if(!it)return;
  if(it.type==='gif'){const im=new Image();im.src=it.file;im.style.cssText='position:absolute;left:0;top:0;pointer-events:none';$('#labels').prepend(im);e.img=im;return}
  new THREE.GLTFLoader().load(it.file,g=>{
    if(e.applied!==name)return;
    const o=g.scene,box=new THREE.Box3().setFromObject(o),c=box.getCenter(new THREE.Vector3()),w=new THREE.Group();
    w.scale.setScalar(1.7/((box.max.y-box.min.y)||1));o.position.sub(v.set(c.x,box.min.y,c.z));w.add(o);
    e.model=w;e.m.add(w);w.rotation.y=it.flip?Math.PI:0;
    if(g.animations[0]){e.mix=new THREE.AnimationMixer(o);e.mix.clipAction(g.animations[0]).play();mixers.add(e.mix)}
  },undefined,()=>say('Could not load '+name));
}
const draw=R.render;
R.render=(scene,cam2)=>{
  const dt=clk.getDelta();mixers.forEach(m=>m.update(dt));
  ents.forEach(e=>{
    if(items.length&&e.applied!==(e.look||''))apply(e,e.look||'');
    const mine=eyes&&e.me;
    if(e.model){const t=clk.elapsedTime+e.ph;e.model.position.y=Math.sin(t*2)*.03;e.model.rotation.z=Math.sin(t*1.3)*.04;}
    if(e.model||e.img)e.m.children.forEach(c=>c.visible=c===e.model&&!mine);
    if(e.img){
      v.set(e.x,e.m.position.y+.9,e.z);const d=v.distanceTo(cam2.position);v.project(cam2);
      e.img.style.height=Math.max(30,Math.min(innerHeight*.5,innerHeight*1.5/d))+'px';
      e.img.style.transform=`translate(${(v.x*.5+.5)*innerWidth}px,${(-v.y*.5+.5)*innerHeight}px) translate(-50%,-50%)`;
      e.img.style.display=v.z<1&&!mine?'':'none';
    }
  });
  draw(scene,cam2);
};
})();
