import * as THREE from 'three';
import {studio,castAll,shadowCatcher,tyre,cab,boomSection,hookBlock,grille,handrail,varioBallast} from './cranekit.js';
{
// Liebherr LTM 1650-8.1 style model, main boom only. Metres throughout; readouts in feet.
// Published figures: 8 axles, 16 tyres 385/95 R25, T3 boom 16.7 to 54 m (base + 3 tele), VarioBallast 175 t at 6.4 to 8.4 m,
// outrigger spacing 10.571 x 9.578 m. Boom length, radius, counterweight and mats come from Lincoln's lift plan; the camera and site layout are fitted to his jobsite photo (img/set-3.jpg).
const sec=document.getElementById('lift'),host=document.getElementById('liftc');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;
host.appendChild(R.domElement);
const S0=new THREE.Scene();
S0.add(new THREE.HemisphereLight(0xeef5ff,0x0a2f57,1.35));
const sun=new THREE.DirectionalLight(0xffffff,1.8);sun.position.set(-30,70,40);S0.add(sun);
const fill=new THREE.DirectionalLight(0xbfd8ff,.5);fill.position.set(40,30,-60);S0.add(fill);
studio(R,S0,sun,70,260);sun.position.set(-40,90,50);sun.target.position.set(-1,0,-30);S0.add(sun.target);
const cam=new THREE.PerspectiveCamera(30,1,.3,2000);
const D=Math.PI/180,FT=3.28084,Up=new THREE.Vector3(0,1,0),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

// ---------- materials and helpers ----------
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.15,...o});
const mRed=M(0xd23a26),mRed2=M(0xe0533a),mWhite=M(0xeceff2),mSteel=M(0xa9b8c8,{metalness:.6,roughness:.3}),mDark=M(0x1f2731),
  mBlack=M(0x15191f,{roughness:.7}),mTele=M(0x2a3038,{metalness:.35,roughness:.45}),mGlass=M(0x0d2236,{roughness:.1,metalness:.7}),
  mLoad=M(0xe3dccb,{roughness:.7}),mPad=M(0xb9c1c9,{roughness:.9}),mYel=M(0xffc23a),mTire=M(0x121519,{roughness:.95}),
  mRim=M(0xc3ced9,{metalness:.6,roughness:.35}),mMat=M(0x22262c,{roughness:.9}),mCw=M(0x3b434d,{roughness:.6}),
  mOrange=M(0xff6a1a,{roughness:.6}),mVest=M(0xd9f23a,{roughness:.6}),mJeans=M(0x2b3f5c,{roughness:.8}),mSkin=M(0xc99a78,{roughness:.8}),
  mLamp=M(0xfff2c0,{emissive:0xfff2c0,emissiveIntensity:.6}),mRope=M(0xd9e0e8,{metalness:.5,roughness:.4}),mSling=M(0x2a2a2a,{roughness:.9});
const edge=new THREE.LineBasicMaterial({color:0x0a2f57,transparent:true,opacity:.12});
const E=(g,o,t=30)=>{o.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,t),edge));return o};
const box=(w,h,d,m,x,y,z,p,ed=true)=>{const g=new THREE.BoxGeometry(w,h,d),o=new THREE.Mesh(g,m);ed&&E(g,o);o.position.set(x,y,z);p&&p.add(o);return o};
const cyl=(r,h,m,p,seg=20,r2=r,ed=true)=>{const g=new THREE.CylinderGeometry(r,r2,h,seg),o=new THREE.Mesh(g,m);ed&&E(g,o);p&&p.add(o);return o};
const wheelZ=(r,w,x,y,z,p)=>{const t=tyre(r,w);t.rotation.x=Math.PI/2;t.position.set(x,y,z);p&&p.add(t);return t};
const ovalX=(len,h,w,m,x,y,z,p)=>{const g=new THREE.CylinderGeometry(1,1,len,20);g.rotateZ(-Math.PI/2);g.scale(1,h/2,w/2);const o=E(g,new THREE.Mesh(g,m));o.position.set(x,y,z);p&&p.add(o);return o};
const tube=(a,b,r,m,p)=>{const v=b.clone().sub(a),o=cyl(r,1,m,p,8,r,false);o.scale.y=v.length();o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(Up,v.normalize());return o};
const setTube=(o,a,b)=>{const v=b.clone().sub(a);o.scale.y=v.length();o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(Up,v.normalize())};
const lineSeg=(n,mat,p=S0)=>{const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*6),3));const l=new THREE.LineSegments(g,mat);p.add(l);return l};
const setSeg=(l,i,a,b)=>{const p=l.geometry.attributes.position;p.setXYZ(i*2,a.x,a.y,a.z);p.setXYZ(i*2+1,b.x,b.y,b.z);p.needsUpdate=true};
const rail=(pts,p)=>{const a=[];for(let i=0;i<pts.length-1;i++)a.push(...pts[i],...pts[i+1]);
  const l=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(a,3)),new THREE.LineBasicMaterial({color:0xdfe9f3}));p.add(l);return l};
const canvasTex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const stripeTex=canvasTex(256,64,(x,w,h)=>{x.fillStyle='#f3f3f3';x.fillRect(0,0,w,h);x.fillStyle='#d23a26';for(let i=-2;i<10;i++){x.beginPath();x.moveTo(i*32,h);x.lineTo(i*32+16,h);x.lineTo(i*32+48,0);x.lineTo(i*32+32,0);x.fill()}});
const mStripe=new THREE.MeshStandardMaterial({map:stripeTex,roughness:.6});
const nameTex=canvasTex(1024,128,(x,w,h)=>{x.fillStyle='#d23a26';x.fillRect(0,0,w,h);x.fillStyle='#ffffff';x.font='bold 96px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('STEVENSON',w/2,h/2+4)});
const mName=new THREE.MeshStandardMaterial({map:nameTex,roughness:.55});

// ---------- layout: camera fitted to the jobsite photo, boom and radius from the real lift plan ----------
// camera at the origin, 2.24 m up; the crane and load are placed so the plan's 111 ft boom at 74 ft radius lands on the photo
const CAMP={pos:V3(0,2.2366,0),pitch:15.977*D,yaw:13.219*D,roll:.714*D,vfov:67.3,aspect:.75};
const S=V3(5.59,0,-42.373);           // slewing centre
const G=V3(-8.254,0,-24.566);         // load centre, under the hook
const LB=111/FT,DECK=1.06,LYAW=47.586*D,CYAW=31.06*D;
const RPICK=74/FT,RSET=74/FT;         // lift plan: 74 ft pick and set radius
const PADC=V3(2.437,0,-18.093),PADYAW=46.63*D,PADW=18.75,PADD=9.9;
const SETP=(()=>{const d=V3(PADC.x-S.x,0,PADC.z-S.z).normalize();return V3(S.x+d.x*RSET,0,S.z+d.z*RSET)})();

// ground
const fadeTex=(c0)=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),g=x.createRadialGradient(256,256,0,256,256,256);
  g.addColorStop(0,c0+'1)');g.addColorStop(.55,c0+'.85)');g.addColorStop(1,c0+'0)');x.fillStyle=g;x.fillRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const gnd=new THREE.Mesh(new THREE.CircleGeometry(110,96),new THREE.MeshBasicMaterial({map:fadeTex('rgba(12,53,96,'),transparent:true,opacity:.75,depthWrite:false}));
gnd.rotation.x=-Math.PI/2;gnd.position.set(-1,0,-30);S0.add(gnd);
const ringMat=new THREE.LineDashedMaterial({color:0xff7a1a,dashSize:1,gapSize:1,transparent:true,opacity:.55});
const ring=(r,mat=ringMat)=>{const pts=[];for(let i=0;i<=200;i++){const a=i/200*Math.PI*2;pts.push(V3(Math.cos(a)*r,.06,Math.sin(a)*r))}
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),mat);l.computeLineDistances();l.position.set(S.x,0,S.z);S0.add(l);return l};

// ---------- carrier: 8 axles, front is +x ----------
const CL=16.67,FH=CL/2,fx=d=>FH-d,SX=fx(12.0);
const car=new THREE.Group();S0.add(car);car.rotation.y=CYAW;
{const off=V3(SX,0,0).applyAxisAngle(Up,CYAW);car.position.set(S.x-off.x,0,S.z-off.z)}
const TR=.77,TW=.39,axD=[1.55,3.2,5.835,7.485,9.135,10.785,12.435,14.085];
box(CL-.4,.8,1.2,mDark,-.2,1.25,0,car);                       // main frame
box(CL-.3,.35,2.95,mRed,-.15,1.85,0,car);                     // deck
box(CL-1.0,.12,3.0,mBlack,-.4,2.08,0,car);
for(const d of axD){box(1.55,.1,3.0,mRed2,fx(d),2.18,0,car);
  for(const s of [-1,1]){wheelZ(TR,TW,fx(d),TR,s*1.31,car);box(.12,.6,.18,mDark,fx(d),1.0,s*.75,car,false)}} // wheels and suspension
for(const s of [-1,1]){ // side boxes, tanks, steps between axle groups
  box(1.2,.7,.35,mDark,fx(4.52),1.35,s*1.32,car);
  const ft=cyl(.32,1.3,mSteel,car,16);ft.rotation.z=Math.PI/2;ft.position.set(fx(8.3),1.2,s*1.25);
  box(.9,.5,.3,mBlack,fx(11.6),1.25,s*1.35,car)}
// driver cab, front left, with glass, mirrors and lights
const dcab=new THREE.Group();dcab.position.set(fx(.8),0,-.62);car.add(dcab);
{const c=cab(1.75,1.55,1.75,mRed,{rake:.32,sill:.62,mirrors:[-1]});c.position.y=2.05;dcab.add(c);box(1.5,.06,1.6,mWhite,-.12,3.62,0,dcab,false)}
for(const z of [-1.2,1.2])box(.06,.16,.3,mLamp,FH+.02,1.95,z,car,false);
box(.2,.5,2.9,mDark,FH-.05,1.55,0,car);                       // bumper
box(1.6,.8,1.1,mDark,fx(.85),2.55,.85,car);                   // equipment box right of cab
box(2.0,1.0,2.85,mRed,fx(15.5),2.5,0,car);box(1.2,.7,.05,mBlack,fx(15.5),2.55,1.43,car,false); // engine bay and grille
box(.12,.18,2.6,mLamp,-FH-.02,1.65,0,car,false);
// outriggers: VarioBase, 10.571 m x 9.578 m spacing, striped boxes like the real crane
const OL=10.571,OW=9.578,oF=fx(4.52),oR=oF-OL,outs=[];
for(const x of [oF,oR]){box(.95,.75,2.96,mStripe,x,1.45,0,car,false);
  for(const s of [-1,1]){
    const b1=box(.62,.5,2.9,mStripe,x,1.42,s*.2,car,false),b2=box(.48,.38,2.9,mRed2,x,1.42,s*.2,car);
    const jack=new THREE.Group();car.add(jack);
    const tb=cyl(.26,1.0,mRed,jack,16);tb.position.y=-.2;const rod=cyl(.17,1,mSteel,jack,14);const pad=cyl(.48,.14,mDark,jack,24);
    // from the lift plan: a 15 x 6 ft crane mat on an 8 x 20 ft x 1 in steel plate under each float
    const mat=new THREE.Group();S0.add(mat);box(2.44,.03,6.1,mSteel,0,.015,0,mat);box(1.83,.19,4.57,mMat,0,.125,0,mat);mat.visible=false;
    outs.push({b1,b2,jack,rod,pad,mat,s,x})}}

// ---------- superstructure ----------
const sup=new THREE.Group();sup.position.set(SX,2.15,0);car.add(sup);
cyl(1.5,.4,mDark,sup,40).position.y=.2;cyl(1.62,.08,mSteel,sup,40,1.62,false).position.y=.05;
box(8.4,1.0,2.75,mRed,-1.7,.85,0,sup);
const pu=box(1.5,1.35,2.5,mWhite,-4.2,2.0,0,sup);{const gr=grille(1.2,.9,7,null);gr.position.set(-4.2,2.0,1.26);sup.add(gr);const gr2=grille(1.2,.9,7,null);gr2.position.set(-4.2,2.0,-1.26);sup.add(gr2)}for(let i=0;i<6;i++)box(.04,.9,.02,mDark,-5.3+i*.24,2.0,1.26,sup,false); // power unit with grille
for(const x of [-3.25,-2.3]){const d=cyl(.44,1.7,mRed,sup,22);d.rotation.x=Math.PI/2;d.position.set(x,1.8,0);
  const rp=cyl(.47,1.3,mRope,sup,22,.47,false);rp.rotation.x=Math.PI/2;rp.position.set(x,1.8,0)} // hoist winches with rope
box(2.4,.08,2.7,mDark,-2.8,2.55,0,sup);
rail([[-5.6,2.75,-1.3],[-5.6,3.65,-1.3],[-3.8,3.65,-1.3],[-3.8,2.75,-1.3]],sup);rail([[-5.6,2.75,1.3],[-5.6,3.65,1.3],[-3.8,3.65,1.3],[-3.8,2.75,1.3]],sup);
rail([[-5.6,3.65,-1.3],[-5.6,3.65,1.3]],sup);rail([[-3.9,2.6,1.3],[-3.9,3.5,1.3],[-1.6,3.5,1.3],[-1.6,2.6,1.3]],sup);
// operator cab beside the boom foot, with ladder and access platform
const ccab=new THREE.Group();ccab.position.set(-.3,1.35,-1.82);sup.add(ccab);
{const c=cab(2.3,2.0,1.0,mWhite,{rake:.45,sill:.55,mirror:false,beacon:false});ccab.add(c)}
box(2.4,.08,1.1,mRed,0,-.04,0,ccab);
rail([[-1.1,0,-.75],[-1.1,1.2,-.75],[1.1,1.2,-.75],[1.1,0,-.75]],ccab);
const lad=[];for(let i=0;i<7;i++)lad.push([-1.35,-1.3+i*.3,-.4],[-1.35,-1.3+i*.3,.1]);
const ladL=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([...lad.flat(),-1.35,-1.4,-.4,-1.35,.6,-.4,-1.35,-1.4,.1,-1.35,.6,.1],3)),new THREE.LineBasicMaterial({color:0xdfe9f3}));ccab.add(ladL);
// VarioBallast: tray on a sliding arm, 175 t of slabs
const VB=varioBallast(1,{paint:mRed});VB.g.position.y=.95;sup.add(VB.g);const slabs=VB.slabs;
// boom: T3, base + 3 telescopic sections, oval profile, 16.7 m to 54 m
const PIV=V3(-1.1,1.9,0);
const boom=new THREE.Group();boom.position.copy(PIV);sup.add(boom);
const LMIN=16.7,LMAX=54,EXT=(LMAX-LMIN)/3,SL=15.9;
const secDim=[[1.6,1.38],[1.38,1.18],[1.18,1.0],[1.0,.84]];
const secs=secDim.map(([h,w],i)=>{const g=new THREE.Group();boom.add(g);
  const bs=boomSection(SL,h,w,i?mTele:mRed,{collar:mRed});bs.position.x=.3;g.add(bs);
  if(i==0){const pl=new THREE.Mesh(new THREE.PlaneGeometry(6.2,.78),mName);pl.rotation.y=Math.PI;pl.position.set(11.8,.05,-w/2-.02);g.add(pl);
    const pl2=new THREE.Mesh(new THREE.PlaneGeometry(6.2,.78),mName);pl2.position.set(11.8,.05,w/2+.02);g.add(pl2);
    box(1.4,.25,.5,mDark,8,h/2+.1,0,g)}
  return g});
box(2.6,1.7,1.5,mRed,1.0,-.15,0,boom);                       // boom foot
const head=new THREE.Group();boom.add(head);
box(1.3,1.25,.95,mRed,.3,-.12,0,head);box(.6,.5,.7,mRed,.95,.55,0,head);
for(const z of [-.3,-.1,.1,.3]){const sh=cyl(.42,.08,mDark,head,20);sh.rotation.x=Math.PI/2;sh.position.set(.75,-.55,z)}
// twin luffing cylinders, as on the real crane
const lufs=[-.42,.42].map(z=>({z,t:cyl(.3,1,mRed,sup,16),r:cyl(.2,1,mSteel,sup,14)}));
const lA=V3(2.4,.9,0),lB=V3(7.4,-.82,0);
// hoist rope from the winch along the boom
const ropeMat=new THREE.LineBasicMaterial({color:0xdfe9f3});
const bRope=lineSeg(2,ropeMat);

// ---------- site from the photo ----------
const P=S;
const pad=new THREE.Group();pad.position.copy(PADC);pad.rotation.y=PADYAW;S0.add(pad);
box(PADW,.3,PADD,mPad,0,.15,0,pad);
for(const [x,z] of [[-5,-2.4],[5,-2.4],[-5,2.4],[5,2.4]])for(const dx of [-.15,.15])cyl(.03,.25,mSteel,pad,6,.03,false).position.set(x+dx,.42,z);
const pier=box(.75,1.0,.75,mPad,-5.939,.5,-21.808,S0);
for(const [x,z] of [[-6.696,-17.452],[-3.499,-20.0]]){cyl(.55,.25,mPad,S0,24).position.set(x,.12,z);for(const a of [0,1.57,3.14,4.71])cyl(.025,.3,mSteel,S0,6,.025,false).position.set(x+Math.cos(a)*.3,.4,z+Math.sin(a)*.3)}
const cone=(x,z)=>{const c=cyl(.02,.7,mOrange,S0,14,.18);c.position.set(x,.35,z);cyl(.12,.12,mWhite,S0,14,.14,false).position.set(x,.42,z);box(.38,.04,.38,mBlack,x,.02,z,S0,false)};
cone(-3.309,-23.179);cone(2.21,-28.977);
const worker=(x,z,vest,rot=0)=>{const w=new THREE.Group();w.position.set(x,0,z);w.rotation.y=rot;S0.add(w);
  for(const s of [-1,1])cyl(.09,.85,mJeans,w,8).position.set(0,.43,s*.11);
  cyl(.2,.65,vest,w,10,.18).position.set(0,1.18,0);const hd=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),mSkin);hd.position.y=1.62;w.add(hd);
  const hat=new THREE.Mesh(new THREE.SphereGeometry(.15,12,6,0,Math.PI*2,0,Math.PI/2),mWhite);hat.position.y=1.66;w.add(hat);
  for(const s of [-1,1])cyl(.06,.6,vest,w,6).position.set(0,1.15,s*.27)};
worker(-11.86,-24.62,mOrange);worker(-4.04,-25.18,mOrange);worker(-.84,-28.67,mVest);worker(3.42,-24.592,mVest);
const pole=cyl(.15,16,mSteel,S0,10,.2);pole.position.set(-11.368,8,-40.802);
// transporter under the load: modular trailer with a power pack
const trl=new THREE.Group();trl.position.set(G.x,0,G.z);trl.rotation.y=LYAW;S0.add(trl);
box(14.2,.28,3.0,mBlack,0,DECK-.14,0,trl);box(14.0,.3,2.6,mRed,0,DECK-.43,0,trl);
for(let i=0;i<7;i++)for(const s of [-1,1])for(const t of [-.32,.32]){wheelZ(.4,.28,-6+i*2.0,.4,s*(1.05+(t>0?.25:-.25)),trl)}
box(2.2,1.4,2.4,mRed,-8.4,1.1,0,trl);box(.05,.9,1.6,mBlack,-9.52,1.2,0,trl,false);
for(const z of [-.9,.9])wheelZ(.4,.3,-8.4,.4,z,trl);
// the load: generator enclosure on a black base skid
const LL=15.0,LWD=3.4,SKH=.72,ENH=3.65;
const load=new THREE.Group();S0.add(load);
box(LL,SKH,LWD,mBlack,0,SKH/2,0,load);
box(LL-.1,ENH,LWD-.1,mLoad,0,SKH+ENH/2,0,load);
box(LL+.06,.12,LWD+.06,mLoad,0,SKH+ENH+.02,0,load);
box(1.75,3.1,.04,mBlack,-LL/2+1.25,SKH+1.75,LWD/2-.02,load,false);           // radiator louvre, near end
for(const x of [-2.6,1.9,5.6]){box(.95,2.05,.04,mLoad,x,SKH+1.15,LWD/2,load);box(.12,.03,.05,mSteel,x-.32,SKH+1.2,LWD/2+.03,load,false)}
for(const [x,y] of [[-3.3,3.1],[1.2,3.0],[3.6,3.25]])box(.35,.22,.04,mDark,x,SKH+y,LWD/2,load,false);
box(.6,.4,.6,mDark,-1.2,SKH+ENH+.25,0,load);
const lugs=[];for(const x of [-3.6,3.6])for(const s of [-1,1]){box(.2,.3,.12,mYel,x,.4,s*(LWD/2+.06),load,false);lugs.push(V3(x,.4,s*(LWD/2+.12)))}
load.position.set(G.x,DECK,G.z);load.rotation.y=LYAW;
// rigging, hung from the hook (origin at the hook): slings, red spreader bar, two yellow lifting beams
const RIG=17.45,BAR=-6.55,YB=-12.0;
const rig=new THREE.Group();S0.add(rig);
const rM=[mRed,mYel,mSling,mSteel].map(m=>{const c=m.clone();c.transparent=true;return c});const [rRed,rYel,rSl,rSt]=rM;
const hk=V3(0,0,0);
const BX=2.5;box(BX*2+.3,.32,.32,rRed,0,BAR,0,rig,false);for(const x of [-BX,BX])box(.25,.45,.25,rSt,x,BAR-.1,0,rig,false);
// as in the jobsite photo: each end of the spreader bar drops two legs out to the ends of a yellow lifting beam,
// and from the beam ends the slings come back in under the skid
const YH=2.4;
for(const x of [-3.6,3.6]){box(.3,.3,YH*2+.1,rYel,x,YB,0,rig,false);
  const bx=Math.sign(x)*BX;tube(hk,V3(bx,BAR,0),.07,rSl,rig);
  for(const s of [-1,1]){tube(V3(bx,BAR,0),V3(x,YB+.15,s*(YH-.1)),.07,rSl,rig);
    tube(V3(x,YB-.15,s*(YH-.1)),V3(x,-RIG+.4,s*(LWD/2+.12)),.06,rSl,rig)}}
const hook=new THREE.Group();S0.add(hook);
{const hb=hookBlock(1);hb.position.y=1.16;hook.add(hb)}if(0)for(const z of [-.2,0,.2]){const sh=cyl(.33,.06,mDark,hook,16);sh.rotation.x=Math.PI/2;sh.position.set(0,1.25,z)}

const hoist=lineSeg(8,ropeMat);
// measurement lines
const calMat=new THREE.LineBasicMaterial({color:0xff7a1a});
const radL=lineSeg(1,calMat),setL=lineSeg(1,new THREE.LineDashedMaterial({color:0xffc23a,dashSize:.8,gapSize:.6})),ballL=lineSeg(1,calMat),hgtL=lineSeg(1,new THREE.LineDashedMaterial({color:0xff7a1a,dashSize:.6,gapSize:.5}));
const rPick=ring(RPICK),rSet=ring(RSET,new THREE.LineDashedMaterial({color:0xffc23a,dashSize:1,gapSize:1,transparent:true,opacity:.5}));
const ballRing=ring(6.4,new THREE.LineDashedMaterial({color:0xffc23a,dashSize:.6,gapSize:.6,transparent:true,opacity:.6}));
const obPts=[[oF,OW/2],[oF,-OW/2],[oR,-OW/2],[oR,OW/2]].map(([x,z])=>V3(x,.12,z).applyAxisAngle(Up,CYAW).add(car.position).setY(.12));
const obLine=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(obPts),new THREE.LineDashedMaterial({color:0xffc23a,dashSize:.5,gapSize:.4}));obLine.computeLineDistances();S0.add(obLine);

// ---------- callouts ----------
const tags={};
['ob','ball','boom','rad','set','hook','load'].forEach(k=>{const d=document.createElement('div');d.className='ctag';host.appendChild(d);tags[k]=d});
const fmt=m=>Math.round(m*FT)+' ft';
const VV=V3();
function place(k,p,txt,show){const d=tags[k];if(show<=0){d.style.opacity=0;return}
  VV.copy(p).project(cam);if(VV.z>1||Math.abs(VV.x)>1.1||Math.abs(VV.y)>1.1){d.style.opacity=0;return}
  const w=host.clientWidth,h=host.clientHeight;
  d.style.transform=`translate(${(VV.x+1)/2*w}px,${(1-VV.y)/2*h}px) translate(-50%,-50%)`;
  if(d.textContent!==txt)d.textContent=txt;d.style.opacity=show}

// ---------- timeline ----------
const cl=v=>Math.max(0,Math.min(1,v)),ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2;
const seg=(p,a,b)=>ease(cl((p-a)/(b-a))),lerp=(a,b,t)=>a+(b-a)*t,win=(p,a,b,f=.03)=>cl(Math.min((p-a)/f,(b-p)/f));
// boom pose that puts the head sheave over the load at the photo's tip height
// boom pose from the lift plan: 111 ft of main boom with the head sheave over the load at 74 ft radius
const B=RPICK-PIV.x,X=LB+.45,A=Math.sqrt(X*X+.36-B*B);
const ALIFT=Math.atan2(A,B)+Math.atan2(.6,X),LLIFT=LB;
let SLEW=Math.atan2(-(G.z-S.z),G.x-S.x)-CYAW;while(SLEW<0)SLEW+=2*Math.PI;while(SLEW>2*Math.PI)SLEW-=2*Math.PI;
const steps=[...document.querySelectorAll('#lsteps li')],cuts=[0,.1,.2,.3,.4,.5,.6,.76,1.01];
const out=id=>document.getElementById(id);
const real=out('lift-real'),rcap=out('lift-cap');
const W=V3(),T=V3(),Q=V3(),T2=V3();
const BR0=6.4,BR1=8.4,HFIN=DECK+RIG;
// camera: orbit the site, then fly into the photo's viewpoint
const C=V3(-1,9,-33),PH1=Math.atan2(CAMP.pos.z-C.z,CAMP.pos.x-C.x),PH0=PH1-2.3;
const qPhoto=new THREE.Quaternion().setFromEuler(new THREE.Euler(CAMP.pitch,CAMP.yaw,CAMP.roll,'YXZ'));
const dummy=new THREE.PerspectiveCamera();
let fovPhoto=67.3;
function orbit(p,o){const ph=lerp(PH0,PH1,cl(p/.62)),dist=95*Math.max(1,1.05/cam.aspect),h=24+12*Math.sin(cl(p/.62)*Math.PI);
  o.position.set(C.x+Math.cos(ph)*dist,h,C.z+Math.sin(ph)*dist);o.lookAt(C.x,C.y+4*seg(p,.2,.4),C.z)}
function pose(p){
  // 1. outriggers out and down onto mats
  const k1=seg(p,0,.1),e=cl(k1*1.8),j=cl(k1*2-1);
  car.position.y=j*.35;
  for(const o of outs){const reach=lerp(.3,OW/2,e);o.b1.position.z=o.s*Math.max(.2,(reach-1.45)*.5+.2);o.b2.position.z=o.s*(reach-1.45+.2);
    const len=lerp(.4,1.95,j);o.jack.position.set(o.x,1.5,o.s*reach);o.rod.scale.y=len;o.rod.position.y=-len/2;o.pad.position.y=-len;
    o.mat.visible=e>.95;if(o.mat.visible){T.set(o.x,0,o.s*OW/2).applyAxisAngle(Up,CYAW);o.mat.position.set(T.x+car.position.x,0,T.z+car.position.z);o.mat.rotation.y=CYAW}}
  // 2. VarioBallast slabs set, then the tray slides from 6.4 m to 8.4 m
  const k2=cl((p-.1)/.07),bR=lerp(BR0,BR1,seg(p,.17,.2));
  slabs.forEach((s,i)=>{const t=cl(k2*slabs.length-i);s.visible=t>0;s.position.y=s.userData.y0+(1-ease(t))*6});
  VB.setRadius(bR);
  ballRing.scale.setScalar(bR/BR0);
  // 3. raise, 4. telescope one section at a time, 5. swing over the load
  const al=lerp(1.5*D,ALIFT,seg(p,.2,.3));
  const ext=lerp(0,LLIFT-LMIN,seg(p,.3,.4));
  const e1=Math.min(ext,EXT),e2=Math.min(Math.max(ext-EXT,0),EXT),e3=Math.max(ext-2*EXT,0);
  secs[1].position.x=e1;secs[2].position.x=e1+e2;secs[3].position.x=e1+e2+e3;
  const L=LMIN+ext;head.position.x=L-.3;
  sup.rotation.y=lerp(0,SLEW,seg(p,.4,.5));boom.rotation.z=al;
  car.updateMatrixWorld(true);
  for(const c of lufs){const a=T.set(lA.x,lA.y,c.z),b=sup.worldToLocal(boom.localToWorld(Q.set(lB.x,lB.y,c.z)));
    const dv=b.clone().sub(a),dl=dv.length(),dn=dv.clone().normalize(),q=new THREE.Quaternion().setFromUnitVectors(Up,dn);
    c.t.scale.y=dl*.56;c.t.position.copy(a).addScaledVector(dn,dl*.28);c.t.quaternion.copy(q);
    c.r.scale.y=dl*.5;c.r.position.copy(b).addScaledVector(dn,-dl*.25);c.r.quaternion.copy(q)}
  boom.localToWorld(W.set(L+.45,-.6,0));
  setSeg(bRope,0,sup.localToWorld(T.set(-2.3,2.25,0)),boom.localToWorld(Q.set(.4,.95,0)));
  setSeg(bRope,1,boom.localToWorld(T.set(.4,.95,0)),boom.localToWorld(Q.set(L+.5,.5,0)));
  // 6. hook on, 7. take the strain (the load stays on the transporter, as in the photo)
  const tipY=W.y;
  let hy=Math.max(3,tipY-3);
  if(p>.5)hy=lerp(hy,HFIN,seg(p,.5,.6));
  const rf=cl((p-.48)/.04);rig.visible=rf>0;rM.forEach(m=>{m.opacity=rf;m.depthWrite=rf>.99});
  if(p>.6)hy=HFIN+.08*seg(p,.6,.7);
  hook.position.set(W.x,hy,W.z);hook.rotation.y=LYAW;
  rig.position.set(W.x,hy,W.z);rig.rotation.y=LYAW;
  for(let i=0;i<8;i++){const z=(-.3+Math.floor(i/2)*.2),x=i%2?.25:-.25;
    T.set(L+.45+x*.4,-.6,z);boom.localToWorld(T);setSeg(hoist,i,T,Q.set(W.x+x*.6,hy+2.1,W.z+z))}
  // measurement lines
  setSeg(radL,0,T.set(P.x,.08,P.z),Q.set(W.x,.08,W.z));
  setSeg(setL,0,T.set(P.x,.1,P.z),Q.set(SETP.x,.1,SETP.z));setL.computeLineDistances();
  const rad=Math.hypot(W.x-P.x,W.z-P.z);
  sup.localToWorld(Q.set(-bR,0,0));Q.y=.1;setSeg(ballL,0,T.set(P.x,.1,P.z),Q);const bMid=T.clone().add(Q).multiplyScalar(.5);
  setSeg(hgtL,0,T.set(W.x,0,W.z),Q.set(W.x,hy,W.z));hgtL.computeLineDistances();
  const show=p<.66;
  radL.visible=rPick.visible=p>.42&&show;setL.visible=rSet.visible=p>.45&&show;hgtL.visible=p>.47&&show;ballL.visible=ballRing.visible=p>.1&&show;
  obLine.visible=e>.9&&p<.3;
  // callouts
  const fade=1-seg(p,.6,.66);
  place('ob',T.copy(obPts[0]).add(obPts[3]).multiplyScalar(.5).setY(.3),`Outrigger base ${fmt(OL)} × ${fmt(OW)}`,win(p,.06,.3)*fade);
  place('ball',bMid.setY(.7),`Counterweight 341,700 lb · radius ${(bR*FT).toFixed(1)} ft`,win(p,.1,.66)*fade);
  boom.localToWorld(T.set(L*.6,1.7,0));place('boom',T,`Boom ${fmt(L)} (${L.toFixed(1)} m) · ${Math.round(al/D)}°`,win(p,.22,.66)*fade);
  place('rad',T.set((P.x+W.x)/2,.4,(P.z+W.z)/2),`Pick radius ${fmt(rad)}`,win(p,.44,.66)*fade);
  place('set',T.set((P.x+SETP.x)/2,.4,(P.z+SETP.z)/2),`Set radius ${fmt(RSET)} to the pad`,win(p,.47,.66)*fade);
  place('hook',T.set(W.x,hy*.55,W.z),`Hook height ${fmt(hy)}`,win(p,.5,.66)*fade);
  place('load',T.set(G.x,DECK+SKH+ENH+.8,G.z),'Load 132,089 lb gross · 74.5% of chart',win(p,.52,.66)*fade);
  // readouts and steps
  steps.forEach((li,i)=>{li.classList.toggle('on',p>=cuts[i]&&p<cuts[i+1]);li.classList.toggle('done',p>=cuts[i+1])});
  out('lbar').style.width=(p*100)+'%';
  // camera
  orbit(p,cam);
  const kf=seg(p,.6,.76);
  if(kf>0){orbit(.62,dummy);dummy.updateMatrixWorld();
    cam.position.lerpVectors(dummy.position,CAMP.pos,kf);cam.quaternion.slerpQuaternions(dummy.quaternion,qPhoto,kf)}
  const fv=lerp(30,fovPhoto,kf);if(Math.abs(cam.fov-fv)>1e-4){cam.fov=fv;cam.updateProjectionMatrix()}
  // crossfade into the real photo, taken from this exact viewpoint
  const f=cl((p-.78)/.12);if(real){real.style.opacity=f;rcap.style.opacity=f}R.domElement.style.opacity=1-f*.9;
}
function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;
  const ph=Math.min(h,w/CAMP.aspect);fovPhoto=2*Math.atan(Math.tan(CAMP.vfov/2*D)*h/ph)/D;cam.updateProjectionMatrix();cur!==undefined&&pose(cur)}
let cur;
new ResizeObserver(size).observe(host);size();
const target=()=>{const r=sec.getBoundingClientRect(),span=r.height-innerHeight;return span>0?cl(-r.top/span):0};
cur=target()||0;let vis=false;
new IntersectionObserver(es=>vis=es[0].isIntersecting).observe(sec);
castAll(S0);{const sc=shadowCatcher(S0,220,.02,.38);sc.position.set(-1,.02,-30)}
pose(cur);R.render(S0,cam);
R.setAnimationLoop(()=>{if(!vis||window.__lift?.freeze)return;const t=target();cur=reduce?t:cur+(t-cur)*.12;pose(cur);R.render(S0,cam)});
window.__lift={cam,S0,R,car,sup,hook,pose:p=>pose(p),freeze:false};
}
