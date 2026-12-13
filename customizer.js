/* dress-up: builds a character from parts. The look travels to friends as "custom:{...}" */
(()=>{
const OUT={casual:'Male: shirt and jeans',sporty:'Crop top and leggings',dress:'Dress'},HAIR={short:'Short',layered:'Layered',bun:'Bun',none:'No hair'};
const COL={skin:['Skin','#e0ac7e'],hair:['Hair colour','#50301a'],top:['Top / dress','#3b6fd4'],bottom:['Trousers / belt','#323750'],shoes:['Shoes (jeans outfit)','#222222']};
const cache={},load=f=>cache[f]||(cache[f]=new Promise((ok,no)=>new THREE.GLTFLoader().load(f+'?v=2',g=>ok(g.scene),undefined,no)));
window.buildLook=async str=>{
  const d=JSON.parse(str.slice(7)),o=OUT[d.o]?d.o:'casual',h=HAIR[d.h]?d.h:'layered',g=new THREE.Group();
  const files=[['body_'+o+'.glb',false]];if(h==='layered'||h==='bun')files.push(['hair_'+h+'.glb',true]);
  for(const [f,isHair] of files){
    const part=(await load(f)).clone(true);
    part.traverse(m=>{if(!m.isMesh)return;const n=m.material.name,role=n==='cap'?'hair':n;if(n==='cap')m.visible=h!=='none';m.material=m.material.clone();if(COL[role])m.material.color.set(/^#[0-9a-f]{6}$/i.test(d[role])?d[role]:COL[role][1])});
    if(isHair&&o==='casual'){part.scale.setScalar(1.237);part.position.set(0,-.404,.032)} /* this body has a bigger head */
    g.add(part);
  }
  return g;
};
let saved={};try{saved=JSON.parse(localStorage.getItem('look2'))||{}}catch(e){}
const panel=document.createElement('div');panel.hidden=true;
panel.style.cssText='position:fixed;z-index:30;left:0;right:0;bottom:0;max-height:55%;overflow:auto;background:#1d1628;padding:14px;border-radius:16px 16px 0 0;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center';
const field=(label,el)=>{const l=document.createElement('label');l.textContent=label+' ';l.append(el);panel.append(l);return el};
const select=(list)=>{const s=document.createElement('select');s.className='in';Object.entries(list).forEach(([v,t])=>s.append(new Option(t,v)));return s};
const preset=field('Ready-made',document.createElement('select'));preset.className='in';
const outfit=field('Outfit',select(OUT)),hair=field('Hair',select(HAIR)),inputs={};
Object.entries(COL).forEach(([k,[t,def]])=>{const i=document.createElement('input');i.type='color';i.value=saved[k]||def;inputs[k]=field(t,i)});
outfit.value=saved.o||'casual';hair.value=saved.h||'layered';
const done=document.createElement('button');done.type='button';done.className='btn pri';done.textContent='Done';panel.append(done);document.body.append(panel);
const list=$('#look'),mine=new Option('My own design','');list.append(mine);
function update(pick){
  const d={o:outfit.value,h:hair.value};for(const k in inputs)d[k]=inputs[k].value;
  mine.value='custom:'+JSON.stringify(d);if(pick)list.value=mine.value;
  try{localStorage.setItem('look2',JSON.stringify(d))}catch(e){}
}
update(false);
outfit.addEventListener('input',()=>hair.value=outfit.value==='dress'?'bun':'layered');
[outfit,hair,...Object.values(inputs)].forEach(x=>x.addEventListener('input',()=>update(true)));
preset.onchange=()=>list.value=preset.value;
function open(){preset.textContent='';[...list.options].forEach(o=>preset.append(new Option(o.text,o.value)));preset.value=list.value;panel.hidden=false;panel.style.display='flex'}
done.onclick=()=>{panel.hidden=true;panel.style.display='none'};done.onclick();
const make=text=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=open;return b};
list.after(make('Design my character'));$('#top').append(make('Outfit'));
})();
