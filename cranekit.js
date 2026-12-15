import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
// Shared detail parts for the crane scenes. Every builder takes its sizes in the caller's units
// (metres in the lift scene, feet in the boiler scene). Axes follow the scene helpers: wheels spin about local y.

const tex=(w,h,draw,wrap=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.1,...o});

// ---------- lighting: image-based reflections and soft shadows ----------
export function studio(R,S0,sun,extent,far){
  S0.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S0.environmentIntensity=.45;
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far});sun.shadow.camera.updateProjectionMatrix();
}
export function castAll(o){o.traverse(m=>{if(m.isMesh&&!m.material.transparent){m.castShadow=true;m.receiveShadow=true}})}
export function shadowCatcher(S0,size,y=0,opacity=.32){const g=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.ShadowMaterial({opacity}));
  g.rotation.x=-Math.PI/2;g.position.y=y;g.receiveShadow=true;S0.add(g);return g}

// ---------- tyre: lathe profile with shoulders and a tread texture, steel rim with lug nuts ----------
const treadTex=tex(64,256,(x,w,h)=>{x.fillStyle='#1a1d21';x.fillRect(0,0,w,h);x.fillStyle='#0b0c0e';
  for(let j=0;j<h;j+=16){x.beginPath();x.moveTo(0,j);x.lineTo(w*.45,j+8);x.lineTo(w*.45,j+12);x.lineTo(0,j+4);x.fill();
    x.beginPath();x.moveTo(w,j+8);x.lineTo(w*.55,j+16);x.lineTo(w*.55,j+20);x.lineTo(w,j+12);x.fill()}
  x.fillRect(w*.47,0,w*.06,h)});
const mTyreSide=M(0x17191c,{roughness:.92}),mRimS=M(0xd9dde2,{metalness:.7,roughness:.3}),mHubD=M(0x2a2f36,{metalness:.5,roughness:.4}),mNut=M(0xb0b6bc,{metalness:.8,roughness:.3});
export function tyre(r,w,rimMat=mRimS){
  const g=new THREE.Group();
  // profile in (radius, height along axle); the tread band is a separate open cylinder carrying the texture
  const rb=r*.62,sh=r*.07,pts=[];
  for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;pts.push(new THREE.Vector2(r-sh+Math.sin(a)*sh,-w/2+sh-Math.cos(a)*sh))}
  pts.unshift(new THREE.Vector2(rb,-w/2+sh*.4));
  const side=pts.map(p=>p.clone());const top=side.map(p=>new THREE.Vector2(p.x,-p.y)).reverse();
  const lathe=new THREE.LatheGeometry([...side,...top],40);g.add(new THREE.Mesh(lathe,mTyreSide));
  const tt=treadTex.clone();tt.needsUpdate=true;tt.repeat.set(1,Math.round(r*2*Math.PI/(w*.9)));
  const band=new THREE.Mesh(new THREE.CylinderGeometry(r+.002*r,r+.002*r,w-sh*2,40,1,true),new THREE.MeshStandardMaterial({map:tt,roughness:.9}));g.add(band);
  // rim: dished disc, bead ring, hub, 10 nuts
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(rb,rb,w*.9,32,1,true),rimMat);g.add(rim);
  for(const s of [-1,1]){
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(rb*.98,rb*.98,w*.04,32),rimMat);disc.position.y=s*w*.32;g.add(disc);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(rb*.38,rb*.44,w*.12,20),mHubD);hub.position.y=s*w*.38;g.add(hub);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(rb*.18,rb*.22,w*.08,16),rimMat);cap.position.y=s*w*.46;g.add(cap);
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2,n=new THREE.Mesh(new THREE.CylinderGeometry(rb*.05,rb*.05,w*.08,6),mNut);
      n.position.set(Math.cos(a)*rb*.3,s*w*.44,Math.sin(a)*rb*.3);g.add(n)}
    for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2,hole=new THREE.Mesh(new THREE.CylinderGeometry(rb*.07,rb*.07,w*.05,10),mHubD);
      hole.position.set(Math.cos(a)*rb*.68,s*w*.335,Math.sin(a)*rb*.68);g.add(hole)}}
  return g}

// ---------- cab: sloped windscreen, framed glazing, roof, mirror and wipers ----------
// L along +x (front at +x), H up from y=0, W across z. Returns the group; origin at the floor centre.
const mGl=new THREE.MeshPhysicalMaterial({color:0x0b1c2c,roughness:.05,metalness:.2,clearcoat:1,transparent:true,opacity:.92});
const mSeal=M(0x111316,{roughness:.6});
export function cab(L,H,W,paint,o={}){
  const g=new THREE.Group(),rake=o.rake??.18*L,sill=o.sill??.42*H,roof=o.roof??.06*H;
  const s=new THREE.Shape();s.moveTo(-L/2,0);s.lineTo(L/2,0);s.lineTo(L/2,sill);s.lineTo(L/2-rake,H-roof);s.quadraticCurveTo(L/2-rake-roof,H,L/2-rake-roof*2,H);
  s.lineTo(-L/2+roof,H);s.quadraticCurveTo(-L/2,H,-L/2,H-roof);s.closePath();
  const bev=Math.min(L,W)*.04;
  const body=new THREE.ExtrudeGeometry(s,{depth:W-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:8});
  body.translate(0,0,-(W-2*bev)/2);g.add(new THREE.Mesh(body,paint));
  const inset=W*.08,gl=(w,h,mat=mGl)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  // windscreen on the raked face
  const wl=Math.hypot(rake,H-roof-sill)*.86,ws=gl(W-inset*2,wl);const ang=Math.atan2(rake,H-roof-sill);
  ws.position.set(L/2-rake/2+.002*L+bev,sill+(H-roof-sill)/2,0);ws.rotation.set(0,Math.PI/2,0);ws.rotateX(-ang);g.add(ws);
  const fr=new THREE.Mesh(new THREE.PlaneGeometry(W-inset*1.2,wl*1.08),mSeal);fr.position.copy(ws.position).add(new THREE.Vector3(-.003*L,0,0));fr.rotation.copy(ws.rotation);g.add(fr);
  // side windows, both sides, split by a pillar
  for(const sd of [-1,1]){
    const sw=L*.62,sh=(H-sill)*.72;
    const fr2=gl(sw*1.04,sh*1.08,mSeal);fr2.position.set(L*.02,sill+sh*.5+H*.04,sd*(W/2+bev+.001*W));if(sd<0)fr2.rotation.y=Math.PI;g.add(fr2);
    const w1=gl(sw*.46,sh);w1.position.set(L*.02-sw*.26,fr2.position.y,sd*(W/2+bev+.004*W));if(sd<0)w1.rotation.y=Math.PI;g.add(w1);
    const w2=gl(sw*.46,sh);w2.position.set(L*.02+sw*.26,fr2.position.y,sd*(W/2+bev+.004*W));if(sd<0)w2.rotation.y=Math.PI;g.add(w2)}
  if(o.mirror!==false)for(const sd of o.mirrors??[1]){const arm=new THREE.Mesh(new THREE.BoxGeometry(L*.04,L*.04,W*.22),mSeal);arm.position.set(L/2-rake*.2,sill+H*.2,sd*(W/2+W*.11));g.add(arm);
    const mr=new THREE.Mesh(new THREE.BoxGeometry(L*.05,H*.22,W*.1),mSeal);mr.position.set(L/2-rake*.2,sill+H*.12,sd*(W/2+W*.22));g.add(mr)}
  // wipers and a roof beacon
  for(const z of [-W*.18,W*.18]){const wp=new THREE.Mesh(new THREE.BoxGeometry(L*.012,wl*.5,L*.012),mSeal);wp.position.set(L/2-rake*.15+bev,sill+wl*.22,z);wp.rotation.z=ang;g.add(wp)}
  if(o.beacon!==false){const bc=new THREE.Mesh(new THREE.CylinderGeometry(W*.05,W*.06,H*.08,12),M(0xffa31a,{emissive:0xff7a00,emissiveIntensity:.6}));bc.position.set(-L*.2,H+H*.04,W*.3);g.add(bc)}
  return g}

// ---------- boom section: rounded box ("oval") profile, wear pads, section collar ----------
export function boomSection(len,h,w,paint,o={}){
  const g=new THREE.Group(),r=Math.min(h,w)*.32;
  const s=new THREE.Shape();const hw=w/2,hh=h/2;
  s.moveTo(-hw+r,-hh);s.lineTo(hw-r,-hh);s.quadraticCurveTo(hw,-hh,hw,-hh+r);s.lineTo(hw,hh-r*.6);s.quadraticCurveTo(hw,hh,hw-r*.6,hh);
  s.lineTo(-hw+r*.6,hh);s.quadraticCurveTo(-hw,hh,-hw,hh-r*.6);s.lineTo(-hw,-hh+r);s.quadraticCurveTo(-hw,-hh,-hw+r,-hh);
  const geo=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:6});geo.rotateY(Math.PI/2);// along +x from 0
  const m=new THREE.Mesh(geo,paint);g.add(m);
  // collar at the head end
  const cg=new THREE.ExtrudeGeometry(s,{depth:len*.03,bevelEnabled:false,curveSegments:6});cg.rotateY(Math.PI/2);cg.scale(1,1.08,1.08);
  const col=new THREE.Mesh(cg,o.collar||paint);col.position.x=len*.97;g.add(col);
  // wear pads and stencil band
  const pad=M(0x2b2f35,{roughness:.7});
  for(const sd of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(len*.04,h*.16,w*.02),pad);p.position.set(len*.94,h*.28,sd*(w/2+w*.01));g.add(p)}
  return g}

// ---------- hook block: side plates, sheave guards, crosshead and a forged hook ----------
const mHkY=M(0xf2c418,{roughness:.45}),mHkS=M(0x9ea5ad,{metalness:.8,roughness:.3}),mHkD=M(0x202429,{roughness:.6});
export function hookBlock(s=1,paint=mHkY){
  const g=new THREE.Group();
  // block body: rounded side plates
  const sp=new THREE.Shape();sp.moveTo(-.45,0);sp.lineTo(.45,0);sp.lineTo(.5,.9);sp.absarc(0,.95,.5,0,Math.PI,false);sp.lineTo(-.45,0);
  const pg=new THREE.ExtrudeGeometry(sp,{depth:.08,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:16});
  for(const z of [-.36,.28]){const p=new THREE.Mesh(pg,paint);p.position.z=z;g.add(p)}
  // sheaves between the plates
  for(const z of [-.22,-.07,.07,.22]){const sh=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.1,28),mHkD);sh.rotation.x=Math.PI/2;sh.position.set(0,.95,z);g.add(sh);
    const gr=new THREE.Mesh(new THREE.TorusGeometry(.42,.03,6,28),mHkS);gr.position.set(0,.95,z);g.add(gr)}
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.9,12),mHkS);pin.rotation.x=Math.PI/2;pin.position.y=.95;g.add(pin);
  // crosshead, swivel, hook
  const ch=new THREE.Mesh(new THREE.BoxGeometry(.7,.18,.8),paint);ch.position.y=.02;g.add(ch);
  const sw=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,.35,16),mHkS);sw.position.y=-.2;g.add(sw);
  const hookG=new THREE.Group();hookG.position.y=-.4;g.add(hookG);
  const shank=new THREE.Mesh(new THREE.CylinderGeometry(.1,.12,.3,14),mHkS);shank.position.y=-.1;hookG.add(shank);
  const bow=new THREE.Mesh(new THREE.TorusGeometry(.22,.09,12,24,Math.PI*1.45),mHkS);bow.position.set(.0,-.45,0);bow.rotation.z=Math.PI*.78;hookG.add(bow);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,10),mHkS);tip.position.set(.19,-.32,0);tip.rotation.z=-.3;hookG.add(tip);
  const latch=new THREE.Mesh(new THREE.BoxGeometry(.03,.26,.08),mHkS);latch.position.set(.08,-.3,0);latch.rotation.z=-.7;hookG.add(latch);
  g.scale.setScalar(s);return g}

// ---------- small stuff ----------
export function grille(w,h,n,p,mat=mSeal){const g=new THREE.Group();for(let i=0;i<n;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h/(n*2),h*.02),mat);b.position.y=-h/2+(i+.5)*h/n;g.add(b)}p&&p.add(g);return g}
export function handrail(pts,r,p,mat=M(0xe8c21a,{roughness:.5})){const g=new THREE.Group();
  for(let i=0;i<pts.length-1;i++){const a=new THREE.Vector3(...pts[i]),b=new THREE.Vector3(...pts[i+1]),v=b.clone().sub(a);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),6),mat);m.position.copy(a).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(m)}
  p&&p.add(g);return g}

// ---------- LTM 1650-8.1 VarioBallast ----------
// Counterweight frame on the turntable plus two swing-out supports, each carrying a stack of slabs.
// 341,700 lb basic counterweight = frame and supports (55,115 lb) + 12 x 10 t slabs + 2 x 5 t slabs, so 6 + 1 per side.
// Slab size is estimated from steel at 10 t (about 2.0 x 1.6 x 0.4 m); the stacks swing back from 6.4 m to 8.4 m ballast radius.
// u = scene units per metre. The group's origin is the slewing centre; stacks sit along -x.
const stripeRW=tex(256,64,(x,w,h)=>{x.fillStyle='#f2f2f2';x.fillRect(0,0,w,h);x.fillStyle='#d23a26';for(let i=-2;i<10;i++){x.beginPath();x.moveTo(i*32,h);x.lineTo(i*32+16,h);x.lineTo(i*32+48,0);x.lineTo(i*32+32,0);x.fill()}});
export function varioBallast(u,o={}){
  // LTM 1650-8.1 VarioBallast, after Liebherr's plan drawing: two stacks of pentagon slabs on swing arms
  // either side of the rear of the turntable, swung hydraulically from 6.4 m to 8.4 m radius.
  // Basic ballast: per side six 10 t slabs and one 5 t slab. Slab outline and thickness are scaled from the drawing (estimate).
  const g=new THREE.Group(),grey=o.slab||M(0x3a3f46,{roughness:.7,metalness:.2}),dark=M(0x24282e,{roughness:.6,metalness:.3}),paint=o.paint||M(0xd23a26);
  const SH=.25*u,BASE=.3*u;
  const penta=(k)=>{const s=new THREE.Shape(),c=.08*u;const P=[[-1.0,-1.3],[.6,-1.3],[1.6,0],[.6,1.3],[-1.0,1.3]].map(([x,y])=>[x*u*k,y*u*k]);
    s.moveTo(...P[0]);for(let j=1;j<P.length;j++)s.lineTo(...P[j]);s.closePath();return s};
  const ext=(k,h)=>{const geo=new THREE.ExtrudeGeometry(penta(k),{depth:h-.03*u,bevelEnabled:true,bevelThickness:.015*u,bevelSize:.015*u,bevelSegments:1});geo.rotateX(-Math.PI/2);geo.translate(0,.015*u,0);return geo};
  const g10=ext(1,SH),g5=ext(1,SH/2),gB=ext(1.06,BASE);
  const stM=new THREE.MeshStandardMaterial({map:stripeRW,roughness:.6});
  // frame at the back of the turntable, between the stacks, with the erection winch housing
  const frame=new THREE.Group();g.add(frame);
  const fb=new THREE.Mesh(new THREE.BoxGeometry(1.4*u,.55*u,.8*u),paint);fb.position.set(-3.7*u,.28*u,0);frame.add(fb);
  const wh=new THREE.Mesh(new THREE.BoxGeometry(.9*u,.5*u,.7*u),dark);wh.position.set(-3.7*u,.8*u,0);frame.add(wh);
  const stacks=[],slabs=[];
  for(const s of [-1,1]){
    const st=new THREE.Group();g.add(st);
    const base=new THREE.Mesh(gB,paint);st.add(base);
    // hazard stripe across the outer tip
    const tip=new THREE.Mesh(new THREE.PlaneGeometry(1.4*u,BASE*.8),stM);tip.position.set(1.12*u,BASE/2,0);tip.rotation.y=Math.PI/2;st.add(tip);
    // swing arm: a box girder from the pivot on the turntable to the stack, plus its slewing cylinder
    const arm=new THREE.Mesh(new THREE.BoxGeometry(1,.4*u,.5*u),paint);g.add(arm);
    const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.09*u,.09*u,1,10),M(0xb8c0c8,{metalness:.8,roughness:.3}));g.add(cyl);
    const list=[];
    for(let k=0;k<7;k++){const m=new THREE.Mesh(k<6?g10:g5,grey);m.position.y=BASE+k*SH;m.userData.y0=m.position.y;st.add(m);list.push(m)}
    const stud=new THREE.Mesh(new THREE.CylinderGeometry(.14*u,.14*u,.3*u,12),M(0xc8321e));stud.position.set(.1*u,BASE+6.5*SH+.15*u,0);st.add(stud);
    stacks.push({st,arm,cyl,list,s,base,tip,stud})}
  // placement order alternates sides, as on the real crane (max 10 t difference per side)
  for(let k=0;k<7;k++){slabs.push(stacks[0].list[k]);slabs.push(stacks[1].list[k])}
  const fit=(m,a,b,y)=>{const dx=b.x-a.x,dz=b.z-a.z;m.scale.x=Math.hypot(dx,dz);m.position.set((a.x+b.x)/2,y,(a.z+b.z)/2);m.rotation.y=-Math.atan2(dz,dx)};
  // fold (0..1): 1 = stacks pulled in side by side over the carrier deck, as they are built up from the trucks;
  // 0 = working position at ballast radius R
  function place(R,fold=0){
    const R0=6.4*u,R1=8.4*u;R=Math.max(R0,Math.min(R1,R));const t=(R-R0)/(R1-R0),rc=R-1.7*u;
    for(const {st,arm,cyl,s} of stacks){let z=s*(3.3-.6*t)*u,x=-Math.sqrt(rc*rc-z*z),ry=Math.atan2(-z,x);
      if(fold>0){const fx=-2.9*u,fz=s*1.45*u,fr=-s*Math.PI/2;x+=(fx-x)*fold;z+=(fz-z)*fold;ry+=(fr-ry)*fold}
      st.position.set(x,0,z);st.rotation.y=ry;
      const pv={x:-3.1*u,z:s*1.0*u};fit(arm,pv,{x,z},.35*u);
      const ca={x:-3.4*u,z:s*.2*u},cb={x:(pv.x+x)/2,z:(pv.z+z)/2};const dx=cb.x-ca.x,dz=cb.z-ca.z;
      cyl.scale.y=Math.max(.01,Math.hypot(dx,dz));cyl.position.set((ca.x+cb.x)/2,.7*u,(ca.z+cb.z)/2);cyl.rotation.set(0,-Math.atan2(dz,dx),Math.PI/2)}}
  const setRadius=R=>place(R,0);
  setRadius(6.4*u);
  return {g,frame,stacks,slabs,setRadius,place,g10,g5,gB,grey,paint,SH,BASE,height:BASE+6.5*SH}}
