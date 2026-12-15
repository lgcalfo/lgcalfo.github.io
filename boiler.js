import * as THREE from 'three';
import {studio,castAll,shadowCatcher,tyre,cab,boomSection,hookBlock,grille,varioBallast} from './cranekit.js';
{
// Boiler pick between buildings. Feet throughout. +x east, +z south, +y up.
// Plan positions are traced from Lincoln's lift plan (img/boiler-plan.jpg) at 4.375 px per foot, origin on the
// crane's slewing centre (the centre of the tail swing circle, px 433,359). Dimensions shown are the ones printed
// on that drawing: R80', 58'-8", 28' and 5'-4". Buildings are 35 ft (from Lincoln). Boom length is not on the plan;
// it is set by eye from the side view and is not quoted anywhere on the page.
const sec=document.getElementById('boiler'),host=document.getElementById('boilc');
if(sec&&host){
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;
host.prepend(R.domElement);
const S0=new THREE.Scene();
S0.add(new THREE.HemisphereLight(0xeef5ff,0x0a2f57,1.3));
const sun=new THREE.DirectionalLight(0xffffff,1.9);sun.position.set(-120,300,160);S0.add(sun);
const fill=new THREE.DirectionalLight(0xbfd8ff,.55);fill.position.set(200,120,-220);S0.add(fill);
studio(R,S0,sun,240,900);sun.target.position.set(40,0,40);S0.add(sun.target);
const cam=new THREE.PerspectiveCamera(30,1,2,6000);
const D=Math.PI/180,Up=new THREE.Vector3(0,1,0),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const cl=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2;
const seg=(p,a,b)=>ease(cl((p-a)/(b-a))),win=(p,a,b,f=.025)=>cl(Math.min((p-a)/f,(b-p)/f));

// ---------- drawing to world ----------
const IMW=1172,IMH=776,PX=4.375,OX=433,OY=359;
const W=(px,py)=>[(px-OX)/PX,(py-OY)/PX];

// ---------- materials and helpers ----------
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.12,...o});
const mOr=M(0xe0631c),mOr2=M(0xc4521a),mGrey=M(0x8b939c),mDark=M(0x1f2731),mBlack=M(0x15191f,{roughness:.75}),
  mTire=M(0x121519,{roughness:.95}),mRim=M(0xc3ced9,{metalness:.6,roughness:.35}),mGlass=M(0x0d2236,{roughness:.1,metalness:.7}),
  mWhite=M(0xeceff2),mSteel=M(0xa9b8c8,{metalness:.6,roughness:.3}),mMat=M(0x5a4a38,{roughness:.95}),mYel=M(0xffc23a),
  mWall=M(0x3c4652,{roughness:.85}),mRoof=M(0x59636f,{roughness:.9}),mBoil=M(0xd7dde3,{metalness:.35,roughness:.4}),mBoil2=M(0x7d8792,{metalness:.4,roughness:.5});
const edge=new THREE.LineBasicMaterial({color:0x0a2f57,transparent:true,opacity:.14});
const E=(g,o,t=30)=>{o.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,t),edge));return o};
const box=(w,h,d,m,x,y,z,p,ed=true)=>{const g=new THREE.BoxGeometry(w,h,d),o=new THREE.Mesh(g,m);ed&&E(g,o);o.position.set(x,y,z);p&&p.add(o);return o};
const cyl=(r,h,m,p,sg=20,r2=r,ed=false)=>{const g=new THREE.CylinderGeometry(r,r2,h,sg),o=new THREE.Mesh(g,m);ed&&E(g,o);p&&p.add(o);return o};
const wheel=(x,z,p)=>{const r=2.15,w=1.55,t=tyre(r,w);t.rotation.x=Math.PI/2;t.position.set(x,r,z);p.add(t);return [t]};
const canvasTex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};

// ground: blueprint grid that fades out well before its edge, so there is no horizon line
const gTex=canvasTex(1024,1024,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(12,53,96,.95)');g.addColorStop(.6,'rgba(12,53,96,.75)');g.addColorStop(1,'rgba(12,53,96,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-atop';x.strokeStyle='rgba(217,236,255,.10)';x.lineWidth=1;
  for(let i=0;i<=w;i+=16){x.beginPath();x.moveTo(i+.5,0);x.lineTo(i+.5,h);x.stroke();x.beginPath();x.moveTo(0,i+.5);x.lineTo(w,i+.5);x.stroke()}});
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(640,640),new THREE.MeshBasicMaterial({map:gTex,transparent:true,depthWrite:false}));
gnd.rotation.x=-Math.PI/2;gnd.position.set(30,0,10);gnd.renderOrder=-1;S0.add(gnd);

// ---------- plan linework (draws itself in) ----------
const lineMat=new THREE.LineBasicMaterial({color:0xe4f1ff,transparent:true,opacity:.85});
const dimMat=new THREE.LineBasicMaterial({color:0xff7a1a,transparent:true});
const drawn=[];
function linework(pts,mat,y=.15){const a=[];for(let i=0;i<pts.length-1;i++)a.push(pts[i][0],y,pts[i][1],pts[i+1][0],y,pts[i+1][1]);
  const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(a,3));const l=new THREE.LineSegments(g,mat);S0.add(l);l.userData.n=a.length/3;drawn.push(l);return l}
const rectPts=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]];
const arrow=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,s=2.2;
  const head=(p,d)=>[[p[0]-d*ux*s-uz*s*.45,p[1]-d*uz*s+ux*s*.45],p,[p[0]-d*ux*s+uz*s*.45,p[1]-d*uz*s-ux*s*.45]];
  return [[...head(a,-1)],[a,b],[...head(b,1)]]};

// buildings, traced from the drawing (px rectangles); Lincoln: all 35 ft tall
const BLD=[
 {px:[195,66,852,242],h:35},   // north block
 {px:[197,250,318,633],h:35},  // west block, 5'-4" past the tail swing
 {px:[543,390,704,479],h:35},  // low block beside the carrier
 {px:[441,495,1050,900],h:35}];// the block the boom reaches over
// insulated metal panel walls: a seam every 3 ft, a darker base course and a coping band
const panelTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,256,512);for(let i=0;i<256;i+=32){x.fillStyle='rgba(0,0,0,.16)';x.fillRect(i,0,2,512);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(i+2,0,1,512)}
  x.fillStyle='rgba(0,0,0,.28)';x.fillRect(0,512-44,256,44);x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,0,256,10);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t})();
const wallMat=(len,h)=>{const m=mWall.clone();m.map=panelTex.clone();m.map.needsUpdate=true;m.map.repeat.set(len/24,1);return m};
const blds=BLD.map(b=>{const [x0,z0]=W(b.px[0],b.px[1]),[x1,z1]=W(b.px[2],b.px[3]);
  const g=new THREE.BoxGeometry(x1-x0,b.h,z1-z0);g.translate(0,b.h/2,0);
  const wx=wallMat(z1-z0,b.h),wz=wallMat(x1-x0,b.h);
  const o=new THREE.Mesh(g,[wx,wx,mRoof,wz,wz,wz]);E(g,o);o.position.set((x0+x1)/2,0,(z0+z1)/2);S0.add(o);
  linework(rectPts(x0,z0,x1,z1),lineMat);
  // roof parapet and a few rooftop units for scale
  const top=new THREE.Group();o.add(top);top.position.y=b.h;
  const w=x1-x0,d=z1-z0;
  for(const [sx,sz] of [[-.5,0],[.5,0]])box(.6,1.6,d,mWall,sx*w-sx*.3,.8,0,top,false);
  for(const [sx,sz] of [[0,-.5],[0,.5]])box(w,1.6,.6,mWall,0,.8,sz*d-sz*.3,top,false);
  return Object.assign(o,{h:b.h,x0,x1,z0,z1})});
const B4=blds[3];
// rooftop units on the north block, for scale
for(const [x,z] of [[10,-48],[40,-52],[70,-46]])box(8,4,6,mBoil2,x-blds[0].position.x,blds[0].h+2,z-blds[0].position.z,blds[0]);

// dimension lines printed on the drawing
const dims=[];
{ // 58'-8": north block face to the south line, measured on the west side
  const x=W(150,0)[0],a=[x,blds[0].z1],b=[x,W(0,497)[1]];
  arrow(a,b).forEach(p=>linework(p,dimMat,.2));dims.push({k:'gap',p:V3(x-6,.5,(a[1]+b[1])/2),t:`58'-8"`});
  linework([[x-3,a[1]],[blds[1].x0-1,a[1]]],lineMat);}
{ // 28': west block to the boiler block
  const z=W(0,732)[1],a=[blds[1].x1,z],b=[B4.x0,z];
  arrow(a,b).forEach(p=>linework(p,dimMat,.2));dims.push({k:'w28',p:V3((a[0]+b[0])/2,.5,z+4),t:`28'`});}

// ---------- the crane: all-terrain, orange superstructure, front of the carrier to the east ----------
const crane=new THREE.Group();S0.add(crane);
const car=new THREE.Group();crane.add(car);
const DECK=6.6;
box(58,2.4,8.6,mGrey,16,4.2,0,car);                                   // frame and deck
box(58.4,.5,8.8,mDark,16,5.55,0,car);
{const c=cab(5.8,5.6,8.4,mOr,{rake:1.4,sill:2.4,mirrors:[-1,1]});c.position.set(46.6,5.1,0);car.add(c)} // carrier cab
box(.6,1.6,8.8,mDark,49.6,3.4,0,car);                                  // bumper
for(const z of [-3.6,3.6])box(.1,.5,1,M(0xfff2c0,{emissive:0xfff2c0,emissiveIntensity:.6}),49.95,4.3,z,car,false);
const wheels=[];for(const x of [-10,-5.2,22,27,32,37.4])for(const s of [-1,1])wheels.push(...wheel(x,s*3.7,car));
for(const s of [-1,1]){box(9,2,1.2,mDark,8,4.2,s*4.5,car);const t=cyl(1.1,5,mSteel,car,16);t.rotation.z=Math.PI/2;t.position.set(16,3.6,s*4.4)}
// outriggers: beams out to the mats drawn on the plan
const OXs=[-15.8,18.8],OZ=17.3,outs=[];
for(const x of OXs){box(2.6,2.2,8.8,mOr2,x,4.4,0,car);
  for(const s of [-1,1]){const beam=box(1.9,1.6,13,mOr,x,4.4,0,car);const jack=new THREE.Group();car.add(jack);
    const tb=cyl(.75,2.4,mOr,jack,16);tb.position.y=-.4;const rod=cyl(.45,1,mSteel,jack,14);const pad=cyl(1.5,.4,mDark,jack,24);
    const mat=box(4.5,.5,13,mMat,x,.25,s*OZ,crane);mat.visible=false;
    outs.push({beam,jack,rod,pad,mat,s,x})}}
// superstructure
const sup=new THREE.Group();sup.position.set(0,DECK,0);car.add(sup);
cyl(4.8,1.2,mDark,sup,40).position.y=.6;
box(17,3.6,8.4,mOr,-3,3,0,sup);                                      // revolving frame
const cw=new THREE.Group();sup.add(cw);
// LTM 1650-8.1 VarioBallast at its 6.4 m (21 ft) radius: slab tips on the 21 ft tail swing from the lift plan.
// The crane drives in without it and rigs it itself (see the ballast build below).
const VB=varioBallast(3.28084,{paint:mOr});VB.g.position.y=1.2;VB.setRadius(21);cw.add(VB.g);
box(6,4.4,2.4,mOr2,-11.5,3.4,0,sup);box(5,2.2,2.4,mOr2,-15.6,2.3,0,sup);
const ccab=new THREE.Group();ccab.position.set(3.6,1.4,-5.4);sup.add(ccab);
{const c=cab(6.4,5.6,3.4,mOr,{rake:1.5,sill:1.8,mirror:false,beacon:false});ccab.add(c)}
// boom: base + 3 telescopic sections, pivot at the front of the revolving frame
const PIV=V3(3.5,5.2,0),LMIN=46,LMAX=140,SL=44,EXT=(LMAX-LMIN)/3;
const boom=new THREE.Group();boom.position.copy(PIV);sup.add(boom);
const secDim=[[4.6,3.6],[4.0,3.1],[3.45,2.6],[2.9,2.15]];
const secs=secDim.map(([h,w],i)=>{const g=new THREE.Group();boom.add(g);
  const bs=boomSection(SL,h,w,i?mOr2:mOr,{collar:mOr});g.add(bs);return g});
box(6,5.6,4.4,mOr,1.2,-.6,0,boom);
const head=new THREE.Group();boom.add(head);
box(3.4,3.6,2.8,mOr,.6,-.3,0,head);for(const z of [-.6,0,.6]){const sh=cyl(1.2,.25,mDark,head,20);sh.rotation.x=Math.PI/2;sh.position.set(2.2,-1.8,z)}
const lufT=cyl(.95,1,mOr,sup,16),lufR=cyl(.6,1,mSteel,sup,14);
const lA=V3(9,2.2,0),lB=V3(20,-2.4,0);
// hook block and hoist lines
const hook=new THREE.Group();S0.add(hook);
{const hb=hookBlock(2.6);hb.position.y=1.13;hook.add(hb)}
const ropeMat=new THREE.LineBasicMaterial({color:0xdfe9f3});
const ropes=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(4*6),3)),ropeMat);S0.add(ropes);
const setSeg=(l,i,a,b)=>{const p=l.geometry.attributes.position;p.setXYZ(i*2,a.x,a.y,a.z);p.setXYZ(i*2+1,b.x,b.y,b.z);p.needsUpdate=true};


// ---------- ballast build: the crane arrives unballasted and rigs its own VarioBallast off two flatbeds ----------
// Sequence (Liebherr / model manual): outriggers set and level; frame lifted onto the carrier deck behind the turntable;
// slabs stacked on the receptacle plates alternating sides (max 10 t difference per side); the superstructure slews back
// over the stacks and the ballasting cylinders lift the assembly and pin it; then the swing arms go out to the working radius.
const BH=2.0,FOLD_X=-9.5;
const parts=[];VB.g.traverse(o=>{if(o.isMesh)parts.push(o)});
const fr=VB.frame.children,[BL,BR]=VB.stacks;
const PICKS=[[...fr,BL.arm,BL.cyl,BR.arm,BR.cyl],[BL.base,BL.tip,BL.list[0]],[BR.base,BR.tip,BR.list[0],BR.list[1]],[BL.list[1],BL.list[2]],
  [BR.list[2],BR.list[3]],[BL.list[3],BL.list[4]],[BR.list[4],BR.list[5]],[BL.list[5],BL.list[6],BL.stud],[BR.list[6],BR.stud]];
// reference pose for the deck positions: crane parked and jacked, superstructure straight, ballast folded and lowered
const flat=new THREE.Matrix4();
car.position.set(0,.6,0);sup.rotation.y=0;cw.rotation.y=0;cw.position.y=-BH;VB.place(21,1);crane.updateMatrixWorld(true);
const trucks=new THREE.Group();S0.add(trucks);
const TRK=[{z:-2,x0:58},{z:-15.5,x0:60}],DECKY=5.0;
const spots=[[0,64],[0,74],[0,84],[0,94],[0,103.5],[1,66],[1,76],[1,86],[1,96]];
const carry=PICKS.map((list,i)=>{
  const g=new THREE.Group();S0.add(g);const inv=new THREE.Matrix4().copy(VB.g.matrixWorld).invert();
  const box3=new THREE.Box3();for(const m of list){m.geometry.computeBoundingBox();box3.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))}
  const c=box3.getCenter(V3()),base=V3(c.x,box3.min.y,c.z),top=box3.max.y-box3.min.y;
  for(const m of list){const k=m.clone();k.matrixAutoUpdate=false;k.matrix.copy(m.matrixWorld).premultiply(flat.makeTranslation(-base.x,-base.y,-base.z));g.add(k)}
  const [ti,x]=spots[i];return {g,list,deck:base,top,truck:ti,spot:V3(x,DECKY,TRK[ti].z)}});
for(const t of TRK){const tg=new THREE.Group();trucks.add(tg);t.g=tg;
  box(48,1.1,8.5,mGrey,t.x0+24,4.45,t.z,tg);box(48.2,.25,8.6,mDark,t.x0+24,4.95,t.z,tg,false);
  box(10,1.6,8.5,mGrey,t.x0+51,5.4,t.z,tg);                                               // gooseneck
  for(const x of [t.x0+3,t.x0+7.5,t.x0+12])for(const s of [-1,1]){const w=tyre(1.7,1.2);w.rotation.x=Math.PI/2;w.position.set(x,1.7,t.z+s*3.2);tg.add(w)}
  box(20,1.4,7.8,mDark,t.x0+60,3,t.z,tg);                                                 // tractor frame
  {const c=cab(6.4,6.6,8,mWhite,{rake:1,sill:2.4,mirrors:[-1,1]});c.rotation.y=Math.PI;c.position.set(t.x0+66,3.6,t.z);tg.add(c)}
  for(const x of [t.x0+54,t.x0+58.5,t.x0+67])for(const s of [-1,1]){const w=tyre(1.7,1.2);w.rotation.x=Math.PI/2;w.position.set(x,1.7,t.z+s*3.2);tg.add(w)}}
const chains=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(4*6),3)),new THREE.LineBasicMaterial({color:0xd9dde2}));S0.add(chains);
car.position.set(0,0,0);cw.position.y=0;VB.place(21,0);
// boom kinematics for the build: reach of the hook from the slewing centre, and the angle that gives a reach
const LB=106,BEXT=LB-LMIN;
const reach=(a,L)=>PIV.x+(L+.8)*Math.cos(a)+2*Math.sin(a);
const angFor=(r,L)=>{let a=Math.acos(Math.min(1,Math.max(-1,(r-PIV.x)/(L+.8))));for(let i=0;i<20;i++){const f=reach(a,L)-r,d=-(L+.8)*Math.sin(a)+2*Math.cos(a);a-=f/d}return Math.min(a,1.45)};
const lenFor=r=>Math.max(LMIN,Math.min(LMAX,(r-PIV.x)/Math.cos(.55)-.8));
const slewTo=(x,z)=>Math.atan2(-z,x);
const HY=46;
const A0=.33,B0=.55;
// ---------- the boiler on the roof, under the 80 ft hook point ----------
const [tdx,tdz]=W(590,680),tl=Math.hypot(tdx,tdz),DIR=V3(tdx/tl,0,tdz/tl),RAD=80;
const TIP=DIR.clone().multiplyScalar(RAD);
const boiler=new THREE.Group();boiler.position.set(TIP.x,B4.h+1.6,TIP.z);boiler.rotation.y=-Math.atan2(DIR.z,DIR.x)+Math.PI/2;S0.add(boiler);
box(9,.6,15,mDark,0,.3,0,boiler);
{const g=new THREE.CylinderGeometry(3.4,3.4,13,28);g.rotateX(Math.PI/2);const o=new THREE.Mesh(g,mBoil);E(g,o,40);o.position.set(0,4,0);boiler.add(o)}
box(7.4,7.4,1.2,mBoil2,0,4,-7.1,boiler);box(4,3,2.4,mBoil2,0,3.4,-8.6,boiler);
const stk=cyl(1,7,mBoil2,boiler,16);stk.position.set(0,10,4.6);
for(const x of [-3.6,3.6])for(const z of [-5.5,5.5])box(.5,.9,.5,mYel,x,7.7,z,boiler,false);
const BTOP=B4.h+1.6+8.2;

// ---------- radius circles ----------
function ringLine(r,mat,y){const pts=[];for(let i=0;i<=240;i++){const a=i/240*Math.PI*2;pts.push(V3(Math.cos(a)*r,y,Math.sin(a)*r))}
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),mat);l.computeLineDistances();S0.add(l);return l}
const r80=ringLine(RAD,new THREE.LineDashedMaterial({color:0xff7a1a,dashSize:3,gapSize:2}),.3);
const TAIL=21;
const rTail=ringLine(TAIL,new THREE.LineDashedMaterial({color:0xffc23a,dashSize:1.4,gapSize:1}),.35);
const radL=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6),3)),new THREE.LineBasicMaterial({color:0xff7a1a}));S0.add(radL);
const clrL=linework([[-TAIL,0],[blds[1].x1,0]],new THREE.LineBasicMaterial({color:0xffc23a,transparent:true}),.4);drawn.pop();
// slew-centre mark: drawn with the plan, like the drawing's cross
linework([[-4,0],[4,0]],lineMat);linework([[0,-4],[0,4]],lineMat);

// ---------- callouts ----------
const tags={};
['gap','w28','clr','tail','r80','boom','boil'].forEach(k=>{const d=document.createElement('div');d.className='ctag';host.appendChild(d);tags[k]=d});
const VV=V3();
function place(k,p,txt,show){const d=tags[k];if(show<=0.01){d.style.opacity=0;return}
  VV.copy(p).project(cam);if(VV.z>1||Math.abs(VV.x)>1.05||Math.abs(VV.y)>1.05){d.style.opacity=0;return}
  const w=host.clientWidth,h=host.clientHeight;
  d.style.transform=`translate(${(VV.x+1)/2*w}px,${(1-VV.y)/2*h}px) translate(-50%,-50%)`;
  if(d.textContent!==txt)d.textContent=txt;d.style.opacity=show}

// ---------- camera ----------
// one orbit rig (target, azimuth, elevation, distance, fov) so the move from the plan view into 3D is a smooth tilt.
// Plan pose: straight down, framed so the world lines up with the drawing shown with object-fit: contain and 16px padding.
const PFOV=14,TGT=V3(),PL={t:V3(),az:Math.PI/2,el:89.95*D,d:600,fov:PFOV};
function fitPlan(){const w=host.clientWidth,h=host.clientHeight,k=Math.min((w-32)/IMW,(h-32)/IMH);
  const visH=h/(k*PX),[cx,cz]=W(IMW/2,IMH/2);PL.t.set(cx,0,cz);PL.d=visH/2/Math.tan(PFOV/2*D)}
const OB={t:V3(14,12,18)};
function rig(t,az,el,d,fov){cam.position.set(t.x+Math.cos(el)*Math.cos(az)*d,t.y+Math.sin(el)*d,t.z+Math.cos(el)*Math.sin(az)*d);
  cam.up.set(0,1,0);if(el>89*D)cam.up.set(-Math.cos(az),0,-Math.sin(az));cam.lookAt(t);
  if(Math.abs(cam.fov-fov)>1e-4){cam.fov=fov;cam.updateProjectionMatrix()}}
// ---------- timeline ----------
const steps=[...document.querySelectorAll('#bsteps li')],cuts=[0,.0786,.157,.251,.33,.55,.736,.829,1.01];
const out=id=>document.getElementById(id);
const real=out('b-real'),rcap=out('b-cap'),ins=out('b-ins');
const T=V3(),Q=V3(),P=V3();
const ALPHA=(()=>{let a=Math.acos((RAD-PIV.x)/LMAX);for(let i=0;i<30;i++){const r=PIV.x+(LMAX+.8)*Math.cos(a)+2*Math.sin(a);a+=(r-RAD)/((LMAX+.8)*Math.sin(a))}return a})(),SLEW=-Math.atan2(DIR.z,DIR.x);
const fmtFt=f=>{const t=Math.round(f*12),ft=Math.floor(t/12),i=t%12;return i?`${ft} ft ${i} in`:`${ft} ft`};
const angW=(a,b,t)=>{const d=((b-a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t};
function ballast(P){ // state of the ballast build at raw progress P (inside A0..B0)
  const t=(P-A0)/(B0-A0),aH=.62;
  const st={t,sw:0,al:0,ext:0,hy:null,att:-1,fold:1,cwY:-BH,placed:0,trx:lerp(150,0,seg(t,0,.1))};
  const pre=seg(t,.04,.12);st.al=aH*pre;st.ext=0;st.hyK=pre;
  const n=PICKS.length,c0=.12,c1=.82,d=(c1-c0)/n;
  const tgt=i=>{const c=carry[i],sx=c.spot.x,sz=c.spot.z,dx=c.deck.x,dz=c.deck.z,rt=Math.hypot(sx,sz),LT=lenFor(rt);
    return {swT:slewTo(sx,sz),alT:angFor(rt,LT),exT:LT-LMIN,swD:slewTo(dx,dz),alD:angFor(Math.hypot(dx,dz),LMIN),exD:0,topT:DECKY+c.top+5,topD:c.deck.y+c.top+5}};
  if(t>=c0){
    let k=Math.min(n-1,Math.floor((t-c0)/d)),u=cl((t-c0-k*d)/d);if(t>=c1){k=n-1;u=1}
    const T=tgt(k),prev=k?tgt(k-1):null,s0=prev?prev.swD:0,a0=prev?prev.alD:aH;
    st.hyK=1;st.placed=k+(u>=.9?1:0);
    if(u<.25){const e1=seg(u,0,.12),e2=seg(u,.12,.25);st.sw=angW(s0,T.swT,e1);st.al=lerp(a0,T.alT,e2);st.ext=lerp(0,T.exT,e2);st.hy=HY}
    else if(u<.45){st.sw=T.swT;st.al=T.alT;st.ext=T.exT;const e=u<.35?seg(u,.25,.35):1-seg(u,.35,.45);st.hy=lerp(HY,T.topT,e);if(u>=.3)st.att=k}
    else{const e1=seg(u,.45,.58),e2=seg(u,.58,.75);st.sw=angW(T.swT,T.swD,e2);st.al=lerp(T.alT,T.alD,e1);st.ext=lerp(T.exT,0,e1);
      st.hy=u<.75?HY:u<.9?lerp(HY,T.topD,seg(u,.75,.9)):lerp(T.topD,HY,seg(u,.9,1));if(u<.9)st.att=k}
    if(t>=c1){const e=seg(t,c1,.9);st.sw=angW(T.swD,0,e);st.al=lerp(T.alD,0,e);st.ext=0;st.hy=null;st.hyK=1-e}
  }
  st.cwY=-BH*(1-seg(t,.9,.94));st.fold=1-seg(t,.94,1);
  if(t>.9)st.trx=lerp(0,170,seg(t,.9,1));
  return st}
function pose(RP){
  const p=RP<A0?RP*.42/A0:RP<B0?.42:.42+(RP-B0)*.58/(1-B0),inB=RP>A0&&RP<B0,bs=inB?ballast(RP):null;
  // 1. plan draws in
  const kd=seg(p,0,.1);
  drawn.forEach((l,i)=>{const s=cl(kd*1.6-i/drawn.length*.6);l.geometry.setDrawRange(0,Math.floor(l.userData.n*s/2)*2)});
  dimMat.opacity=1-seg(p,.42,.5)*.6;lineMat.opacity=.85;
  // 2. buildings rise
  const kb=seg(p,.1,.2);blds.forEach((b,i)=>{const t=cl(kb*1.5-i*.15);b.scale.y=Math.max(.001,ease(t));b.visible=t>0});
  boiler.visible=kb>.9;boiler.scale.setScalar(Math.max(.001,seg(p,.17,.21)));
  // 3. drive in from the east
  const kc=seg(p,.2,.32);crane.visible=p>.19;
  car.position.x=lerp(170,0,kc);wheels.forEach(w=>{w.rotation.y=-(car.position.x)/2.15});
  // 4. outriggers out and down onto the mats
  const k4=seg(p,.32,.42),e=cl(k4*1.8),j=cl(k4*2-1);
  car.position.y=j*.6;
  for(const o of outs){const reach=lerp(4.4,OZ,e);o.beam.position.z=o.s*(reach-6.3);
    const len=lerp(.5,4.6,j);o.jack.position.set(o.x,5.2,o.s*reach);o.rod.scale.y=len;o.rod.position.y=-len/2-.6;o.pad.position.y=-len-.8;o.mat.visible=e>.95}
  rTail.visible=clrL.visible=p>.38&&p<.86&&!inB;rTail.material.opacity=1;
  // 5. raise and telescope, 6. swing over the roof
  let al=lerp(0,ALPHA,seg(p,.42,.5)),ext=lerp(0,LMAX-LMIN,seg(p,.47,.54));if(bs){al=bs.al;ext=bs.ext}
  const e1=Math.min(ext,EXT),e2=Math.min(Math.max(ext-EXT,0),EXT),e3=Math.max(ext-2*EXT,0);
  secs[1].position.x=e1;secs[2].position.x=e1+e2;secs[3].position.x=e1+e2+e3;
  const L=LMIN+ext;head.position.x=L-1.4;
  const sw=bs?bs.sw:lerp(0,SLEW,seg(p,.54,.66));sup.rotation.y=sw;boom.rotation.z=al;
  crane.updateMatrixWorld(true);
  { const a=lA.clone(),b=sup.worldToLocal(boom.localToWorld(lB.clone())),dv=b.clone().sub(a),dl=dv.length(),dn=dv.clone().normalize(),q=new THREE.Quaternion().setFromUnitVectors(Up,dn);
    lufT.scale.y=dl*.58;lufT.position.copy(a).addScaledVector(dn,dl*.29);lufT.quaternion.copy(q);
    lufR.scale.y=dl*.5;lufR.position.copy(b).addScaledVector(dn,-dl*.25);lufR.quaternion.copy(q)}
  const tip=boom.localToWorld(T.set(L+.8,-2,0));
  // 7. hook comes down over the boiler
  let hy=Math.max(tip.y-14,8);hy=lerp(hy,BTOP+4,seg(p,.66,.76));
  // ballast: parts on the trucks, on the hook, or pinned in place
  const done=RP>=B0,before=RP<=A0;
  trucks.visible=inB;cw.rotation.y=bs?-sw:0;cw.position.y=bs?bs.cwY:0;VB.place(21,bs?bs.fold:0);
  if(bs){trucks.position.x=bs.trx;hy=bs.hy==null?lerp(hy,HY,bs.hyK):bs.hy}
  PICKS.forEach((list,i)=>{const on=done||(bs&&i<bs.placed);for(const m of list)m.visible=!before&&on;
    const c=carry[i];c.g.visible=!!bs&&!on;
    if(bs&&!on){if(bs.att===i)c.g.position.set(tip.x,hy-5-c.top,tip.z);else c.g.position.copy(c.spot);c.g.position.x+=trucks.position.x}});
  chains.visible=!!bs&&bs.att>=0;
  if(chains.visible){const c=carry[bs.att],y0=hy-1.9,yt=c.g.position.y+c.top;let i=0;
    for(const [a,b] of [[-2.5,-2.5],[2.5,-2.5],[-2.5,2.5],[2.5,2.5]])setSeg(chains,i++,V3(tip.x,y0,tip.z),V3(c.g.position.x+a,yt,c.g.position.z+b))}
  hook.position.set(tip.x,hy,tip.z);hook.rotation.y=sw;
  for(let i=0;i<4;i++){const z=-.6+i*.4;setSeg(ropes,i,boom.localToWorld(Q.set(L+.8,-2.6,z)),P.set(tip.x+z*.6*Math.sin(sw),hy+3.6,tip.z+z*.6*Math.cos(sw)))}
  ropes.visible=p>.44||inB;hook.visible=p>.2;
  const rad=Math.hypot(tip.x,tip.z);
  // radius line and the 80 ft circle drawn as the boom swings
  const pa=radL.geometry.attributes.position;pa.setXYZ(0,0,.35,0);pa.setXYZ(1,tip.x,.35,tip.z);pa.needsUpdate=true;radL.visible=p>.5&&p<.9;
  const kr=seg(p,.55,.66);r80.visible=kr>0;r80.geometry.setDrawRange(0,Math.floor(241*kr));
  // callouts
  const plan=1-seg(p,.12,.18),late=1-seg(p,.78,.84);
  place('gap',dims[0].p,dims[0].t,win(p,.05,.2));
  place('w28',dims[1].p,dims[1].t,win(p,.06,.16));
  place('clr',T.set((-TAIL+blds[1].x1)/2,2,0),`5'-4" tail swing to the wall`,win(p,.37,.84)*late*(RP<A0||RP>=B0?1:0));
  place('r80',P.copy(DIR).multiplyScalar(RAD*.55).setY(2),`80 ft radius`,win(p,.58,.84)*late);
  place('boil',T.set(TIP.x,BTOP+2,TIP.z),'Boiler',win(p,.7,.84)*late);
  // readouts
  steps.forEach((li,i)=>{li.classList.toggle('on',RP>=cuts[i]&&RP<cuts[i+1]);li.classList.toggle('done',RP>=cuts[i+1])});
  out('bbar').style.width=(p*100)+'%';
  // camera: plan view, tilt into 3D and orbit, then settle back onto the plan to match the drawing
  const ko=cl((p-.18)/.62),obAz=lerp(-.22,.42,ko),obEl=lerp(42,36,ko)*D,obD=340*Math.max(1,1.15/cam.aspect);
  OB.t.y=12+30*seg(p,.44,.66);
  const kIn=seg(p,.1,.22),kOut=seg(p,.76,.86),k=Math.min(kIn,1-kOut);
  TGT.lerpVectors(PL.t,OB.t,k);
  const wB=Math.min(seg(RP,A0,A0+.025),1-seg(RP,B0-.025,B0));TGT.x+=40*wB;TGT.y+=4*wB;
  // keep the plan's screen-up (north) while tilting: start from az 90deg, el 90deg
  rig(TGT,lerp(PL.az,obAz,k),lerp(PL.el,obEl,k),lerp(PL.d,obD,k)*(1-.3*wB),lerp(PFOV,30,k));
  // crossfade into the drawing, then show the 3D and side views
  const f=seg(p,.87,.94);real.style.opacity=f;rcap.style.opacity=f;R.domElement.style.opacity=1-f;
  for(const t of Object.values(tags))if(f>.5)t.style.opacity=0;
  ins.style.opacity=seg(p,.93,.99);ins.style.transform=`translateY(${(1-seg(p,.93,.99))*12}px)`;
}
function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();fitPlan();cur!==undefined&&pose(cur)}
let cur;
new ResizeObserver(size).observe(host);size();
const target=()=>{const r=sec.getBoundingClientRect(),span=r.height-innerHeight;return span>0?cl(-r.top/span):0};
cur=target()||0;let vis=false;
new IntersectionObserver(es=>vis=es[0].isIntersecting).observe(sec);
castAll(S0);shadowCatcher(S0,900,.05,.3);
pose(cur);R.render(S0,cam);
R.setAnimationLoop(()=>{if(!vis||window.__boil?.freeze)return;const t=target();cur=reduce?t:cur+(t-cur)*.12;pose(cur);R.render(S0,cam)});
window.__boil={cam,S0,R,freeze:false,pose,hook,carry,ballast,sup,boom};
}}
