import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import './style.css';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function Game(){
 const mount=useRef(null), keys=useRef({}), [hud,setHud]=useState({cash:2450,wanted:0,mission:'ORIGEM • Vá ao marcador',speed:0,health:100,heat:'SEGURA',ammo:24,zone:'CENTRO'});
 useEffect(()=>{
  const el=mount.current,scene=new THREE.Scene();scene.background=new THREE.Color(0x88b9dc);scene.fog=new THREE.FogExp2(0x88b9dc,.0028);
  const camera=new THREE.PerspectiveCamera(58,el.clientWidth/el.clientHeight,.1,700);const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(el.clientWidth,el.clientHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xcce7ff,0x3d4a36,2));const sun=new THREE.DirectionalLight(0xffe4b5,2.8);sun.position.set(-80,120,60);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=sun.shadow.camera.bottom=-130;sun.shadow.camera.right=sun.shadow.camera.top=130;scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(520,520),new THREE.MeshStandardMaterial({color:0x557151,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const asphalt=new THREE.MeshStandardMaterial({color:0x292d31,roughness:.78,metalness:.05});
  for(let i=-240;i<=240;i+=40){for(const z of [i]){const r=new THREE.Mesh(new THREE.PlaneGeometry(480,12),asphalt);r.rotation.x=-Math.PI/2;r.position.set(0,.025,z);r.receiveShadow=true;scene.add(r);const r2=r.clone();r2.rotation.z=Math.PI/2;r2.position.set(z,.027,0);scene.add(r2)}}
  const lineMat=new THREE.MeshBasicMaterial({color:0xe1d89b});
  for(let i=-240;i<=240;i+=40){for(let j=-240;j<240;j+=10){const d=new THREE.Mesh(new THREE.PlaneGeometry(.16,4),lineMat);d.rotation.x=-Math.PI/2;d.position.set(i,.04,j);scene.add(d);const c=d.clone();c.position.set(j,.041,i);scene.add(c)}}
  // Buildings form dense blocks and leave major avenues.
  const pal=[0x89939b,0xb2aa99,0x747f7e,0xb79882,0x667681,0x9b9b8a];
  for(let bx=-220;bx<=220;bx+=40)for(let bz=-220;bz<=220;bz+=40){if(Math.abs(bx)<45&&Math.abs(bz)<45)continue;for(const ox of [-9,9])for(const oz of [-9,9]){const w=12+Math.random()*4,d=12+Math.random()*4,h=10+Math.random()*38;const mat=new THREE.MeshStandardMaterial({color:pal[(Math.abs(bx+bz)+bx+bz)%pal.length>=0?(Math.abs(bx+bz)+bx+bz)%pal.length:0],roughness:.72,metalness:.08});const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);b.position.set(bx+ox,h/2,bz+oz);b.castShadow=b.receiveShadow=true;scene.add(b);if(h>35){const glass=new THREE.Mesh(new THREE.BoxGeometry(w+.05,h*.42,d+.05),new THREE.MeshStandardMaterial({color:0x1c3548,metalness:.5,roughness:.15,transparent:true,opacity:.82}));glass.position.set(bx+ox,h*.55,bz+oz);glass.castShadow=true;scene.add(glass)}}}
  // waterfront / port edge
  const water=new THREE.Mesh(new THREE.PlaneGeometry(520,45),new THREE.MeshStandardMaterial({color:0x2d7891,roughness:.25,metalness:.25}));water.rotation.x=-Math.PI/2;water.position.set(0,-.05,-257);scene.add(water);
  // vehicles
  function makeCar(color,police=false){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.68,4.35),new THREE.MeshStandardMaterial({color,metalness:.45,roughness:.28}));body.position.y=.78;body.castShadow=true;g.add(body);const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.78,.72,2.18),new THREE.MeshStandardMaterial({color:police?0x18232b:0x17212a,metalness:.65,roughness:.18}));cabin.position.set(0,1.43,.05);cabin.castShadow=true;g.add(cabin);for(const x of [-1.08,1.08])for(const z of [-1.42,1.42]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,14),new THREE.MeshStandardMaterial({color:0x111214,roughness:.72}));w.rotation.z=Math.PI/2;w.position.set(x,.46,z);w.castShadow=true;g.add(w)}if(police){const l1=new THREE.Mesh(new THREE.BoxGeometry(.55,.12,.25),new THREE.MeshBasicMaterial({color:0x308cff}));l1.position.set(-.45,1.82,.05);g.add(l1);const l2=l1.clone();l2.position.x=.45;l2.material=new THREE.MeshBasicMaterial({color:0xff3b46});g.add(l2)}return g}
  const car=makeCar(0xb52d32);car.position.set(0,.02,18);scene.add(car);
  const traffic=[];const trafficColors=[0x577b96,0xd3d1c3,0x31343a,0x9caa64,0xc78d45,0x7e4f71];
  for(let i=0;i<24;i++){const c=makeCar(trafficColors[i%trafficColors.length]);const horizontal=i%2===0;c.position.set(horizontal?(i%2?120:-120):((i%6-3)*40),.02,horizontal?((i%6-3)*40): (i%2?120:-120));c.userData={horizontal,speed:5+Math.random()*5,dir:i%4<2?1:-1};c.rotation.y=horizontal?(c.userData.dir>0?Math.PI/2:-Math.PI/2):(c.userData.dir>0?0:Math.PI);scene.add(c);traffic.push(c)}
  // police starts nearby and hunts the player after wanted level
  const police=[];for(let i=0;i<3;i++){const p=makeCar(0xf0f1e6,true);p.position.set((i-1)*18,.02,-50-i*12);scene.add(p);police.push(p)}
  // pedestrians
  const people=[];const shirtColors=[0x21a0a5,0xe9a33a,0x7454a8,0xdddede,0xb84d50];
  for(let i=0;i<55;i++){const p=new THREE.Group();const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.65,4,8),new THREE.MeshStandardMaterial({color:shirtColors[i%5]}));torso.position.y=1.05;p.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.25,8,8),new THREE.MeshStandardMaterial({color:[0xd1aa82,0x9b704f,0x704a36][i%3]}));head.position.y=1.82;p.add(head);const axis=i%2?'x':'z';p.position.set((Math.random()-.5)*430,0,(Math.random()-.5)*430);p.userData={axis,dir:Math.random()>.5?1:-1,speed:.9+Math.random()*1.1};scene.add(p);people.push(p)}
  // park / landmarks
  for(let i=0;i<55;i++){const x=-210+Math.random()*420,z=-210+Math.random()*420;if(Math.abs(x%40)<9&&Math.abs(z%40)<9)continue;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.23,.35,3,7),new THREE.MeshStandardMaterial({color:0x61402a}));trunk.position.set(x,1.5,z);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7,1),new THREE.MeshStandardMaterial({color:0x3d7041,roughness:.9}));crown.position.set(x,4,z);scene.add(trunk,crown)}
  const landmarks=[];for(const [x,z,label] of [[-120,-120,'OFICINA'],[120,-120,'DISTRITO'],[120,120,'PORTO']]){const ring=new THREE.Mesh(new THREE.TorusGeometry(3.2,.22,8,28),new THREE.MeshBasicMaterial({color:0xffcf38}));ring.rotation.x=Math.PI/2;ring.position.set(x,.9,z);scene.add(ring);landmarks.push(ring)}
  const marker=new THREE.Mesh(new THREE.CylinderGeometry(4,4,.18,32),new THREE.MeshBasicMaterial({color:0xffd83d,transparent:true,opacity:.82}));marker.position.set(-120,.09,-120);scene.add(marker);
  let angle=0,speed=0,cash=2450,wanted=0,health=100,stage=0,ammo=24,last=performance.now(),time=0;
  const objectives=[[-120,-120,'Oficina • Roube um carro esportivo'],[120,-120,'Distrito • Confira o esconderijo'],[120,120,'Porto • Entregue a carga'],[-120,120,'Centro • Encontre a saída segura']];
  function key(e,v){keys.current[e.code]=v;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()};
  const kd=e=>key(e,true),ku=e=>key(e,false);addEventListener('keydown',kd);addEventListener('keyup',ku);
  const touchBtns=document.querySelectorAll('[data-key]');touchBtns.forEach(b=>{const on=e=>{e.preventDefault();keys.current[b.dataset.key]=true},off=e=>{e.preventDefault();keys.current[b.dataset.key]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off)});
  function shoot(){if(ammo>0&&wanted<5){ammo--;wanted=Math.min(5,wanted+.5)}}
  const space=e=>{if(e.code==='Space')shoot()};addEventListener('keydown',space);
  function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;time+=dt;
   const forward=keys.current.KeyW||keys.current.ArrowUp||keys.current.TOUCH_UP,back=keys.current.KeyS||keys.current.ArrowDown||keys.current.TOUCH_DOWN;
   if(forward)speed+=16*dt;if(back)speed-=11*dt;if(!forward&&!back)speed*=Math.pow(.09,dt);speed=clamp(speed,-9,26);
   const steer=(keys.current.KeyA||keys.current.ArrowLeft||keys.current.TOUCH_LEFT?1:0)-(keys.current.KeyD||keys.current.ArrowRight||keys.current.TOUCH_RIGHT?1:0);if(Math.abs(speed)>.4)angle+=steer*1.7*dt*(speed>=0?1:-1)*clamp(Math.abs(speed)/8,.25,1);
   car.rotation.y=-angle;car.position.x+=Math.sin(angle)*speed*dt;car.position.z+=Math.cos(angle)*speed*dt;car.position.x=clamp(car.position.x,-238,238);car.position.z=clamp(car.position.z,-238,238);
   traffic.forEach((c,i)=>{if(c.userData.horizontal)c.position.x+=c.userData.dir*c.userData.speed*dt;else c.position.z+=c.userData.dir*c.userData.speed*dt;if(Math.abs(c.position[c.userData.horizontal?'x':'z'])>230)c.userData.dir*=-1});
   people.forEach(p=>{p.position[p.userData.axis]+=p.userData.dir*p.userData.speed*dt;if(Math.abs(p.position[p.userData.axis])>220)p.userData.dir*=-1;p.rotation.y=p.userData.axis==='x'?(p.userData.dir>0?Math.PI/2:-Math.PI/2):(p.userData.dir>0?0:Math.PI)});
   if(wanted>0){wanted=Math.max(0,wanted-dt*.018);police.forEach((p,i)=>{const dx=car.position.x-p.position.x,dz=car.position.z-p.position.z,d=Math.hypot(dx,dz);if(d>5){const pa=Math.atan2(dx,dz);p.rotation.y=-pa;p.position.x+=Math.sin(pa)*dt*(7+wanted*1.5);p.position.z+=Math.cos(pa)*dt*(7+wanted*1.5)}})}
   marker.position.y=.09+Math.sin(now*.003)*.45;marker.rotation.y+=dt*.7;const obj=objectives[stage];marker.position.x=obj[0];marker.position.z=obj[1];
   if(Math.hypot(car.position.x-obj[0],car.position.z-obj[1])<6){stage=(stage+1)%objectives.length;cash+=500;wanted=Math.min(5,wanted+.5);ammo+=12}
   if(stage===0){wanted=Math.max(wanted,0)}
   landmarks.forEach((r,i)=>r.rotation.z+=dt*(i%2?.5:-.5));
   const behind=new THREE.Vector3(Math.sin(angle)*-11,6.5,Math.cos(angle)*-11).add(car.position);camera.position.lerp(behind,1-Math.pow(.003,dt));camera.lookAt(car.position.x,1.2,car.position.z);
   sun.position.set(car.position.x-80,120,car.position.z+60);
   const zone=Math.abs(car.position.x)<80&&Math.abs(car.position.z)<80?'CENTRO':car.position.z>150?'PORTO':car.position.x< -150?'VILA':'DISTRITO';renderer.render(scene,camera);
   if(Math.floor(now/180)!=(animate.last||-1)){animate.last=Math.floor(now/180);setHud({cash,wanted:Math.round(wanted),mission:objectives[stage][2],speed:Math.round(Math.abs(speed)*7),health,heat:wanted>=3?'POLÍCIA':wanted>0?'PROCURADO':'SEGURA',ammo,zone})}
  }requestAnimationFrame(animate);
  function resize(){camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)}addEventListener('resize',resize);
  return()=>{removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('keydown',space);removeEventListener('resize',resize);renderer.dispose();el.removeChild(renderer.domElement)};
 },[]);
 const stars='★'.repeat(hud.wanted)+'☆'.repeat(5-hud.wanted);
 return <><div ref={mount} className="game"/><div className="hud-top"><div className="brand"><b>METRO</b><span>CRIMINAL</span></div><div className="stats"><strong>$ {hud.cash.toLocaleString()}</strong><div className={hud.heat==='SEGURA'?'wanted safe':'wanted'}>{stars}</div></div></div><div className="mission"><small>MISSÃO ATIVA</small><b>{hud.mission}</b><div className="mission-line"><i/><span>{hud.zone}</span></div></div><div className="status"><span>VIDA <b>{hud.health}%</b></span><span>MUNIÇÃO <b>{hud.ammo}</b></span></div><div className="minimap"><div className="map-grid"/><div className="player-arrow"/><div className="target-dot"/><span>N</span></div><div className="speed"><strong>{hud.speed}</strong><small>KM/H</small></div><div className="controls"><button data-key="TOUCH_UP">▲</button><div><button data-key="TOUCH_LEFT">◀</button><button data-key="TOUCH_DOWN">▼</button><button data-key="TOUCH_RIGHT">▶</button></div></div><button className="shoot" onPointerDown={()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))}>●</button></>;
}
createRoot(document.getElementById('root')).render(<Game/>);
