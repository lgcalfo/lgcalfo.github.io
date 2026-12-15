import * as THREE from 'three';
{
// DAWN flight computer, three board revisions. Millimetres; +x right, +z down the photo, +y up.
// Every board and module is placed from its outline in Lincoln's photos (px), at that photo's scale (px per mm,
// set from the 25.5 x 35 mm Adafruit Ultimate GPS breakout on R1 and R2). The top faces carry the photo itself,
// so the last frame of each board, seen straight down, lines up with the photo it fades into.
const sec=document.getElementById('dawn'),host=document.getElementById('dcv');
if(sec&&host){
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;
host.prepend(R.domElement);
const S0=new THREE.Scene();
S0.add(new THREE.HemisphereLight(0xf0f6ff,0x0a2f57,1.4));
const sun=new THREE.DirectionalLight(0xffffff,1.7);sun.position.set(-80,160,120);S0.add(sun);
const fill=new THREE.DirectionalLight(0xbfd8ff,.6);fill.position.set(120,60,-100);S0.add(fill);
const cam=new THREE.PerspectiveCamera(30,1,1,6000);
const D=Math.PI/180,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const cl=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2,drop=t=>1-Math.pow(1-t,3);
const seg=(p,a,b)=>ease(cl((p-a)/(b-a)));
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.1,...o});

// ground: faint blueprint grid that fades out before its edge
const gTex=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),w=1024;
  const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(12,53,96,.9)');g.addColorStop(.55,'rgba(12,53,96,.6)');g.addColorStop(1,'rgba(12,53,96,0)');
  x.fillStyle=g;x.fillRect(0,0,w,w);x.globalCompositeOperation='source-atop';x.strokeStyle='rgba(217,236,255,.10)';
  for(let i=0;i<=w;i+=20){x.beginPath();x.moveTo(i+.5,0);x.lineTo(i+.5,w);x.stroke();x.beginPath();x.moveTo(0,i+.5);x.lineTo(w,i+.5);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(520,520),new THREE.MeshBasicMaterial({map:gTex,transparent:true,depthWrite:false}));
gnd.rotation.x=-Math.PI/2;gnd.position.y=-1.7;gnd.renderOrder=-1;S0.add(gnd);

// ---------- boards, traced from the photos ----------
// comp: [label or '', x0,y0,x1,y1 (px), standoff mm, thickness mm, side colour, kind]
const BLUE=0x1f4fa8,BLACK=0x17181c,TEENSY=0x1d6b3a,PURPLE=0x5b2a86,SILVER=0xc9d0d6,CERAMIC=0xc8a678,GOLD=0xd6a84a,FR4=0x168a43;
const BOARDS=[
 {img:'img/dawn-r1.jpg',W:255,H:750,ppm:5.5,b:[48,142,234,745],
  groups:[
   {label:'Ultimate GPS',parts:[[50,233,197,423,8.5,1.6,BLUE,'hdrB'],[63,280,155,380,10.1,4,CERAMIC]]},
   {label:'Feather with radio',parts:[[32,433,180,745,8.5,1.6,BLACK,'hdrV'],[25,525,162,640,10.1,3.2,BLACK]]},
   {label:'Regulator and caps',parts:[[160,160,214,214,0,4.5,BLACK],[150,118,205,168,4.5,1.3,SILVER],['cap',128,160,13,8],['cap',133,195,13,8]]},
   {label:'',wires:[[0xff7a1a,[[62,205,1],[30,150,10],[8,70,14],[40,20,10],[105,12,6]]],[0x3c2a6a,[[112,225,1.2],[170,212,6],[245,195,3]]]]}]},
 {img:'img/dawn-r2.jpg',W:705,H:585,ppm:5.7,b:[133,233,700,577],
  groups:[
   {label:'Teensy',parts:[[305,248,672,355,8.5,1.6,TEENSY,'hdrH'],[655,288,686,318,10.1,3,SILVER]]},
   {label:'LoRa radio',parts:[[150,302,315,445,8.5,1.6,BLUE,'hdrV'],[193,314,268,400,10.1,2.2,SILVER],['sma',95,152,322,8.5]]},
   {label:'GPS',parts:[[360,370,508,570,8.5,1.6,BLUE,'hdrB'],[391,421,493,508,10.1,4,CERAMIC]]},
   {label:'Barometer',parts:[[562,375,663,445,8.5,1.6,PURPLE,'hdrB']]},
   {label:'IMU',parts:[[525,465,685,572,8.5,1.6,BLACK,'hdrB']]},
   {label:'Power',parts:[[197,477,250,505,0,4.5,BLACK],['cap',163,512,14,8],['cap',265,528,14,8]]},
   {label:'Battery lead',wires:[[0xd8231c,[[205,560,.5],[160,548,-.2],[70,450,-.2],[52,300,-.2],[80,175,-.2]]],[0xd8231c,[[218,565,.5],[170,556,-.2],[82,452,-.2],[66,300,-.2],[92,175,-.2]]]],
    parts:[['tube',[[86,180],[100,60]],3.2,BLACK],[85,15,127,62,-1.6,8,0xf2c418]]}]},
 {img:'img/dawn-r3.jpg',W:770,H:1400,ppm:11,b:[45,130,670,1245],bare:true,
  groups:[
   {label:'Microcontroller',hl:[295,585,440,725]},
   {label:'Arm + 4 pyro channels',hl:[55,205,190,890]},
   {label:'Module pads',hl:[320,200,590,520]},
   {label:'Module pads',hl:[370,795,660,1150]},
   {label:'SMT passives',hl:[60,890,370,1150]}]}];

const loader=new THREE.TextureLoader();
const sideMat=new Map();const sideM=c=>{if(!sideMat.has(c))sideMat.set(c,M(c,{metalness:c===SILVER||c===GOLD?.7:.1,roughness:c===SILVER||c===GOLD?.3:.55}));return sideMat.get(c)};
const lineMat=new THREE.LineBasicMaterial({color:0xff9a4d,transparent:true});
const tags=[];const mkTag=()=>{const d=document.createElement('div');d.className='ctag';host.appendChild(d);tags.push(d);return d};

function build(bd,tex){
  const {W,H,ppm}=bd,[bx0,by0,bx1,by1]=bd.b,cx=(bx0+bx1)/2,cy=(by0+by1)/2;
  const X=px=>(px-cx)/ppm,Z=py=>(py-cy)/ppm;
  const crop=(x0,y0,x1,y1)=>{const t=tex.clone();t.repeat.set((x1-x0)/W,(y1-y0)/H);t.offset.set(x0/W,1-y1/H);t.needsUpdate=true;return t};
  const top=(x0,y0,x1,y1,tint)=>new THREE.MeshBasicMaterial({map:crop(x0,y0,x1,y1),color:tint||0xffffff,toneMapped:false,transparent:true});
  const root=new THREE.Group();S0.add(root);root.visible=false;
  // the bare board's top: the photo with every part lifted off it, leaving its footprint (fill, silkscreen, pads)
  let btex=tex;
  if(!bd.bare){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(tex.image,0,0,W,H);
    const id=x.getImageData(bx0,by0,bx1-bx0,by1-by0),d=id.data,gp=[];
    for(let i=0;i<d.length;i+=16){const r=d[i],g=d[i+1],b=d[i+2];if(g>r*1.35&&g>b*1.2&&g>60)gp.push([r,g,b])}
    gp.sort((a,b)=>a[1]-b[1]);const G=(gp.length?gp[Math.floor(gp.length*.4)]:[30,150,70]).map(v=>Math.round(v*.93));
    // wires that only lie across the board in the photo are modelled in 3D, so paint them out
    {const iw=bx1-bx0,red=new Uint8Array(d.length/4);for(let i=0;i<red.length;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];red[i]=r>95&&r>g*1.35&&r>b*1.35?1:0}
     for(let i=0;i<red.length;i++){let k=0;for(let dy=-2;dy<=2&&!k;dy++)for(let dx=-2;dx<=2;dx++){const j=i+dy*iw+dx;if(j>=0&&j<red.length&&red[j]){k=1;break}}
       if(k){d[i*4]=G[0];d[i*4+1]=G[1];d[i*4+2]=G[2]}}}
    x.putImageData(id,bx0,by0);
    const fillC=`rgb(${G})`,silk='rgba(240,244,240,.92)',pad='#d9b25a',pitch=2.54*ppm;
    for(const gd of bd.groups)for(const p of gd.parts||[]){
      if(p[0]==='cap'){const [,cx2,cy2,r]=p;x.fillStyle=fillC;x.beginPath();x.arc(cx2,cy2,r+2,0,7);x.fill();x.strokeStyle=silk;x.lineWidth=Math.max(1,ppm*.25);x.beginPath();x.arc(cx2,cy2,r,0,7);x.stroke();
        x.fillStyle=pad;for(const s of [-1,1]){x.beginPath();x.arc(cx2+s*r*.4,cy2,ppm*.5,0,7);x.fill()}continue}
      if(typeof p[0]!=='number'||p[4]<0)continue;
      const [x0,y0,x1,y1,b,,,kind]=p;if(b>9)continue; // parts on top of a module come off with it
      x.fillStyle=fillC;x.fillRect(x0-1,y0-1,x1-x0+2,y1-y0+2);
      x.strokeStyle=silk;x.lineWidth=Math.max(1,ppm*.25);x.strokeRect(x0+ppm*.6,y0+ppm*.6,x1-x0-ppm*1.2,y1-y0-ppm*1.2);
      x.fillStyle=pad;
      if(kind&&kind.startsWith('hdr')){const hz=kind!=='hdrV',L=hz?x1-x0:y1-y0,k=Math.floor((L*.86)/pitch),rows=kind==='hdrB'?[1]:[0,1];
        for(let i=0;i<k;i++){const t=(L-(k-1)*pitch)/2+i*pitch;for(const s of rows){const px=hz?x0+t:(s?x1-ppm*1.6:x0+ppm*1.6),py=hz?(s?y1-ppm*1.6:y0+ppm*1.6):y0+t;
          x.beginPath();x.arc(px,py,ppm*.55,0,7);x.fill();x.fillStyle='#1b2a20';x.beginPath();x.arc(px,py,ppm*.25,0,7);x.fill();x.fillStyle=pad}}}
      else{for(let i=0;i<3;i++){x.beginPath();x.arc(x0+(x1-x0)*(.25+i*.25),y1-ppm*.9,ppm*.45,0,7);x.fill()}}}
    btex=new THREE.CanvasTexture(c);btex.colorSpace=THREE.SRGBColorSpace;btex.anisotropy=8}
  const bcrop=(x0,y0,x1,y1)=>{const t=btex.clone();t.repeat.set((x1-x0)/W,(y1-y0)/H);t.offset.set(x0/W,1-y1/H);t.needsUpdate=true;return t};
  const all=[];
  // a box with the photo on top; y0 = bottom height in mm
  const pbox=(x0,y0,x1,y1,b,h,side,g)=>{const w=(x1-x0)/ppm,d=(y1-y0)/ppm;const sm=sideM(side).clone();sm.transparent=true;
    const mats=[sm,sm,top(x0,y0,x1,y1),sm,sm,sm];const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats);
    o.position.set(X((x0+x1)/2),b+h/2,Z((y0+y1)/2));g.add(o);all.push(...mats);return o};
  // the bare board
  const bw=(bx1-bx0)/ppm,bdp=(by1-by0)/ppm;
  const pcb=new THREE.Group();root.add(pcb);
  const layers=[];
  if(bd.bare){ // R3: core, copper, then solder mask and silkscreen, as the fab stacks them
    const core=new THREE.Mesh(new THREE.BoxGeometry(bw,1.1,bdp),M(0xcdb27a,{roughness:.8,transparent:true}));core.position.y=-.85;pcb.add(core);layers.push(core);
    const cu=new THREE.Mesh(new THREE.BoxGeometry(bw,.2,bdp),[sideM(0xc87533),sideM(0xc87533),top(bx0,by0,bx1,by1,0xffa25a),sideM(0xc87533),sideM(0xc87533),sideM(0xc87533)].map(m=>{const c=m.clone();c.transparent=true;return c}));
    cu.position.y=-.2;pcb.add(cu);layers.push(cu);
    const mask=new THREE.Mesh(new THREE.BoxGeometry(bw,.2,bdp),[sideM(FR4),sideM(FR4),top(bx0,by0,bx1,by1),sideM(FR4),sideM(FR4),sideM(FR4)].map(m=>{const c=m.clone();c.transparent=true;return c}));
    mask.position.y=-.0;pcb.add(mask);layers.push(mask);
    layers.forEach(l=>{const m=Array.isArray(l.material)?l.material:[l.material];l.userData.mats=m;l.userData.y=l.position.y});
  }else{
    const o=pbox(bx0,by0,bx1,by1,-1.6,1.6,FR4,pcb);o.material[2].map=bcrop(bx0,by0,bx1,by1);layers.push(o);o.userData.mats=o.material;o.userData.y=o.position.y}
  // blueprint outlines: board edge and every footprint, drawn in before anything is built
  const rect=(x0,y0,x1,y1,y)=>{const a=[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]].map(([u,v])=>V3(X(u),y,Z(v)));return a};
  const outl=[];const addLoop=(pts)=>{const g=new THREE.BufferGeometry().setFromPoints(pts),l=new THREE.Line(g,lineMat);l.userData.n=pts.length;root.add(l);outl.push(l)};
  addLoop(rect(bx0,by0,bx1,by1,.05));
  // groups of parts
  const groups=bd.groups.map(gd=>{const g=new THREE.Group();root.add(g);const mats=[];const n0=all.length;let topY=0;
    for(const p of gd.parts||[]){
      if(p[0]==='cap'){const [,x,y,r,h]=p;const rr=r/ppm,m=[sideM(0x1a1c22).clone(),top(x-r,y-r,x+r,y+r),sideM(0x9aa3ad).clone()];m.forEach(q=>q.transparent=true);
        const o=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr,h,24),m);o.position.set(X(x),h/2,Z(y));g.add(o);all.push(...m);topY=Math.max(topY,h);
        addLoop(Array.from({length:25},(_,i)=>V3(X(x)+Math.cos(i/24*Math.PI*2)*rr,.08,Z(y)+Math.sin(i/24*Math.PI*2)*rr)))}
      else if(p[0]==='sma'){const [,x0,x1,y,b]=p;const m=sideM(GOLD).clone();m.transparent=true;const len=(x1-x0)/ppm;
        const gm=new THREE.CylinderGeometry(1.9,1.9,len,18);gm.rotateZ(Math.PI/2);const o=new THREE.Mesh(gm,m);o.position.set(X((x0+x1)/2),b+1.6+.6,Z(y));g.add(o);all.push(m);
        const nut=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,2.2,6).rotateZ(Math.PI/2),m);nut.position.set(X(x1)-3.4,b+2.2,Z(y));g.add(nut)}
      else if(p[0]==='tube'){const [,pts,r,c]=p;const m=sideM(c).clone();m.transparent=true;
        const o=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x,y])=>V3(X(x),-1.6+r,Z(y)))),20,r,12),m);g.add(o);all.push(m)}
      else{const [x0,y0,x1,y1,b,h,side,kind]=p;pbox(x0,y0,x1,y1,b,h,side,g);topY=Math.max(topY,b+h);
        if(b>-1)addLoop(rect(x0,y0,x1,y1,.08));
        if(kind&&kind.startsWith('hdr')){ // female headers under the module's pin rows, so it stands off the board
          const w=(x1-x0)/ppm,d=(y1-y0)/ppm,hz=kind!=='hdrV',hm=sideM(0x111215).clone();hm.transparent=true;all.push(hm);
          for(const s of kind==='hdrB'?[1]:[-1,1]){const hb=new THREE.Mesh(new THREE.BoxGeometry(hz?w*.86:2.5,b,hz?2.5:d*.86),hm);
            hb.position.set(X((x0+x1)/2)+(hz?0:s*(w/2-1.6)),b/2,Z((y0+y1)/2)+(hz?s*(d/2-1.6):0));g.add(hb)}
          if(kind==='hdrB'){const st=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,b,10),hm);st.position.set(X((x0+x1)/2),b/2,Z(y0)+3);g.add(st)}}}}
    for(const w of gd.wires||[]){const [c,pts]=w;const m=sideM(c).clone();m.transparent=true;all.push(m);
      const o=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x,y,h])=>V3(X(x),h+.7,Z(y)))),60,.75,10),m);g.add(o)}
    let hl=null;
    if(gd.hl){const [x0,y0,x1,y1]=gd.hl;const pts=rect(x0,y0,x1,y1,.35);const m=new THREE.LineBasicMaterial({color:0xff7a1a,transparent:true,opacity:0});
      hl=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),m);g.add(hl)}
    for(let i=n0;i<all.length;i++)mats.push(all[i]);
    const bb=new THREE.Box3().setFromObject(g);
    const anchor=gd.hl?V3(X((gd.hl[0]+gd.hl[2])/2),1,Z((gd.hl[1]+gd.hl[3])/2)):bb.isEmpty()?V3():V3((bb.min.x+bb.max.x)/2,bb.max.y+2,(bb.min.z+bb.max.z)/2);
    return {g,mats,hl,label:gd.label,anchor,tag:gd.label?mkTag():null}});
  // plan pose for this photo
  const pl={t:V3(X(W/2),0,Z(H/2)),d:300};
  return {bd,root,layers,outl,groups,pl,diag:Math.hypot(bw,bdp),X,Z};
}

// ---------- side panel: steps, notes, flight path ----------
const NOTES=[
 ['Breakout boards on through-hole headers','GPS tracking with a Feather and wire-antenna radio','Linear regulator and through-hole capacitors'],
 ['Teensy microcontroller with SD slot','RFM9x LoRa radio with SMA antenna for telemetry','GPS, BMP280 barometer and LSM6DS3 IMU','XT60 battery lead'],
 ['Custom surface-mount board, no breakouts','Arm input and four pyro channels for staging','Solder-down module footprints and SMT passives']];
const steps=[...document.querySelectorAll('#dsteps li')],now=document.getElementById('dnow'),bar=document.getElementById('dbar');
const path=document.getElementById('fpath'),done=document.getElementById('fdone'),rk=document.getElementById('rocket'),mk=document.getElementById('fmk');
const PL=path.getTotalLength();done.style.strokeDasharray=PL;
const ev=[[.17,'Tracking',-10],[.5,'Telemetry',-12],[.83,'Staging',20]].map(([t,n,dy])=>{const pt=path.getPointAtLength(t*PL),g=document.createElementNS('http://www.w3.org/2000/svg','g');
  g.innerHTML='<circle r="5"></circle><text text-anchor="middle"></text>';g.setAttribute('transform',`translate(${pt.x},${pt.y})`);g.lastChild.textContent=n;g.lastChild.setAttribute('y',dy);mk.appendChild(g);return[t,g]});
let lastIdx=-1;
function side(p,idx){
  steps.forEach((li,i)=>{li.classList.toggle('on',i===idx);li.classList.toggle('done',i<idx)});
  if(idx!==lastIdx){now.innerHTML='';NOTES[idx].forEach(t=>{const li=document.createElement('li');li.textContent=t;now.appendChild(li)});lastIdx=idx}
  bar.style.width=p*100+'%';
  const d=p*PL,a=path.getPointAtLength(d),b2=path.getPointAtLength(Math.min(PL,d+1)),a0=path.getPointAtLength(Math.max(0,d-1));
  rk.setAttribute('transform',`translate(${a.x},${a.y}) rotate(${Math.atan2(b2.y-a0.y,b2.x-a0.x)*180/Math.PI})`);
  done.style.strokeDashoffset=PL-d;ev.forEach(([t,g])=>g.classList.toggle('hit',p>=t))}

// ---------- callouts ----------
const VV=V3();
function place(d,p,txt,show){if(!d)return;if(show<=.01){d.style.opacity=0;return}
  VV.copy(p).project(cam);if(VV.z>1||Math.abs(VV.x)>1.05||Math.abs(VV.y)>1.05){d.style.opacity=0;return}
  const w=host.clientWidth,h=host.clientHeight;
  d.style.transform=`translate(${(VV.x+1)/2*w}px,${(1-VV.y)/2*h}px) translate(-50%,-140%)`;
  if(d.textContent!==txt)d.textContent=txt;d.style.opacity=show}

// ---------- camera rig ----------
const PFOV=14,TG=V3();
function rig(t,az,el,d,fov){cam.position.set(t.x+Math.cos(el)*Math.cos(az)*d,t.y+Math.sin(el)*d,t.z+Math.cos(el)*Math.sin(az)*d);
  cam.up.set(0,1,0);if(el>89*D)cam.up.set(-Math.cos(az),0,-Math.sin(az));cam.lookAt(t);
  if(Math.abs(cam.fov-fov)>1e-4){cam.fov=fov;cam.updateProjectionMatrix()}}
function fitPlan(b){const w=host.clientWidth,h=host.clientHeight,{W,H,ppm}=b.bd,k=Math.min((w-32)/W,(h-32)/H);b.pl.d=h/(k*ppm)/2/Math.tan(PFOV/2*D)}

// ---------- timeline ----------
const reals=[...host.querySelectorAll('.real')],rcap=document.getElementById('d-cap');
let built=null;
function frame(p){
  const x=Math.min(2.9999,p*3),idx=Math.floor(x),q=x-idx;
  side(p,idx);
  if(!built)return;
  built.forEach((b,i)=>{b.root.visible=i===idx&&!(i<2&&q>.95)});
  const b=built[idx],last=idx===2;
  // 1. outline, 2. board, 3. parts drop in one by one
  const ko=seg(q,0,.08);b.outl.forEach((l,i)=>{l.geometry.setDrawRange(0,Math.ceil(l.userData.n*cl(ko*1.4-i/b.outl.length*.4)))});
  lineMat.opacity=1-seg(q,.5,.7)*.85;
  b.layers.forEach((l,i)=>{const t=b.bd.bare?seg(q,.06+i*.07,.14+i*.07):seg(q,.06,.16);l.position.y=l.userData.y+(1-t)*(b.bd.bare?14:0);
    if(!b.bd.bare)l.scale.y=Math.max(.001,t);l.visible=t>0;l.userData.mats.forEach(m=>m.opacity=cl(t*1.6))});
  const n=b.groups.length,g0=b.bd.bare?.32:.17,g1=.6;
  b.groups.forEach((g,i)=>{const a=g0+(g1-g0)*i/n,t=cl((q-a)/((g1-g0)/n*1.1)),e=drop(t);
    if(g.hl){g.hl.material.opacity=cl(t*2)*(1-seg(q,.72,.78));g.g.visible=t>0}
    else{g.g.visible=t>0;g.g.position.y=(1-e)*36;g.mats.forEach(m=>m.opacity=cl(t*2.2))}
    place(g.tag,g.anchor.clone().setY(g.anchor.y+g.g.position.y),g.label,cl(t*3)*(1-seg(q,.66,.74)))});
  for(const bb of built)if(bb!==b)bb.groups.forEach(g=>g.tag&&(g.tag.style.opacity=0));
  // camera: orbit the board, then come straight down onto the photo's viewpoint
  const r=b.diag,dO=r*(idx===0?2.15:1.95)*Math.max(1,1.1/cam.aspect),az=lerp(2.25,1.75,q)+(idx===1?.15:0),el=lerp(56,44,seg(q,0,.6))*D;
  const k=seg(q,.62,.76);
  TG.copy(b.pl.t).multiplyScalar(k);
  rig(TG,lerp(az,Math.PI/2,k),lerp(el,89.95*D,k),lerp(dO,b.pl.d,k),lerp(30,PFOV,k));
  // crossfade to the photo, then clear it for the next board
  const f=seg(q,.76,.86)*(last?1:1-seg(q,.95,1));
  reals.forEach((im,i)=>{im.style.opacity=i===idx?f:0});rcap.style.opacity=f;
  R.domElement.style.opacity=1-seg(q,.76,.86);
  R.render(S0,cam)}
function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();built&&built.forEach(fitPlan);frame(cur)}
const target=()=>{const r=sec.getBoundingClientRect(),sp=r.height-innerHeight;return sp>0?cl(-r.top/sp):0};
let cur=target(),vis=false;
new ResizeObserver(size).observe(host);
new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(sec);
Promise.all(BOARDS.map(b=>loader.loadAsync(b.img))).then(ts=>{
  built=BOARDS.map((bd,i)=>{ts[i].colorSpace=THREE.SRGBColorSpace;ts[i].anisotropy=8;return build(bd,ts[i])});
  const ld=document.getElementById('d-load');if(ld)ld.remove();
  size()}).catch(()=>{const ld=document.getElementById('d-load');if(ld)ld.textContent='The boards could not load. The photos are below.';reals.forEach((im,i)=>im.style.opacity=i===0?1:0)});
size();
R.setAnimationLoop(()=>{if(!vis)return;const t=target();cur=reduce?t:cur+(t-cur)*.12;frame(cur)});
}}
