
// CONTROLES E CICLO DO JOGO
const keys = {};
let stickX = 0, stickY = 0;
let dragging = false, dragX = 0, dragY = 0;

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF') setFlash(!state.flash);
  if (e.code === 'Space') {
    e.prevent.preventDefault?.();
    if (state.active && state.jump <= 0) state.velocityY = 5.2;
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

canvas.addEventListener('pointerdown', e => {
  if (!state.active || e.target.closest?.('.mobile-ui')) return;
  dragging = true; dragX = e.clientX; dragY = e.clientY;
});
window.addEventListener('pointermove', e => {
  if (!dragging) return;
  state.yaw -= (e.clientX - dragX) * 0.0028;
  state.pitch = clamp(state.pitch - (e.clientY - dragY) * 0.0022, -1.25, 1.25);
  dragX = e.clientX; dragY = e.clientY;
});
window.addEventListener('pointerup', () => { dragging = false; });

const playBtn = document.querySelector('#playBtn');
const restartBtn = document.querySelector('#restartBtn');
playBtn?.addEventListener('click', startGame);
restartBtn?.addEventListener('click', () => location.reload());
document.querySelector('#interactBtn')?.addEventListener('pointerdown', e => { e.preventDefault(); interact(); });
document.querySelector('#lightBtn')?.addEventListener('pointerdown', e => { e.preventDefault(); setFlash(!state.flash); });
document.querySelector('#jumpBtn')?.addEventListener('pointerdown', e => { e.preventDefault(); if (state.active && state.jump <= 0) state.velocityY = 5.2; });

const stickArea = document.querySelector('#stickArea');
const stick = document.querySelector('#stick');
let stickTouch = null;
function moveStick(e) {
  const touch = [...e.touches].find(t => t.identifier === stickTouch) || e.touches[0];
  if (!touch) return;
  const r = stickArea.getBoundingClientRect();
  let dx = touch.clientX - (r.left + r.width / 2);
  let dy = touch.clientY - (r.top + r.height / 2);
  const len = Math.hypot(dx, dy), max = r.width * .32;
  if (len > max) { dx *= max / len; dy *= max / len; }
  stick.style.transform = `translate(${dx}px,${dy}px)`;
  stickX = dx / max; stickY = dy / max;
}
stickArea?.addEventListener('touchstart', e => { e.preventDefault(); stickTouch = e.changedTouches[0].identifier; moveStick(e); }, {passive:false});
stickArea?.addEventListener('touchmove', e => { e.preventDefault(); moveStick(e); }, {passive:false});
function resetStick(){stickTouch=null;stickX=0;stickY=0;if(stick)stick.style.transform='translate(0,0)';}
stickArea?.addEventListener('touchend', resetStick);
stickArea?.addEventListener('touchcancel', resetStick);

const lookZone = document.querySelector('#lookZone');
let lookTouch = null, lx=0, ly=0;
lookZone?.addEventListener('touchstart', e => { const t=e.changedTouches[0]; lookTouch=t.identifier; lx=t.clientX; ly=t.clientY; }, {passive:true});
lookZone?.addEventListener('touchmove', e => { const t=[...e.changedTouches].find(q=>q.identifier===lookTouch); if(!t)return; state.yaw -= (t.clientX-lx)*.004; state.pitch=clamp(state.pitch-(t.clientY-ly)*.003,-1.25,1.25); lx=t.clientX;ly=t.clientY; }, {passive:true});
lookZone?.addEventListener('touchend', ()=>lookTouch=null);

const runBtn = document.querySelector('#runBtn');
runBtn?.addEventListener('pointerdown', e => { e.preventDefault(); state.run=true; runBtn.classList.add('active'); });
runBtn?.addEventListener('pointerup', () => { state.run=false; runBtn.classList.remove('active'); });
runBtn?.addEventListener('pointerleave', () => { state.run=false; runBtn.classList.remove('active'); });

function blocked(x,z) {
  if (Math.abs(x)>86 || Math.abs(z)>86) return true;
  for (const a of solidAreas) if (Math.hypot(x-a.x,z-a.z)<a.r) return true;
  if (Math.hypot(x-36,z-8)<12.8) return true;
  return false;
}

function updateHUD() {
  document.querySelector('#fuelCount').textContent=String(state.fuel).padStart(2,'0');
  document.querySelector('#partCount').textContent=String(state.parts).padStart(2,'0');
  document.querySelector('#batteryValue').textContent=`${Math.ceil(state.battery)}%`;
  document.querySelector('#batteryBar').style.width=`${state.battery}%`;
  document.querySelector('#warmthBar').style.width=`${state.warmth}%`;
  document.querySelector('#warmthValue').textContent=state.warmth>70?'ESTÁVEL':state.warmth>35?'FRIO':'CRÍTICO';
  const towerAngle=Math.atan2(-62-player.z,2-player.x)-state.yaw;
  document.querySelector('#needle').style.transform=`rotate(${THREE.MathUtils.radToDeg(towerAngle)}deg)`;
  document.querySelector('#distance').textContent=`${Math.round(Math.hypot(player.x-2,player.z+62))} m`;
  const n=nearest();
  const hint=document.querySelector('#hint');
  if(n){hint.classList.remove('hidden');document.querySelector('#hintText').textContent=n.kind==='tower'?'Ativar torre':n.kind==='fire'?(n.obj.on?'Fogueira acesa':'Acender fogueira'):(n.obj.type==='fuel'?'Coletar combustível':'Coletar peça');}
  else hint.classList.add('hidden');
}

function resize() {
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
}
window.addEventListener('resize',resize);

let previous=performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt=Math.min((now-previous)/1000,.05); previous=now;

  if(state.active && !state.ended) {
    state.elapsed+=dt;
    const minutes=18*60+40+state.elapsed*.22;
    const hh=Math.floor(minutes/60)%24, mm=Math.floor(minutes%60);
    document.querySelector('#timeReadout').textContent=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
    state.night=(1-Math.cos(Math.min(state.elapsed/210,1)*Math.PI))/2;
    document.querySelector('#period').textContent=state.night>.65?'NOITE PROFUNDA':state.night>.35?'ANOITECER':'FIM DE TARDE';

    let forward=(keys.KeyW?-1:0)+(keys.KeyS?1:0)-stickY;
    let strafe=(keys.KeyD?1:0)+(keys.KeyA?-1:0)+stickX;
    const running=(keys.ShiftLeft||keys.ShiftRight||state.run);
    state.run=running;
    const speed=player.speed*(running?1.65:1);
    if(forward||strafe) {
      const len=Math.hypot(forward,strafe)||1; forward/=len; strafe/=len;
      const dx=-forward*Math.sin(state.yaw)+strafe*Math.cos(state.yaw);
      const dz=-forward*Math.cos(state.yaw)-strafe*Math.sin(state.yaw);
      const nx=player.x+dx*speed*dt, nz=player.z+dz*speed*dt;
      if(!blocked(nx,player.z))player.x=nx;
      if(!blocked(player.x,nz))player.z=nz;
    }

    if(state.velocityY!==0 || state.jump>0) {
      state.velocityY-=9.8*dt; state.jump+=state.velocityY*dt;
      if(state.jump<0){state.jump=0;state.velocityY=0;}
    }

    if(state.flash) { state.battery=Math.max(0,state.battery-dt*.85); if(state.battery<=0)setFlash(false); }

    let nearFire=false;
    for(const f of fires) if(f.on && Math.hypot(player.x-f.x,player.z-f.z)<4.8) nearFire=true;
    state.warmth=clamp(state.warmth+(nearFire?dt*7:-dt*(state.night>.5?1.8:.55)),0,100);
    if(state.warmth<=0) showEnd(false);

    let danger=0;
    for(const e of enemies) {
      e.angle+=dt*e.speed*.12;
      const d=Math.hypot(player.x-e.mesh.position.x,player.z-e.mesh.position.z);
      if(d<32 && state.night>.12) {
        const dx=(player.x-e.mesh.position.x)/Math.max(d,.1);
        const dz=(player.z-e.mesh.position.z)/Math.max(d,.1);
        e.mesh.position.x+=dx*dt*(.8+e.speed*.35)*(d<8?1.8:1);
        e.mesh.position.z+=dz*dt*(.8+e.speed*.35)*(d<8?1.8:1);
        e.mesh.lookAt(player.x,1.1,player.z);
        if(d<2.2) danger=Math.max(danger,1-(d/2.2));
      }
    }
    document.querySelector('#danger').style.opacity=danger*.72;
    if(danger>.92) showEnd(false);

    for(const it of items) if(!it.got){it.mesh.rotation.y+=dt*.8;it.ring.rotation.z+=dt*.7;it.mesh.position.y=it.baseY+Math.sin(now*.002+it.x)*.08;}
    for(const f of fires) if(f.on){f.flame.rotation.z=Math.sin(now*.008+f.x)*.12;f.flame.scale.y=.9+Math.sin(now*.012+f.z)*.12;}

    camera.position.set(player.x,1.68+state.jump,player.z);
    camera.rotation.order='YXZ';camera.rotation.y=state.yaw;camera.rotation.x=state.pitch;

    const sunset=1-state.night*.75;
    sun.intensity=2.2*sunset+.18;
    hemi.intensity=1.65*(.38+sunset*.62);
    fireGlow.intensity=state.night>1.1?3.5:2.5;
    scene.background.setRGB(.61-sunset*.08,.42-sunset*.08,.32-sunset*.1);
    scene.fog.color.setRGB(.39-sunset*.08,.35-sunset*.08,.30-sunset*.08);
    updateHUD();
  } else if(!state.ended) {
    camera.position.set(0,1.68,3);
  }

  renderer.render(scene,camera);
}

camera.lookAt(0,1.2,-5);
requestAnimationFrame(animate);
