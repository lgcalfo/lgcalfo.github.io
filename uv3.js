import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
{
// Undervolt in its servo-lifter config, from Lincoln's own CAD (UVR2.5.Lift.step, 155 solids, mm).
// CAD frame: +y up, the forks point to -x. Colours follow img/uv-lifter.jpg; the last frame is fitted to that photo.
const sec=document.getElementById('builds'),host=document.getElementById('uvc');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;
host.appendChild(R.domElement);
const S0=new THREE.Scene();
S0.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S0.environmentIntensity=.55;
S0.add(new THREE.HemisphereLight(0xf4f7ff,0x30343a,.9));
const sun=new THREE.DirectionalLight(0xffffff,2.0);sun.position.set(-260,700,-120);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-300,right:300,top:300,bottom:-300,near:10,far:2000});sun.shadow.bias=-.0005;S0.add(sun);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const fill=new THREE.DirectionalLight(0xdfe9ff,.6);fill.position.set(400,250,500);S0.add(fill);
const cam=new THREE.PerspectiveCamera(30,1,2,8000);
const D=Math.PI/180,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const cl=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const seg=(p,a,b)=>ease(cl((p-a)/(b-a))),win=(p,a,b,f=.02)=>cl((p-a)/f)*cl((b-p)/f);

// ---------- materials, matched to the photo ----------
const canvasTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep,rep);return t};
const weave=canvasTex(64,64,(x,w,h)=>{x.fillStyle='#0c0d10';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#3a3e46':'#23262c';x.fillRect(i*8+1.5,j*8+1.5,5,5)}},1/14);
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.05,...o});
const MAT={
  carbon:M(0xffffff,{map:weave,roughness:.3,metalness:.35}),
  amber:new THREE.MeshPhysicalMaterial({color:0xd8780c,roughness:.36,transmission:.0,clearcoat:.25,clearcoatRoughness:.5}),
  black:M(0x1c1d20,{roughness:.62}),
  green:M(0x5fe02a,{roughness:.45,emissive:0x163f04,emissiveIntensity:.35}),
  foam:M(0xc9a27a,{roughness:.97}),
  steel:M(0xb9bdc2,{metalness:.85,roughness:.3}),
  alu:M(0xc9cdd2,{metalness:.75,roughness:.35}),
  oxide:M(0x16171a,{metalness:.6,roughness:.35}),
  gold:M(0xd6a84a,{metalness:.85,roughness:.3}),
  servo:M(0x202226,{roughness:.5}),
  sink:M(0x2f6fd0,{metalness:.7,roughness:.35}),
  batt:M(0x2a2c31,{roughness:.6}),
  wire:M(0xc8362a,{roughness:.6})};
const matFor=n=>{
  if(/Lift-Bottom-Plate|Top-Plate/.test(n))return MAT.carbon;
  if(/UVR2\.1-Frame|Mako|Servo-Mount/.test(n))return MAT.amber;
  if(/Back-Segment|Motor-Sheild|Wheel-Guard/.test(n))return MAT.black;
  if(/Lift-Arm/.test(n))return MAT.amber;
  if(/Wheel-R1|Wheel-Hub-R1|Wheel-Interface/.test(n))return MAT.green;
  if(/Tread/.test(n))return MAT.foam;
  if(/Lift-Forks|Servo Arm|shoulder/.test(n))return MAT.steel;
  if(/STANDOFF|BaseHub|Motor-Plate|Zinc|Bearing|set screw/.test(n))return MAT.alu;
  if(/PGM24/.test(n))return MAT.gold;
  if(/Max V2|RR-402/.test(n))return MAT.oxide;
  if(/Heatsink/.test(n))return MAT.sink;
  if(/^TOP$|^BOTTOM$|OUTPUTGEAR/.test(n))return MAT.servo;
  if(/Plug and Wires/.test(n))return MAT.wire;
  if(/GN3/.test(n))return MAT.batt;
  if(/Screw|screw/.test(n))return MAT.oxide;
  return MAT.black};
// build order
const GROUPS=[
  ['bottom',n=>/Lift-Bottom-Plate|STANDOFF/.test(n)],
  ['frame',n=>/UVR2\.1-Frame|Back-Segment|Motor-Sheild/.test(n)],
  ['batt',n=>/GN3/.test(n)],
  ['servo',n=>/^TOP$|^BOTTOM$|Heatsink|OUTPUTGEAR|Plug and Wires|Servo-Mount|99512A666|shoulder/.test(n)],
  ['top',n=>/Top-Plate/.test(n)],
  ['arm',n=>/Servo Arm|Lift-Arm|Lift-Forks|Mako/.test(n)],
  ['drive',n=>true]];
const order=['bottom','frame','drive','batt','servo','top','arm'];
const parts={};order.forEach(k=>parts[k]=[]);
const rob=new THREE.Group();S0.add(rob);

// ---------- ground ----------
const gTex=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),g=x.createRadialGradient(256,256,0,256,256,256);
  g.addColorStop(0,'rgba(38,41,46,1)');g.addColorStop(.35,'rgba(38,41,46,.9)');g.addColorStop(1,'rgba(38,41,46,0)');x.fillStyle=g;x.fillRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const gnd=new THREE.Mesh(new THREE.CircleGeometry(700,80),new THREE.MeshBasicMaterial({map:gTex,transparent:true,opacity:.6,depthWrite:false}));
gnd.rotation.x=-Math.PI/2;gnd.position.y=-.3;S0.add(gnd);
const shad=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.ShadowMaterial({opacity:.35}));shad.rotation.x=-Math.PI/2;shad.receiveShadow=true;S0.add(shad);

// ---------- the photo camera (img/uv-lifter.jpg, 1400 x 1054), solved from CAD points ----------
const CAMP=window.UV_CAMP||{pos:V3(-330,330,-260),look:V3(-40,20,0),up:V3(0,1,0),vfov:40,aspect:1400/1054};
const qPhoto=(()=>{const o=new THREE.PerspectiveCamera();o.position.copy(CAMP.pos);o.up.copy(CAMP.up);o.lookAt(CAMP.look);return o.quaternion.clone()})();

// ---------- callouts ----------
const tags={};
const tag=k=>{if(!tags[k]){const d=document.createElement('div');d.className='ctag';host.appendChild(d);tags[k]=d}return tags[k]};
const T=V3();
function place(k,w,text,op){const d=tag(k);if(op<=0||!w){d.style.opacity=0;return}
  T.copy(w).project(cam);const W=host.clientWidth,H=host.clientHeight;
  if(T.z>1){d.style.opacity=0;return}
  if(d.textContent!==text)d.textContent=text;
  const x=Math.min(W-d.offsetWidth-6,Math.max(6,(T.x*.5+.5)*W-d.offsetWidth/2)),y=Math.min(H-30,Math.max(6,(-T.y*.5+.5)*H-34));
  d.style.transform=`translate(${x}px,${y}px)`;d.style.opacity=op}

// ---------- load the CAD ----------
let ready=false,TOTAL=0;const anchor={};
(async()=>{
  const r=await fetch('uvr.json');const json=await r.json();
  const b64=json.buffers[0].uri.split(',')[1];delete json.buffers[0].uri;
  const bs=atob(b64),bin=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)bin[i]=bs.charCodeAt(i);
  const js=new TextEncoder().encode(JSON.stringify(json));const jl=(js.length+3)&~3,bl=(bin.length+3)&~3;
  const glb=new Uint8Array(12+8+jl+8+bl),dv=new DataView(glb.buffer);
  dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,glb.length,true);
  dv.setUint32(12,jl,true);dv.setUint32(16,0x4E4F534A,true);glb.set(js,20);for(let i=js.length;i<jl;i++)glb[20+i]=32;
  dv.setUint32(20+jl,bl,true);dv.setUint32(24+jl,0x004E4942,true);glb.set(bin,28+jl);
  const ld=new GLTFLoader();ld.setMeshoptDecoder(MeshoptDecoder);
  const g=await ld.parseAsync(glb.buffer,'');
  const root=g.scene;
  // centre on the robot's footprint, sitting on the ground
  const bb=new THREE.Box3().setFromObject(root),c=bb.getCenter(V3());
  root.position.set(-c.x,-bb.min.y,-c.z);rob.add(root);rob.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh)return;const n=o.name||o.parent.name||'';
    o.material=matFor(n).clone();o.material.transparent=true;o.castShadow=o.receiveShadow=true;
    const k=GROUPS.find(([,f])=>f(n))[0];
    // re-parent each solid under a holder so it can drop in on its own
    const h=new THREE.Group();const wp=o.getWorldPosition(V3()),wq=o.getWorldQuaternion(new THREE.Quaternion());
    o.userData.k=k;o.userData.n=n;parts[k].push(o);TOTAL++});
  for(const k of order){const box=new THREE.Box3();parts[k].forEach(o=>box.expandByObject(o));anchor[k]=box}
  for(const k of order)parts[k].forEach(o=>{o.userData.p0=o.position.clone();o.userData.w0=o.getWorldPosition(V3())});
  ready=true;size();
})().catch(e=>{console.error(e)});

// ---------- timeline ----------
const steps=[...document.querySelectorAll('#uvsteps li')];
const cuts=[0,.1,.2,.32,.4,.5,.58,.72,1.01];
const out=id=>document.getElementById(id);
const real=out('uv-real'),rcap=out('uv-cap'),inset=out('uv-inset');
const UP=V3(0,1,0),tmp=V3();
function fade(list,t,dy=45){for(const o of list){o.visible=t>0;
  // lift in world space, then back into the part's own frame
  tmp.copy(o.userData.w0).addScaledVector(UP,(1-ease(t))*dy);o.parent.worldToLocal(tmp);o.position.copy(tmp);
  o.material.opacity=cl(t*2);o.material.depthWrite=t>.99}}
const dummy=new THREE.PerspectiveCamera();
const CC=V3(-15,30,0);
function orbit(p,o){const k=cl(p/.86),ph=lerp(-2.3,.75,k),dist=lerp(820,780,k)*Math.max(1,1.1/cam.aspect),h=lerp(520,400,k)*Math.max(1,.9/cam.aspect);
  o.position.set(CC.x+Math.cos(ph)*dist,h,CC.z+Math.sin(ph)*dist);o.up.set(0,1,0);o.lookAt(CC)}
let fovPhoto=40;
const names=['Carbon bottom plate','Printed frame','Drive pods','Battery','Lifter servo','Carbon top plate','Lift arm and forks','Ready to fight'];
const counted=k=>{let n=0;for(const j of order){n+=parts[j].length;if(j===k)break}return n};
function pose(p){
  if(!ready)return;
  const ts=[[.005,.075],[.105,.175],[.205,.3],[.325,.385],[.405,.475],[.505,.565],[.585,.68]];
  order.forEach((k,i)=>fade(parts[k],seg(p,...ts[i]),k==='top'?60:45));
  // the arm swings down from the lifted position as it lands
  const si=Math.max(0,cuts.findIndex((c,i)=>p>=c&&p<cuts[i+1]));
  let placed=0;order.forEach((k,i)=>{if(p>=ts[i][1]-.01)placed+=parts[k].length});
  out('uv-p').textContent=names[Math.min(si,7)];
  out('uv-b').textContent=`${placed} of ${TOTAL}`;
  steps.forEach((li,i)=>{li.classList.toggle('on',p>=cuts[i]&&p<cuts[i+1]);li.classList.toggle('done',p>=cuts[i+1])});
  orbit(p,cam);
  if(cam.fov!==30){cam.fov=30;cam.updateProjectionMatrix()}
  cam.updateMatrixWorld();
  const cf=1-seg(p,.72,.76),top=k=>{const b=anchor[k];return b?V3((b.min.x+b.max.x)/2,b.max.y+4,(b.min.z+b.max.z)/2):null};
  const at=(k,fx,fz)=>{const b=anchor[k];return b?V3(lerp(b.min.x,b.max.x,fx),b.max.y+4,lerp(b.min.z,b.max.z,fz)):null};
  place('a',top('bottom'),'Carbon fibre bottom plate',win(p,.02,.1)*cf);
  place('b',at('frame',.3,.5),'Printed frame',win(p,.12,.2)*cf);
  place('c',at('drive',.85,.05),'Foam wheels',win(p,.22,.32)*cf);
  place('c2',at('drive',.2,.95),'Max V2 gearmotors',win(p,.24,.32)*cf);
  place('d',top('batt'),'1100 mAh 4S LiPo',win(p,.33,.4)*cf);
  place('e',top('servo'),"Just 'Cuz 32 kg servo",win(p,.42,.5)*cf);
  place('f',at('top',.5,.15),'Carbon fibre top plate',win(p,.52,.58)*cf);
  place('g',at('arm',.12,.5),'Lift arm, steel tips',win(p,.6,.72)*cf);
  place('h',at('arm',.08,.08),'Printed forks',win(p,.62,.72)*cf);
  const f=cl((p-.86)/.1);if(real){real.style.opacity=f;rcap.style.opacity=f}R.domElement.style.opacity=1-f*.9;
  if(inset)inset.style.opacity=win(p,.6,.72,.03);
}
function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;
  // object-fit: contain on the photo: keep its vertical field when the box is wider, scale it when narrower
  const ph=Math.min(h,w/CAMP.aspect);fovPhoto=2*Math.atan(Math.tan(CAMP.vfov/2*D)*h/ph)/D;cam.updateProjectionMatrix();cur!==undefined&&(pose(cur),R.render(S0,cam))}
let cur;
new ResizeObserver(size).observe(host);size();
const target=()=>{const r=sec.getBoundingClientRect(),span=r.height-innerHeight;return span>0?cl(-r.top/span):0};
cur=target()||0;let vis=false;
new IntersectionObserver(es=>vis=es[0].isIntersecting).observe(sec);
R.setAnimationLoop(()=>{if(!vis)return;const t=target();cur=reduce?t:cur+(t-cur)*.12;pose(cur);R.render(S0,cam)});
window.__uv={cam,rob,parts,anchor,S0,R,pose:p=>{cur=p;pose(p);R.render(S0,cam)}};
}
