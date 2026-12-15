import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
{
const $=id=>document.getElementById(id);
const stage=$('stage');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.localClippingEnabled=true;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
stage.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;
scene.add(new THREE.HemisphereLight(0xdfefff,0x0a2f57,0.6));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(2,4,3);scene.add(sun);
const cam=new THREE.PerspectiveCamera(35,1,0.01,50);
const ctl=new OrbitControls(cam,renderer.domElement);
ctl.enableDamping=true;ctl.enableZoom=false;ctl.autoRotate=!reduce;ctl.autoRotateSpeed=0.8;
ctl.addEventListener('start',()=>ctl.autoRotate=false);
const pLine=new THREE.Plane(new THREE.Vector3(0,-1,0),99),pSolid=new THREE.Plane(new THREE.Vector3(0,-1,0),99);
const lineMat=new THREE.LineBasicMaterial({color:0xd9ecff,transparent:true,opacity:.9,clippingPlanes:[pLine]});
const hide=new THREE.MeshBasicMaterial({visible:false});
const hiMat=new THREE.MeshStandardMaterial({color:0xff7a1a,emissive:0xff7a1a,emissiveIntensity:.35,roughness:.5});
const scan=new THREE.Mesh(new THREE.RingGeometry(0.98,1,96),new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:0,side:THREE.DoubleSide}));
scan.rotation.x=-Math.PI/2;scene.add(scan);
const root=new THREE.Group();scene.add(root);
let model,meshes=[],lines=[],subs=[],size,mode='solid',revealing=false,t0=0,ex=0,exTarget=0,picked=null,assoc=null,jn=[];
const clean=n=>(n||'').replace(/\s*<\d+>$/,'').trim();
const raw=o=>{const a=assoc?.get(o);return a&&a.nodes!==undefined?jn[a.nodes]?.name||'':''};
const nameOf=o=>clean(raw(o)||o.name.replace(/_/g,' '));
const partName=o=>{let n=o;while(n&&(!raw(n)||raw(n).startsWith('=>')))n=n.parent;return n?nameOf(n):'Part'};
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(stage);resize();
const TOTAL=2038276;
const onModel=g=>{
  // the shooter hood's guide rods poke out past the robot in this export: keep them in the part count, but don't draw them
  g.scene.traverse(o=>{if(o.isMesh){let n=o;while(n&&!/^Upper_Rod/.test(n.name||''))n=n.parent;if(n)o.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([],3))}});
  $('lt').textContent='Drafting linework';
  {const sl=$('sl');if(sl)sl.textContent='Drafting the linework'}
  model=g.scene;assoc=g.parser.associations;jn=g.parser.json.nodes||[];
  try{const sc=model.clone(true);window.__roar={scene:sc,names:(model.children[0]||model).children.map(c=>nameOf(c))};window.dispatchEvent(new Event('roar-ready'))}catch(e){}
  model.rotation.x=-Math.PI/2;
  root.add(model);model.updateMatrixWorld(true);
  let box=new THREE.Box3().setFromObject(model);size=box.getSize(new THREE.Vector3());
  const c=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(c.x,box.min.y,c.z));model.updateMatrixWorld(true);
  $('env').textContent=[size.x,size.z,size.y].map(v=>Math.round(v*1000)).join(' × ');
  const asm=model.children[0]||model;
  setupExplode(asm);
  const cache=new Map();
  model.traverse(o=>{if(!o.isMesh)return;o.material.clippingPlanes=[pSolid];o.material.side=THREE.DoubleSide;o.userData.mat=o.material;meshes.push(o)});
  let i=0;const step=()=>{const end=Math.min(i+60,meshes.length);
    for(;i<end;i++){const m=meshes[i];let eg=cache.get(m.geometry.uuid);
      if(!eg){eg=new THREE.EdgesGeometry(m.geometry,28);cache.set(m.geometry.uuid,eg)}
      const l=new THREE.LineSegments(eg,lineMat);l.raycast=()=>{};m.add(l);lines.push(l)}
    prog(80+20*i/meshes.length);
    if(i<meshes.length)setTimeout(step,0);else ready()};
  step();
};
const onErr=()=>{$('lt').textContent='The 3D model could not load.';window.__splashDone&&window.__splashDone()};
function prog(p){$('lb').style.width=p+'%';const sb=$('sb');if(sb)sb.style.width=p+'%'}
(async()=>{try{
  const r=await fetch('roar.json');if(!r.ok)throw 0;
  const total=+r.headers.get('content-length')||TOTAL,rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;prog(Math.min(80,80*got/total))}
  const all=new Uint8Array(got);let o=0;for(const p of parts){all.set(p,o);o+=p.length}
  const json=JSON.parse(new TextDecoder().decode(all));
  const b64=json.buffers[0].uri.split(',')[1];delete json.buffers[0].uri;
  const bs=atob(b64),bin=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)bin[i]=bs.charCodeAt(i);
  let jb=new TextEncoder().encode(JSON.stringify(json));const jl=Math.ceil(jb.length/4)*4,bl=Math.ceil(bin.length/4)*4;
  const glb=new ArrayBuffer(12+8+jl+8+bl),dv=new DataView(glb),u=new Uint8Array(glb);
  dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,glb.byteLength,true);
  dv.setUint32(12,jl,true);dv.setUint32(16,0x4E4F534A,true);u.fill(32,20,20+jl);u.set(jb,20);
  dv.setUint32(20+jl,bl,true);dv.setUint32(24+jl,0x004E4942,true);u.set(bin,28+jl);
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(glb,'',onModel,onErr);
}catch(e){onErr()}})();
function setupExplode(asm){
  const K=[0,.75,.45,.3],tmp=new THREE.Box3();
  const visit=(node,d)=>{if(d>3)return;const pc=tmp.setFromObject(node).getCenter(new THREE.Vector3());
    for(const ch of node.children){if(ch.isLineSegments)continue;const cc=new THREE.Box3().setFromObject(ch);if(cc.isEmpty())continue;
      const wc=cc.getCenter(new THREE.Vector3());const off=wc.clone().sub(pc).multiplyScalar(K[d]);if(d===1)off.y+=size.y*.12;
      const a=node.worldToLocal(wc.clone()),b=node.worldToLocal(wc.clone().add(off));
      ch.userData.base=ch.position.clone();ch.userData.d=b.sub(a);ch.userData.lv=d;visit(ch,d+1)}};
  visit(asm,1);
  subs=asm.children.filter(s=>s.children.length).map(s=>nameOf(s)).filter(Boolean);
  if(subs.length)$('subs').innerHTML=subs.map(s=>'<span></span>').join(''),[...$('subs').children].forEach((el,k)=>el.textContent=subs[k]);
  let total=0;asm.traverse(o=>{if(o.isMesh)total++});
  const f=document.createElement('div');f.innerHTML='<b></b><span>parts in Project ROAR</span>';f.firstChild.textContent=total;$('figs').appendChild(f);
}
function applyExplode(v){model.traverse(o=>{const u=o.userData;if(!u.d)return;
  const s=u.lv===1?v:Math.max(0,Math.min(1,(v-.25*(u.lv-1))/(1-.25*(u.lv-1))));
  const e=s<.5?2*s*s:1-((-2*s+2)**2)/2;o.position.copy(u.base).addScaledVector(u.d,e)})}
function paint(){for(const m of meshes)m.material=m===picked?hiMat:mode==='bp'?hide:m.userData.mat;
  lineMat.color.set(mode==='bp'?0xd9ecff:0x0a2f57);lineMat.opacity=mode==='bp'?.9:.35}
function ready(){$('load').style.display='none';
  const r=Math.max(size.x,size.y,size.z);
  cam.position.set(r*1.8,r*1.1,r*2.0);ctl.target.set(0,size.y*.42,0);
  const grid=new THREE.GridHelper(r*3,30,0x6f9fd0,0x3f6f9f);grid.material.transparent=true;grid.material.opacity=.35;root.add(grid);
  scan.scale.setScalar(r*.8);paint();startReveal();
  requestAnimationFrame(()=>requestAnimationFrame(()=>window.__splashDone&&window.__splashDone()))}
function startReveal(){if(!model)return;if(reduce)return;revealing=true;t0=performance.now()}
$('mode').onclick=()=>{mode=mode==='bp'?'solid':'bp';$('mode').ariaPressed=String(mode==='bp');paint()};
$('replay').onclick=()=>startReveal();
$('exbtn').onclick=()=>{exTarget=exTarget>.5?0:1;$('exbtn').textContent=exTarget>.5?'Assemble':'Explode';if(reduce&&model){ex=exTarget;applyExplode(ex)}};
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let down=null;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!model)return;
  const r=renderer.domElement.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  ray.setFromCamera(ptr,cam);const hit=mode==='bp'?null:ray.intersectObjects(meshes,false)[0];
  picked=hit?hit.object:null;paint();const t=$('tag');if(!picked){t.style.display='none';return}
  $('tn').textContent=partName(picked);t.style.left=(e.clientX-r.left)+'px';t.style.top=(e.clientY-r.top)+'px';t.style.display='block';
  if(t.offsetLeft+t.offsetWidth+20>r.width)t.style.left=(r.width-t.offsetWidth-24)+'px'});
const DRAW=2600,LAG=1500;
renderer.setAnimationLoop(now=>{
  if(model){
    if(revealing){const t=now-t0,hy=size.y*1.02,a=Math.min(1,t/DRAW),b=Math.min(1,Math.max(0,(t-LAG)/DRAW));
      pLine.constant=a*hy;pSolid.constant=mode==='bp'?-1:b*hy;scan.position.y=a<1?a*hy:b*hy;scan.material.opacity=b<1?.8:0;
      if(b>=1){revealing=false;pLine.constant=pSolid.constant=99}
      lineMat.color.set(b<1||mode==='bp'?0xd9ecff:0x0a2f57);lineMat.opacity=b<1||mode==='bp'?.9:.35}
    if(Math.abs(ex-exTarget)>.001){ex+=(exTarget-ex)*.06;if(Math.abs(ex-exTarget)<.002)ex=exTarget;applyExplode(ex)}
  }
  ctl.update();renderer.render(scene,cam)});
}
