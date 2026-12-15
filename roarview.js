import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
// ROAR, assembled: interactive viewer beside the photo. Builds in when first seen; subsystem chips isolate one system.
{
const host=document.getElementById('rsc'),chips=document.getElementById('subs');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;
host.appendChild(R.domElement);
const S=new THREE.Scene();
S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),0.04).texture;
S.add(new THREE.HemisphereLight(0xdfefff,0x0a2f57,.6));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(2,4,3);S.add(sun);
const cam=new THREE.PerspectiveCamera(35,1,.01,50);
const ctl=new OrbitControls(cam,R.domElement);
ctl.enableDamping=true;ctl.enableZoom=false;ctl.enablePan=false;ctl.autoRotate=!reduce;ctl.autoRotateSpeed=1.1;
ctl.addEventListener('start',()=>ctl.autoRotate=false);
const cl=v=>Math.max(0,Math.min(1,v)),ease=t=>1-Math.pow(1-t,3);
const $=id=>document.getElementById(id);
let groups=[],size,ctr,total=0,ready=false,vis=false,build=reduce?1:0,building=false,b0=0,sel=-1;
const camGoal={t:new THREE.Vector3(),d:1,on:false};
function init(src){
  src.scene.traverse(o=>{if(o.isMesh){let n=o;while(n&&!/^Upper_Rod/.test(n.name||''))n=n.parent;if(n)o.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([],3))}});
  const model=src.scene;model.rotation.x=-Math.PI/2;S.add(model);model.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(model);size=box.getSize(new THREE.Vector3());
  const c=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(c.x,box.min.y,c.z));model.updateMatrixWorld(true);
  ctr=new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
  const asm=model.children[0]||model;
  const count=o=>{let n=0;o.traverse(x=>x.isMesh&&n++);return n};
  const kids=asm.children.map((o,i)=>({o,i,n:count(o)})).filter(k=>k.n>0);
  const big=kids.filter(k=>k.o.children.length&&k.n>3),loose=kids.filter(k=>!big.includes(k));
  groups=big.map(k=>({objs:[k.o],name:(src.names[k.i]||'').trim()||'Subassembly',n:k.n}));
  if(!groups.length)groups.push({objs:[],name:'Robot',n:0});
  for(const g of groups){const b=new THREE.Box3();g.objs.forEach(o=>b.expandByObject(o));g.box=b;g.cy=b.getCenter(new THREE.Vector3()).y}
  const base=g=>/drive|chassis|frame|base/i.test(g.name)?0:1;
  groups.sort((a,b)=>base(a)-base(b)||a.cy-b.cy);
  for(const k of loose){groups[0].objs.push(k.o);groups[0].n+=k.n;groups[0].box.expandByObject(k.o)}
  const r=Math.max(size.x,size.y,size.z);
  groups.forEach((g,gi)=>{
    const wc=g.box.getCenter(new THREE.Vector3()),h=wc.clone().sub(ctr);h.y=0;
    if(h.lengthSq()<1e-6)h.set(Math.cos(gi*2.1),0,Math.sin(gi*2.1));h.normalize();
    const off=h.multiplyScalar(r*.9).add(new THREE.Vector3(0,r*.85,0));
    g.mats=[];g.fade=1;const mm=new Map();
    for(const o of g.objs){const p=o.parent,a=p.worldToLocal(wc.clone()),b=p.worldToLocal(wc.clone().add(off));
      o.userData.base=o.position.clone();o.userData.d=b.sub(a);
      o.traverse(m=>{if(!m.isMesh)return;let n=mm.get(m.material);
        if(!n){n=m.material.clone();n.clippingPlanes=null;n.transparent=true;n.side=THREE.DoubleSide;mm.set(m.material,n);g.mats.push(n)}m.material=n})}
    g.box=new THREE.Box3();g.objs.forEach(o=>g.box.expandByObject(o));
    total+=g.n});
  // chips: All + one per subsystem, named from the CAD
  chips.innerHTML='';
  const mk=(label,n,i)=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.i=i;
    b.innerHTML='<span></span><small></small>';b.firstChild.textContent=label;b.lastChild.textContent=n.toLocaleString('en-US');
    b.setAttribute('aria-pressed',i===-1?'true':'false');b.onclick=()=>pick(i);chips.appendChild(b)};
  mk('All',total,-1);groups.forEach((g,i)=>mk(g.name,g.n,i));
  $('rs-tot').textContent=total.toLocaleString('en-US');
  $('rs-load').style.display='none';
  frameAll(true);ready=true;size_();
  if(vis)startBuild();
}
function frameBox(b,snap){const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());
  const rr=Math.max(s.x,s.y,s.z)*.62;camGoal.t.copy(c);camGoal.d=rr/Math.sin(THREE.MathUtils.degToRad(cam.fov/2))*Math.max(1,1/cam.aspect)*1.1;camGoal.on=true;
  if(snap){const r=Math.max(size.x,size.y,size.z);ctl.target.copy(c);cam.position.set(c.x+r*1.5,c.y+r*.9,c.z+r*1.7).sub(c).setLength(camGoal.d).add(c);camGoal.on=false}}
function frameAll(snap){const b=new THREE.Box3();groups.forEach(g=>b.union(g.box));frameBox(b,snap)}
function pick(i){if(!ready)return;sel=i;
  if(build<1){build=1;building=false;apply()}
  [...chips.children].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===i)));
  const g=groups[i];$('rs-s').textContent=g?g.name:'Full assembly';$('rs-n').textContent=(g?g.n:total).toLocaleString('en-US');
  if(g)frameBox(g.box);else frameAll()}
function startBuild(){if(building||build>=1)return;building=true;b0=performance.now()}
let kf=.15,lastT=0;
function apply(){const now=performance.now();kf=lastT?1-Math.exp(-(now-lastT)/110):1;lastT=now;const n=groups.length;let placed=0;
  groups.forEach((g,i)=>{const t=cl((build-i/n)*n),e=ease(t);
    for(const o of g.objs){o.visible=t>0;o.position.copy(o.userData.base).addScaledVector(o.userData.d,1-e)}
    const want=sel<0||sel===i?1:0;g.fade+=(want-g.fade)*(reduce?1:kf);if(Math.abs(want-g.fade)<.01)g.fade=want;
    if(g.fade<=0)for(const o of g.objs)o.visible=false;
    for(const m of g.mats){m.opacity=cl(t*2.5)*g.fade;m.depthWrite=g.fade>.5}
    placed+=Math.round(g.n*(t>=1?1:t>.6?(t-.6)/.4:0))});
  if(sel<0)$('rs-n').textContent=placed.toLocaleString('en-US');
}
function size_(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(size_).observe(host);size_();
new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis&&ready)startBuild()},{threshold:.35}).observe(host);
if(window.__roar)init(window.__roar);else window.addEventListener('roar-ready',()=>init(window.__roar),{once:true});
R.setAnimationLoop(()=>{if(!vis||!ready)return;
  if(building){build=cl((performance.now()-b0)/3200);if(build>=1)building=false}
  apply();
  if(camGoal.on){const k=reduce?1:1-Math.pow(1-kf,.44);ctl.target.lerp(camGoal.t,k);const off=cam.position.clone().sub(ctl.target);off.setLength(off.length()+(camGoal.d-off.length())*k);cam.position.copy(ctl.target).add(off);
    if(ctl.target.distanceTo(camGoal.t)<1e-4&&Math.abs(off.length()-camGoal.d)<1e-4)camGoal.on=false}
  ctl.update();R.render(S,cam)});
}
