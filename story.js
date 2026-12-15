import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
{
const sec=document.getElementById('roarstory'),host=document.getElementById('rsc'),list=document.getElementById('rsteps');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;
host.appendChild(R.domElement);
const S=new THREE.Scene();
S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),0.04).texture;
S.add(new THREE.HemisphereLight(0xdfefff,0x0a2f57,.6));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(2,4,3);S.add(sun);
const cam=new THREE.PerspectiveCamera(35,1,.01,50);
const cl=v=>Math.max(0,Math.min(1,v)),ease=t=>1-Math.pow(1-t,3);
let steps=[],size=null,ctr=null,total=0,ready=false;
function init(src){
  src.scene.traverse(o=>{if(o.isMesh){let n=o;while(n&&!/^Upper_Rod/.test(n.name||''))n=n.parent;if(n)o.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([],3))}});
  const model=src.scene;model.rotation.x=-Math.PI/2;S.add(model);window.__rs={S,cam,R,model,THREE};model.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(model);size=box.getSize(new THREE.Vector3());
  const c=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(c.x,box.min.y,c.z));model.updateMatrixWorld(true);
  ctr=new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
  const asm=model.children[0]||model;
  const count=o=>{let n=0;o.traverse(x=>x.isMesh&&n++);return n};
  const kids=asm.children.map((o,i)=>({o,i,n:count(o)})).filter(k=>k.n>0);
  const big=kids.filter(k=>k.o.children.length&&k.n>3),loose=kids.filter(k=>!big.includes(k));
  const groups=big.map(k=>({objs:[k.o],name:(src.names[k.i]||'').trim()||'Subassembly',n:k.n}));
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
    g.mats=[];const mm=new Map();
    for(const o of g.objs){const p=o.parent,a=p.worldToLocal(wc.clone()),b=p.worldToLocal(wc.clone().add(off));
      o.userData.base=o.position.clone();o.userData.d=b.sub(a);
      o.traverse(m=>{if(!m.isMesh)return;let n=mm.get(m.material);
        if(!n){n=m.material.clone();n.clippingPlanes=null;n.transparent=true;n.side=THREE.DoubleSide;mm.set(m.material,n);g.mats.push(n)}m.material=n})}
    g.helper=new THREE.Box3Helper(g.box.clone(),0xff7a1a);g.helper.material.transparent=true;g.helper.material.opacity=0;S.add(g.helper);
    total+=g.n});
  steps=groups;
  list.innerHTML='';steps.forEach(g=>{const li=document.createElement('li');const b=document.createElement('b');b.textContent=g.name;
    const s=document.createElement('span');s.textContent=g.n+' parts';li.append(b,s);list.appendChild(li);g.li=li});
  document.getElementById('rs-tot').textContent=total.toLocaleString('en-US');
  document.getElementById('rs-load').style.display='none';
  ready=true;size_();frame(cur,true);
}
function frame(p,force){
  if(!ready)return;
  const n=steps.length,span=.86;let placed=0;
  steps.forEach((g,i)=>{
    const t=reduce?1:cl((p/span-i/n)*n),e=ease(t);
    for(const o of g.objs){o.visible=t>0;o.position.copy(o.userData.base).addScaledVector(o.userData.d,1-e)}
    for(const m of g.mats)m.opacity=cl(t*2.5);
    const nextUp=t<=0&&(i===0||cl((p/span-(i-1)/n)*n)>=1);
    g.helper.material.opacity=t>0&&t<1?.9*(1-t):nextUp&&!reduce?.5:0;
    placed+=Math.round(g.n*(t>=1?1:t>.6?(t-.6)/.4:0));
    g.li.classList.toggle('on',t>0&&t<1);g.li.classList.toggle('done',t>=1)});
  document.getElementById('rs-n').textContent=placed.toLocaleString('en-US');
  {const cur=steps.find(g=>g.li.classList.contains('on'))||(placed>=total?null:steps.find(g=>!g.li.classList.contains('done')));document.getElementById('rs-s').textContent=cur?cur.name:'Complete'}
  document.getElementById('rsbar').style.width=(p*100)+'%';
  const f=cl((p-.88)/.1);document.getElementById('rs-real').style.opacity=f;document.getElementById('rs-cap').style.opacity=f;R.domElement.style.opacity=1-f*.92;
  const r=Math.max(size.x,size.y,size.z),ph=.7+p*2.2,d=r*2.5*Math.max(1,1/cam.aspect);
  cam.position.set(Math.cos(ph)*d,r*1.05,Math.sin(ph)*d);cam.lookAt(0,size.y*.42,0);
  R.render(S,cam);
}
function size_(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(()=>{size_();frame(cur,true)}).observe(host);size_();
const target=()=>{const r=sec.getBoundingClientRect(),sp=r.height-innerHeight;return sp>0?cl(-r.top/sp):0};
let cur=target(),vis=false;
new IntersectionObserver(es=>vis=es[0].isIntersecting).observe(sec);
if(window.__roar)init(window.__roar);else window.addEventListener('roar-ready',()=>init(window.__roar),{once:true});
R.setAnimationLoop(()=>{if(!vis||!ready)return;const t=target();cur=reduce?t:cur+(t-cur)*.12;frame(cur)});
}
