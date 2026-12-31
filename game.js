import * as THREE from 'three';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9c9cc);
scene.fog = new THREE.FogExp2(0xb9c9cc, 0.00155);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 650);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const hemi = new THREE.HemisphereLight(0xd9edff, 0x7d695b, 2.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b2, 4.25); sun.position.set(-72, 110, 50); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -110; sun.shadow.camera.right = 110; sun.shadow.camera.top = 110; sun.shadow.camera.bottom = -110;
sun.shadow.bias = -0.00022; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3; scene.add(sun);
const fill = new THREE.DirectionalLight(0x9ec9e8, 0.8); fill.position.set(85, 35, -90); scene.add(fill);

const mat = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const asphalt = mat(0x343a3b, 0.94), concrete = mat(0xa6a59e, 0.94), curbMat = mat(0xd2cfc3, 0.92), laneMat = new THREE.MeshStandardMaterial({ color: 0xe7e1d1, roughness: 0.72, transparent: true, opacity: 0.82 });
const grassMat = mat(0x71866c, 1), darkGrass = mat(0x50684f, 1), trunkMat = mat(0x665144), leafMat = mat(0x48775d, 0.92), leafLight = mat(0x72966c, 0.92);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(380, 380), mat(0x87958c, 1)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.22; ground.receiveShadow = true; scene.add(ground);

function box(parent, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material); mesh.position.set(...position); mesh.castShadow = options.cast !== false; mesh.receiveShadow = options.receive !== false; parent.add(mesh); return mesh;
}
function cylinder(parent, rt, rb, h, position, material, sides = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material); mesh.position.set(...position); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function makeTexture(base, fleck, seed = 12) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0,0,128,128);
  let n = seed; const rand = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  for (let i=0;i<850;i++) { const a=rand()*.16; ctx.fillStyle=`rgba(${fleck},${a})`; const s=rand()*2.2+.4; ctx.fillRect(rand()*128,rand()*128,s,s); }
  const t = new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(10,10); t.colorSpace=THREE.SRGBColorSpace; return t;
}
const roadTex = makeTexture('#343a3b','220,220,210',77); const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, color: 0xffffff, roughness: 0.98 });
// Street grid: broad asphalt, raised sidewalks, curb edges, and restrained lane markings.
const grid = [-144, -72, 0, 72, 144];
for (const x of grid) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(15, 350), roadMat); road.rotation.x=-Math.PI/2; road.position.set(x, -0.1, 0); road.receiveShadow=true; scene.add(road);
  for (const side of [-1,1]) {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 350), concrete); walk.rotation.x=-Math.PI/2; walk.position.set(x+side*10.1,-0.05,0); walk.receiveShadow=true; scene.add(walk);
    box(scene,[.35,.3,350],[x+side*7.65,-.08,0],curbMat,{cast:false});
  }
  for(let z=-165;z<170;z+=12) { if(grid.some(g=>Math.abs(g-z)<11)) continue; const dash=new THREE.Mesh(new THREE.PlaneGeometry(.14,5.1),laneMat); dash.rotation.x=-Math.PI/2; dash.position.set(x,.012,z); scene.add(dash); }
}
for (const z of grid) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(350, 15), roadMat); road.rotation.x=-Math.PI/2; road.position.set(0,-0.095,z); road.receiveShadow=true; scene.add(road);
  for(const side of [-1,1]) {
    const walk=new THREE.Mesh(new THREE.PlaneGeometry(350,5.2),concrete); walk.rotation.x=-Math.PI/2; walk.position.set(0,-.045,z+side*10.1); walk.receiveShadow=true; scene.add(walk);
    box(scene,[350,.3,.35],[0,-.08,z+side*7.65],curbMat,{cast:false});
  }
  for(let x=-165;x<170;x+=12) { if(grid.some(g=>Math.abs(g-x)<11)) continue; const dash=new THREE.Mesh(new THREE.PlaneGeometry(5.1,.14),laneMat); dash.rotation.x=-Math.PI/2; dash.position.set(x,.016,z); scene.add(dash); }
}
// Crosswalk bars at each intersection.
for(const x of grid) for(const z of grid) for(let k=-3;k<=3;k++) {
  if(k===0) continue;
  for(const side of [-1,1]) {
    const a=new THREE.Mesh(new THREE.PlaneGeometry(.72,4),laneMat); a.rotation.x=-Math.PI/2; a.position.set(x+k*1.25,.025,z+side*5.2); scene.add(a);
    const b=new THREE.Mesh(new THREE.PlaneGeometry(4,.72),laneMat); b.rotation.x=-Math.PI/2; b.position.set(x+side*5.2,.025,z+k*1.25); scene.add(b);
  }
}

// Modern mixed-use blocks, varied silhouettes, inset window bands, rooftop machinery and signs.
const facades=[0xb8b3a7,0x89999a,0xc0b29f,0x788b91,0x9caaa6,0xc4c0b5,0x758289,0xb2a89a];
const glassMats=[0x42616b,0x57727a,0x314d59,0x748b8c,0x405e67,0x8ba0a0].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.27,metalness:.48,emissive:c,emissiveIntensity:.065}));
const trim=mat(0xd0cbbf,.55,.18), roofMat=mat(0x686f6f,.85);
let seed=2026; const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function building(bx,bz,w,d,h,idx) {
  const group=new THREE.Group(); group.position.set(bx,0,bz); scene.add(group);
  const facade=mat(facades[idx%facades.length],.82,.05); box(group,[w,h,d],[0,h/2,0],facade);
  box(group,[w+.18,.42,d+.18],[0,h-.2,0],roofMat);
  // Repeated window bays on all street-facing elevations, with subtle sill lines.
  const floors=Math.max(2,Math.floor((h-2)/3.45)); const cols=Math.max(3,Math.floor(w/2.5));
  for(let f=0;f<floors;f++) {
    const y=1.65+f*3.35;
    for(let c=0;c<cols;c++) {
      const x=-w/2+(c+.5)*w/cols;
      const windowWidth=Math.min(1.35,w/cols*.62); const wm=glassMats[(idx+c+f*2)%glassMats.length];
      box(group,[windowWidth,1.55,.09],[x,y,d/2+.055],wm,{cast:false});
      box(group,[windowWidth,1.55,.09],[x,y,-d/2-.055],wm,{cast:false});
      if(c%2===0) {box(group,[.08,1.7,.11],[x-windowWidth/2-.06,y,d/2+.06],trim,{cast:false});box(group,[.08,1.7,.11],[x-windowWidth/2-.06,y,-d/2-.06],trim,{cast:false});}
    }
    const sideCols=Math.max(2,Math.floor(d/2.8));
    for(let c=0;c<sideCols;c++) { const z=-d/2+(c+.5)*d/sideCols; const ww=Math.min(1.35,d/sideCols*.62); const wm=glassMats[(idx+c+f)%glassMats.length];
      box(group,[.09,1.55,ww],[w/2+.055,y,z],wm,{cast:false}); box(group,[.09,1.55,ww],[-w/2-.055,y,z],wm,{cast:false}); }
  }
  // Roof vents and a small parapet.
  for(let i=0;i<2+Math.floor(random()*3);i++){const rw=1+random()*2;box(group,[rw,.75,1.3],[(random()-.5)*w*.55,h+.42,(random()-.5)*d*.55],mat(0x737a78,.8),{cast:false});}
  if(idx%4===0) {const signMat=new THREE.MeshStandardMaterial({color:0xe9b783,emissive:0xe0a26d,emissiveIntensity:.65,roughness:.4});box(group,[w*.36,1.05,.14],[0,h*.53,d/2+.12],signMat,{cast:false});}
  return group;
}
let bi=0;
for(let ix=0;ix<grid.length-1;ix++) for(let iz=0;iz<grid.length-1;iz++) {
  const left=grid[ix]+12, right=grid[ix+1]-12, near=grid[iz]+12, far=grid[iz+1]-12;
  const bw=right-left, bd=far-near, cx=(left+right)/2, cz=(near+far)/2;
  const width=21+random()*11, depth=20+random()*11, height=ix===1&&iz===1?52+random()*17:19+random()*34;
  building(cx+(random()-.5)*5,cz+(random()-.5)*5,width,depth,height,bi++);
  if(random()>.42) {
    const w2=10+random()*7,d2=12+random()*6,h2=12+random()*18;
    const sx=cx+(random()-.5)*(bw-17), sz=cz+(random()-.5)*(bd-17);
    building(sx,sz,w2,d2,h2,bi++);
  }
  // Pocket planting, benches and planters soften the block edges.
  for(let k=0;k<4;k++) {
    const tx=left+5+k*(bw-10)/3, tz=near+5+(k%2)*(bd-10);
    cylinder(scene,.14,.2,1.35,[tx,.62,tz],trunkMat,7);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35+random()*.42,1),k%2?leafMat:leafLight); crown.position.set(tx,2.0,tz); crown.castShadow=true; scene.add(crown);
  }
}

// Street trees and warm, slim modern lamps along the curb.
const lampMat=new THREE.MeshStandardMaterial({color:0xe9d7ad,emissive:0xffd49a,emissiveIntensity:.75,roughness:.3});
for(const x of grid) for(let z=-132;z<=132;z+=36) {
  if(grid.some(g=>Math.abs(g-z)<15)) continue;
  for(const s of [-1,1]) {
    const tx=x+s*13.4; cylinder(scene,.12,.17,3.8,[tx,1.9,z],trunkMat,7);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.55,1),random()>.5?leafMat:leafLight); crown.position.set(tx,4.1,z); crown.scale.set(1,1.18,.92); crown.castShadow=true; scene.add(crown);
    const lx=x+s*6.4; cylinder(scene,.075,.1,5.2,[lx,2.6,z+8],mat(0x505b5a,.45,.65),8);
    box(scene,[.95,.11,.2],[lx,5.08,z+8],mat(0x505b5a,.4,.55),{cast:false});
    const bulb=new THREE.Mesh(new THREE.BoxGeometry(.65,.08,.14),lampMat); bulb.position.set(lx,5.01,z+8); scene.add(bulb);
  }
}
// Harbor water, promenade and a distant line of cranes.
const waterMat=new THREE.MeshStandardMaterial({color:0x537a83,metalness:.48,roughness:.22,transparent:true,opacity:.93});
const water=new THREE.Mesh(new THREE.PlaneGeometry(70,380),waterMat); water.rotation.x=-Math.PI/2; water.position.set(207,-.35,0); scene.add(water);
const seawall=box(scene,[2,2,380],[171,.5,0],mat(0x9b9d92,.82),{cast:false});
for(let i=0;i<5;i++) {
  const cx=179+i*8, cz=-100+i*46; const craneMat=mat(0x697b7b,.62,.48);
  box(scene,[.65,22,.65],[cx,11,cz],craneMat); box(scene,[15,.55,.65],[cx+6,21,cz],craneMat); box(scene,[.4,9,.4],[cx+12,16,cz],craneMat);
}

// Parked performance cars with paint, glass, wheels, lights and interior details.
const carColors=[0xd94e42,0x2d99a0,0xe2b94d,0x536dc0,0xeeeeea,0x3c474c,0x9b5b8c,0x75a676,0xe57942];
const tireMat=mat(0x171b1d,.98), alloyMat=new THREE.MeshStandardMaterial({color:0xbfc4c1,metalness:.86,roughness:.25});
const windowMat=new THREE.MeshPhysicalMaterial({color:0x293d45,metalness:.62,roughness:.17,transparent:true,opacity:.91,clearcoat:1,clearcoatRoughness:.1});
const cars=[];
function makeCar(color,index,x,z,yaw=0) {
  const root=new THREE.Group(); root.position.set(x,0,z); root.rotation.y=yaw; scene.add(root);
  const paint=new THREE.MeshPhysicalMaterial({color,metalness:.72,roughness:.23,clearcoat:1,clearcoatRoughness:.12});
  box(root,[2.08,.54,4.25],[0,.68,0],paint);
  box(root,[1.88,.18,2.35],[0,.98,-.91],paint);
  const cabin=box(root,[1.62,.65,2.12],[0,1.32,-.17],windowMat); cabin.castShadow=true;
  box(root,[1.73,.12,.12],[0,1.02,1.12],paint,{cast:false});
  // hood crease and lower bumper
  box(root,[1.3,.035,1.05],[0,.975,1.28],new THREE.MeshStandardMaterial({color:color,metalness:.5,roughness:.3}),{cast:false});
  box(root,[1.98,.2,.14],[0,.46,2.09],mat(0x242b2c,.45,.25),{cast:false});
  box(root,[1.98,.2,.14],[0,.46,-2.09],mat(0x303536,.45,.2),{cast:false});
  const headMat=new THREE.MeshStandardMaterial({color:0xfff1d0,emissive:0xffdfa1,emissiveIntensity:.55,roughness:.22});
  const tailMat=new THREE.MeshStandardMaterial({color:0xb8312a,emissive:0xe73d31,emissiveIntensity:.5,roughness:.3});
  for(const sx of [-.72,.72]) {
    box(root,[.42,.15,.07],[sx,.74,2.13],headMat,{cast:false}); box(root,[.39,.14,.07],[sx,.74,-2.13],tailMat,{cast:false});
  }
  const wheels=[];
  for(const sx of [-1.02,1.02]) for(const sz of [-1.35,1.35]) {
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.24,16),tireMat); wheel.rotation.z=Math.PI/2; wheel.position.set(sx,.42,sz); wheel.castShadow=true; root.add(wheel); wheels.push(wheel);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.255,12),alloyMat); rim.rotation.z=Math.PI/2; rim.position.copy(wheel.position); root.add(rim);
  }
  // Side mirrors, roof highlight and a readable rear spoiler on alternating models.
  for(const sx of [-1,1]) box(root,[.18,.12,.29],[sx*1.04,1.25,.62],paint,{cast:false});
  if(index%3===0){box(root,[1.8,.12,.16],[0,1.22,-1.92],paint,{cast:false});box(root,[.12,.34,.16],[-.72,1.08,-1.92],paint,{cast:false});box(root,[.12,.34,.16],[.72,1.08,-1.92],paint,{cast:false});}
  root.userData={wheels,velocity:0,parked:true,index}; cars.push(root); return root;
}
// Initial ride sits beside the player; more cars are sprinkled along the boulevard grid.
makeCar(carColors[0],0,1.8,8,Math.PI/2);
const carSpots=[[-3,39,0],[0,-39,Math.PI],[72,27,Math.PI/2],[-72,-30,-Math.PI/2],[72,-86,Math.PI],[144,98,Math.PI/2],[-144,107,0],[31,72,Math.PI]];
carSpots.forEach((p,i)=>makeCar(carColors[(i+1)%carColors.length],i+1,p[0],p[1],p[2]));

// Player: articulated low-poly streetwear character with animated limbs.
const player=new THREE.Group(); player.position.set(8.3,0,8); scene.add(player);
const body=new THREE.Group(); player.add(body);
const skin=mat(0xc78b68,.72), jacket=mat(0x263c46,.65), jacketLight=mat(0x3c5861,.63), pants=mat(0x26313b,.82), shoes=mat(0xe4ded0,.65);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.58,4,8),jacket); torso.position.y=1.38; torso.castShadow=true; body.add(torso);
const chest=new THREE.Mesh(new THREE.BoxGeometry(.48,.44,.12),jacketLight); chest.position.set(0,1.49,.31); chest.castShadow=true; body.add(chest);
const head=new THREE.Mesh(new THREE.SphereGeometry(.31,16,12),skin); head.position.y=2.1; head.scale.set(.88,1.08,.91); head.castShadow=true; body.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.31,12,8),mat(0x25282b,.9)); hair.position.set(0,2.29,-.015); hair.scale.set(.9,.48,.9); body.add(hair);
const armPivots=[],legPivots=[];
for(const s of [-1,1]) {
  const arm=new THREE.Group(); arm.position.set(s*.48,1.63,0); body.add(arm); armPivots.push(arm);
  const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.46,3,7),jacketLight); upper.position.y=-.31; upper.rotation.z=s*.1; upper.castShadow=true; arm.add(upper);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.135,10,8),skin); hand.position.set(0,-.62,.02); arm.add(hand);
  const leg=new THREE.Group(); leg.position.set(s*.22,.91,0); body.add(leg); legPivots.push(leg);
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.55,3,7),pants); thigh.position.y=-.35; thigh.castShadow=true; leg.add(thigh);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(.3,.15,.48),shoes); shoe.position.set(0,-.75,.12); shoe.castShadow=true; leg.add(shoe);
}
let inCar=null, playerYaw=0, playerVertical=0, verticalVelocity=0, walkPhase=0;
const keys=new Set(); let joy={x:0,y:0}, sprinting=false, paused=false;
const clock=new THREE.Clock();
const toastEl=document.querySelector('#toast'); let toastTimer;
function toast(text){toastEl.textContent=text;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2100);}
function nearestCar(){let best=null,dist=Infinity; for(const c of cars){const d=c.position.distanceTo(player.position);if(d<dist){best=c;dist=d;}}return {car:best,dist};}
function enterExit(){if(inCar){player.visible=true;inCar.userData.parked=true;inCar=null;document.querySelector('#statusText').textContent='ON FOOT';document.querySelector('#enterLabel').textContent='ENTER';document.querySelector('#speedCard').classList.remove('visible');player.position.y=0;toast('Back on the street');return;}
  const {car,dist}=nearestCar();if(car&&dist<8){inCar=car;inCar.userData.parked=false;player.visible=false;player.position.copy(car.position);document.querySelector('#statusText').textContent='IN VEHICLE';document.querySelector('#enterLabel').textContent='EXIT';document.querySelector('#speedCard').classList.add('visible');toast('Ride ready — take the long way');}else toast('Move closer to a parked car');}
function doJump(){if(!inCar&&player.position.y<=.03){verticalVelocity=6.8;}}

// Input: keyboard, touch joystick, action buttons and pointer-safe tap handling.
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)enterExit();if(e.code==='Space'&&!e.repeat)doJump();if(e.code==='Escape')togglePause();});
addEventListener('keyup',e=>keys.delete(e.code));
const joyBase=document.querySelector('#joystick'),joyKnob=document.querySelector('#joyKnob');let joyPointer=null;
function setJoy(e){const r=joyBase.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.34,len=Math.hypot(dx,dy),scale=len>max?max/len:1;joy.x=dx*scale/max;joy.y=dy*scale/max;joyKnob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;}
joyBase.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joyBase.setPointerCapture(e.pointerId);setJoy(e);});joyBase.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)setJoy(e);});
function releaseJoy(e){if(e.pointerId!==joyPointer)return;joyPointer=null;joy={x:0,y:0};joyKnob.style.transform='translate(0,0)';}
joyBase.addEventListener('pointerup',releaseJoy);joyBase.addEventListener('pointercancel',releaseJoy);
const jumpBtn=document.querySelector('#jumpBtn'), sprintBtn=document.querySelector('#sprintBtn'), enterBtn=document.querySelector('#enterBtn');
jumpBtn.addEventListener('pointerdown',e=>{e.preventDefault();doJump();jumpBtn.classList.add('pressed');});['pointerup','pointercancel','pointerleave'].forEach(ev=>jumpBtn.addEventListener(ev,()=>jumpBtn.classList.remove('pressed')));
sprintBtn.addEventListener('pointerdown',e=>{e.preventDefault();sprinting=true;sprintBtn.classList.add('pressed');});['pointerup','pointercancel','pointerleave'].forEach(ev=>sprintBtn.addEventListener(ev,()=>{sprinting=false;sprintBtn.classList.remove('pressed');}));
enterBtn.addEventListener('pointerdown',e=>{e.preventDefault();enterExit();});
function togglePause(){paused=!paused;document.querySelector('#pauseOverlay').classList.toggle('active',paused);}
document.querySelector('#pauseBtn').addEventListener('click',togglePause);document.querySelector('#resumeBtn').addEventListener('click',togglePause);
document.querySelector('#soundBtn').addEventListener('click',e=>{const b=e.currentTarget;b.classList.toggle('muted');b.textContent=b.classList.contains('muted')?'♫':'♪';toast(b.classList.contains('muted')?'Audio muted':'Audio on');});

const tmp=new THREE.Vector3(), camTarget=new THREE.Vector3(), camPos=new THREE.Vector3();
function update(dt){
  const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joy.y;
  const strafe=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x;
  const run=sprinting||keys.has('ShiftLeft')||keys.has('ShiftRight');
  if(inCar){
    let throttle=THREE.MathUtils.clamp(forward,-1,1); let steer=THREE.MathUtils.clamp(strafe,-1,1);
    const c=inCar.userData; c.velocity+=throttle*(throttle<0?10:17)*dt; c.velocity*=Math.pow(.985,dt*60); c.velocity=THREE.MathUtils.clamp(c.velocity,-11,32);
    inCar.rotation.y+=steer*dt*(.35+Math.abs(c.velocity)*.042)*(c.velocity<0?-1:1);
    const dir=new THREE.Vector3(Math.sin(inCar.rotation.y),0,Math.cos(inCar.rotation.y)); inCar.position.addScaledVector(dir,c.velocity*dt);
    inCar.position.x=THREE.MathUtils.clamp(inCar.position.x,-160,163);inCar.position.z=THREE.MathUtils.clamp(inCar.position.z,-163,163);
    c.wheels.forEach(w=>{w.rotation.x+=c.velocity*dt*1.9;}); player.position.copy(inCar.position);
    const kmh=Math.round(Math.abs(c.velocity)*4.2);document.querySelector('#speedValue').textContent=String(kmh).padStart(3,'0');document.querySelector('#speedFill').style.width=`${Math.min(kmh/140*100,100)}%`;
    playerYaw=inCar.rotation.y;camTarget.set(inCar.position.x,2.1,inCar.position.z);
    tmp.set(-Math.sin(playerYaw),0,-Math.cos(playerYaw));camPos.copy(inCar.position).addScaledVector(tmp,8.5);camPos.y+=4.2;
  } else {
    let mx=strafe,mz=forward;const mag=Math.hypot(mx,mz);if(mag>1){mx/=mag;mz/=mag;}
    if(mag>.08){playerYaw=Math.atan2(mx,mz);const speed=run?8.6:4.7;player.position.x+=mx*speed*dt;player.position.z+=mz*speed*dt;walkPhase+=dt*(run?12:7);}
    player.position.x=THREE.MathUtils.clamp(player.position.x,-164,164);player.position.z=THREE.MathUtils.clamp(player.position.z,-164,164);
    verticalVelocity-=18*dt;player.position.y+=verticalVelocity*dt;if(player.position.y<0){player.position.y=0;verticalVelocity=0;}
    body.rotation.y=THREE.MathUtils.damp(body.rotation.y,0,10,dt);
    const moving=mag>.08;legPivots.forEach((l,i)=>{l.rotation.x=moving?Math.sin(walkPhase+i*Math.PI)*.68:THREE.MathUtils.damp(l.rotation.x,0,10,dt);});
    armPivots.forEach((a,i)=>{a.rotation.x=moving?-Math.sin(walkPhase+i*Math.PI)*.48:THREE.MathUtils.damp(a.rotation.x,0,10,dt);});
    body.rotation.z=moving?Math.sin(walkPhase*2)*.025:0;
    player.rotation.y=THREE.MathUtils.damp(player.rotation.y,playerYaw,12,dt);
    camTarget.set(player.position.x,1.35+player.position.y,player.position.z);tmp.set(-Math.sin(playerYaw),0,-Math.cos(playerYaw));camPos.set(player.position.x,0,player.position.z).addScaledVector(tmp,7.8);camPos.y=4.25+player.position.y;
  }
  camera.position.lerp(camPos,1-Math.exp(-dt*3.4));const targetSmooth=camTarget;camera.lookAt(targetSmooth);
  // Gentle vehicle settle and contextual district label.
  for(const c of cars)if(c!==inCar&&Math.abs(c.userData.velocity)>.01)c.userData.velocity*=.94;
  const d=player.position;const district=Math.abs(d.x)>120?'HARBOR EDGE':Math.abs(d.x)<45&&Math.abs(d.z)<45?'DOWNTOWN':'WEST HARBOR';document.querySelector('#districtText').textContent=district;
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,120));
// Landscape lock is best-effort; the portrait curtain remains the reliable fallback.
if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});
let last=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000||0,0.04);last=now;if(!paused){update(dt);renderer.render(scene,camera);}}
requestAnimationFrame(frame);

// Place the player in view immediately and greet with the nearby convertible.
camera.position.set(8.3,4.25,.2);camera.lookAt(8.3,1.35,8);toast('Walk up and press E to take a ride');
