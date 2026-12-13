/* custom characters: the list is items.json, which admin.html writes */
(()=>{
let items=[];const mixers=new Set(),clk=new THREE.Clock(),v=new THREE.Vector3();
fetch('items.json?'+Date.now()).then(r=>r.ok?r.json():[]).then(l=>{items=l;l.forEach(i=>$('#look').append(new Option(i.name,i.name)))}).catch(()=>{});
function apply(e,name){
  if(e.model)e.m.remove(e.model);if(e.mix)mixers.delete(e.mix);if(e.img)e.img.remove();
  e.model=e.mix=e.img=null;e.applied=name;e.m.children.forEach(c=>c.visible=true);
  if(name.startsWith('custom:')){e.prop=false;buildLook(name).then(m=>{if(e.applied===name){e.model=m;e.m.add(m)}}).catch(()=>say('Could not load that outfit'));return}
  const it=items.find(i=>i.name===name);if(!it)return;
  if(it.type==='gif'){const im=new Image();im.src=it.file;im.style.cssText='position:absolute;left:0;top:0;pointer-events:none';$('#labels').prepend(im);e.img=im;return}
  new THREE.GLTFLoader().load(it.file,g=>{
    if(e.applied!==name)return;
    const o=g.scene,box=new THREE.Box3();o.updateMatrixWorld(true);
    o.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;const p=m.geometry.attributes.position;
      for(let i=0;i<p.count;i++){if(m.isSkinnedMesh)m.boneTransform(i,v);else v.fromBufferAttribute(p,i);box.expandByPoint(v.applyMatrix4(m.matrixWorld))}});
    const c=box.getCenter(new THREE.Vector3()),w=new THREE.Group();
    const z=box.getSize(new THREE.Vector3());w.scale.setScalar(it.prop?1.3/(Math.max(z.x,z.y,z.z)||1):1.7/(z.y||1));e.prop=!!it.prop;o.position.sub(v.set(c.x,box.min.y,c.z));w.add(o);
    e.model=w;e.m.add(w);w.rotation.y=it.flip?Math.PI:0;
    if(g.animations.length){e.mix=new THREE.AnimationMixer(o);e.acts={};g.animations.forEach(c=>e.acts[c.name.toLowerCase()]=e.mix.clipAction(c));e.cur=null;mixers.add(e.mix)}
  },undefined,()=>say('Could not load '+name));
}
const draw=R.render;
R.render=(scene,cam2)=>{
  const dt=clk.getDelta();mixers.forEach(m=>m.update(dt));
  ents.forEach(e=>{
    if(items.length&&e.applied!==(e.look||''))apply(e,e.look||'');
    const mine=eyes&&e.me;
    if(e.model&&!e.prop){
      const t=clk.elapsedTime+e.ph,w=!!e.walk&&!e.sit,M=e.model;
      /* built-in motion: walking bobs, sways and leans in; standing breathes */
      M.position.y=w?Math.abs(Math.sin(t*9))*.07:Math.sin(t*2)*.02;
      M.rotation.x+=((w?.12:0)-M.rotation.x)*.15;
      M.rotation.z=w?Math.sin(t*4.5)*.07:Math.sin(t*1.3)*.03;
      /* the model's own animations: walk when moving, idle when still */
      if(e.acts){const ks=Object.keys(e.acts),want=(w?(ks.find(k=>/walking$/.test(k))||ks.find(k=>/walk|run/.test(k))):ks.find(k=>/idle|stand|breath/.test(k)))||ks[0];
        if(e.cur!==want){const n=e.acts[want];n.reset().fadeIn(.25).play();if(e.cur)e.acts[e.cur].fadeOut(.25);e.cur=want}}
    }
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
