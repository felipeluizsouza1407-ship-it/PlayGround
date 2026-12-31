import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import './style.css';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function Game(){
 const mount=useRef(null), keys=useRef({}), [hud,setHud]=useState({cash:1250,wanted:0,mission:'Vá até o ponto amarelo',speed:0,health:100});
 useEffect(()=>{
  const el=mount.current, scene=new THREE.Scene();
  scene.background=new THREE.Color(0x89b7d8); scene.fog=new THREE.Fog(0x89b7d8,90,210);
  const camera=new THREE.PerspectiveCamera(62,el.clientWidth/el.clientHeight,.1,500); camera.position.set(0,7,12);
  const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(el.clientWidth,el.clientHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xcfeaff,0x445044,2.2));
  const sun=new THREE.DirectionalLight(0xfff1d2,3); sun.position.set(-60,90,30); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=sun.shadow.camera.bottom=-100; sun.shadow.camera.right=sun.shadow.camera.top=100; scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x557b50,roughness:.9})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  const roadMat=new THREE.MeshStandardMaterial({color:0x30343a,roughness:.85});
  for(let i=-120;i<=120;i+=30){let r=new THREE.Mesh(new THREE.PlaneGeometry(260,10),roadMat);r.rotation.x=-Math.PI/2;r.position.set(0,.025,i);r.receiveShadow=true;scene.add(r);let r2=r.clone();r2.rotation.z=Math.PI/2;r2.position.set(i,.026,0);scene.add(r2);}
  const lineMat=new THREE.MeshBasicMaterial({color:0xf2df84});
  for(let i=-120;i<=120;i+=30){for(let j=-120;j<120;j+=12){let a=new THREE.Mesh(new THREE.PlaneGeometry(.18,5),lineMat);a.rotation.x=-Math.PI/2;a.position.set(i,.032,j);scene.add(a);let b=a.clone();b.position.set(j,.033,i);b.rotation.z=Math.PI/2;scene.add(b)}}
  const buildingMats=[0x8c9aa6,0xb4aa96,0x7d8e88,0xbaa18c,0x6f7e82].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.8}));
  const buildings=[];
  for(let bx=-105;bx<=105;bx+=30)for(let bz=-105;bz<=105;bz+=30){if(Math.abs(bx)%90===0||Math.abs(bz)%90===0)continue;for(const ox of [-7,7])for(const oz of [-7,7]){const w=9+Math.random()*5,h=8+Math.random()*28,d=9+Math.random()*5;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[Math.floor(Math.random()*buildingMats.length)]);b.position.set(bx+ox,h/2,bz+oz);b.castShadow=b.receiveShadow=true;scene.add(b);buildings.push(b);const roof=new THREE.Mesh(new THREE.BoxGeometry(w*.65,1,d*.65),new THREE.MeshStandardMaterial({color:0x596169}));roof.position.set(bx+ox,h+.5,bz+oz);scene.add(roof)}}
  // player / car
  const car=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.1,0.65,4.2),new THREE.MeshStandardMaterial({color:0xd84b42,metalness:.3,roughness:.35}));body.position.y=.8;body.castShadow=true;car.add(body);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.75,.75,2.1),new THREE.MeshStandardMaterial({color:0x1d2b35,metalness:.6,roughness:.2}));cabin.position.set(0,1.45,.1);cabin.castShadow=true;car.add(cabin);
  for(const x of [-1.05,1.05])for(const z of [-1.35,1.35]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,12),new THREE.MeshStandardMaterial({color:0x17191b,roughness:.7}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);wheel.castShadow=true;car.add(wheel)}
  car.position.set(0,.02,18);scene.add(car);
  // pedestrians
  const people=[];
  for(let i=0;i<35;i++){const p=new THREE.Group();const shirt=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.7,4,8),new THREE.MeshStandardMaterial({color:[0x1e88a8,0xe9a33a,0x7454a8,0xdedede][i%4]}));shirt.position.y=1.05;p.add(shirt);const head=new THREE.Mesh(new THREE.SphereGeometry(.28,8,8),new THREE.MeshStandardMaterial({color:0xb98d68}));head.position.y=1.85;p.add(head);let axis=i%2?'x':'z';p.position.set((Math.random()-.5)*220,0,(Math.random()-.5)*220);p.userData={axis,dir:Math.random()>.5?1:-1,speed:.8+Math.random()*1.2};scene.add(p);people.push(p)}
  // mission marker
  const marker=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.15,32),new THREE.MeshBasicMaterial({color:0xffd84a,transparent:true,opacity:.8}));marker.position.set(-60,.09,-60);scene.add(marker);
  // trees
  for(let i=0;i<40;i++){const x=(Math.random()-.5)*220,z=(Math.random()-.5)*220;if(Math.abs(x%30)<8||Math.abs(z%30)<8)continue;const tr=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,3,7),new THREE.MeshStandardMaterial({color:0x5a3d27}));tr.position.set(x,1.5,z);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.8,8,8),new THREE.MeshStandardMaterial({color:0x3f7042}));crown.position.set(x,4,z);scene.add(tr,crown)}
  let angle=0,speed=0,cash=1250,wanted=0,mission=true,health=100,last=performance.now();
  function down(e){keys.current[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventEvent?.();} function up(e){keys.current[e.code]=false;}
  addEventListener('keydown',down);addEventListener('keyup',up);
  const touchBtns=document.querySelectorAll('[data-key]');touchBtns.forEach(b=>{const on=e=>{e.preventDefault();keys.current[b.dataset.key]=true};const off=e=>{e.preventDefault();keys.current[b.dataset.key]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off)});
  function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;
   const acc=(keys.current.KeyW||keys.current.ArrowUp||keys.current.TOUCH_UP)?15:0-(keys.current.KeyS||keys.current.ArrowDown||keys.current.TOUCH_DOWN)?10:0;
   if(acc>0)speed+=acc*dt; else if(acc<0)speed+=acc*dt; else speed*=Math.pow(.08,dt); speed=clamp(speed,-8,22);
   if(keys.current.KeyA||keys.current.ArrowLeft||keys.current.TOUCH_LEFT)angle+=2.1*dt*(speed>=-.2?1:-1); if(keys.current.KeyD||keys.current.ArrowRight||keys.current.TOUCH_RIGHT)angle-=2.1*dt*(speed>=-.2?1:-1);
   car.rotation.y=-angle;car.position.x+=Math.sin(angle)*speed*dt;car.position.z+=Math.cos(angle)*speed*dt;car.position.x=clamp(car.position.x,-124,124);car.position.z=clamp(car.position.z,-124,124);
   people.forEach(p=>{p.position[p.userData.axis]+=p.userData.dir*p.userData.speed*dt;if(Math.abs(p.position[p.userData.axis])>120)p.userData.dir*=-1;p.rotation.y=p.userData.axis==='x'? (p.userData.dir>0?Math.PI/2:-Math.PI/2):(p.userData.dir>0?0:Math.PI)});
   marker.rotation.y+=dt;marker.position.y=.09+Math.sin(now*.003)*.25;
   if(mission&&Math.hypot(car.position.x-marker.position.x,car.position.z-marker.position.z)<5){mission=false;cash+=500;wanted=1;marker.position.set(75,.09,75)}
   else if(!mission&&Math.hypot(car.position.x-marker.position.x,car.position.z-marker.position.z)<5){mission=true;cash+=750;wanted=0;marker.position.set(-60,.09,-60)}
   const behind=new THREE.Vector3(Math.sin(angle)*-10,6,Math.cos(angle)*-10).add(car.position);camera.position.lerp(behind,1-Math.pow(.005,dt));camera.lookAt(car.position.x,1,car.position.z);
   sun.position.set(car.position.x-60,90,car.position.z+30);renderer.render(scene,camera);
   if(Math.floor(now/150)!=(animate.last||-1)){animate.last=Math.floor(now/150);setHud({cash,wanted,mission:mission?'Missão: entregue no amarelo':'Missão: recolha no ponto amarelo',speed:Math.round(Math.abs(speed)*7),health})}
  } requestAnimationFrame(animate);
  function resize(){camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)} addEventListener('resize',resize);
  return()=>{removeEventListener('keydown',down);removeEventListener('keyup',up);removeEventListener('resize',resize);renderer.dispose();el.removeChild(renderer.domElement)};
 },[]);
 const stars='★'.repeat(hud.wanted)+'☆'.repeat(5-hud.wanted);
 return <><div ref={mount} className="game"/><div className="top"><div className="brand">NEON DISTRICT</div><div className="cash">$ {hud.cash}</div><div className="wanted">{stars}</div></div><div className="mission"><b>{hud.mission}</b><span>{hud.health}% integridade</span></div><div className="speed"><strong>{hud.speed}</strong><small>KM/H</small></div><div className="controls"><button data-key="TOUCH_UP">▲</button><div><button data-key="TOUCH_LEFT">◀</button><button data-key="TOUCH_DOWN">▼</button><button data-key="TOUCH_RIGHT">▶</button></div></div></>;
}
createRoot(document.getElementById('root')).render(<Game/>);
