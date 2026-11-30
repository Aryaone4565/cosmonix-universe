import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const worlds = [
  { name:'Mercury', type:'Terrestrial planet', color:'#a9a49e', size:0.38, orbit:5.2, year:'88 Earth days', day:'58.6 Earth days', moons:'0', fact:'The smallest planet, with a heavily cratered surface.' },
  { name:'Venus', type:'Terrestrial planet', color:'#e6b875', size:0.62, orbit:7.1, year:'225 Earth days', day:'243 Earth days', moons:'0', fact:'A dense atmosphere traps heat, making Venus the hottest planet.' },
  { name:'Earth', type:'Terrestrial planet', color:'#4b9de8', size:0.66, orbit:9.2, year:'365.25 days', day:'23 h 56 min', moons:'1', fact:'Our home world, with stable liquid water on its surface.' },
  { name:'Mars', type:'Terrestrial planet', color:'#d66d4d', size:0.5, orbit:11.4, year:'687 Earth days', day:'24 h 37 min', moons:'2', fact:'A cold desert world with the largest volcano in the Solar System.' },
  { name:'Jupiter', type:'Gas giant', color:'#d6ad83', size:1.45, orbit:15.3, year:'11.86 Earth years', day:'9 h 56 min', moons:'95+', fact:'The largest planet, famous for its Great Red Spot.' },
  { name:'Saturn', type:'Gas giant', color:'#e6d2a2', size:1.2, orbit:19.2, year:'29.45 Earth years', day:'10 h 42 min', moons:'146+', fact:'Its spectacular rings are made mostly of ice and rocky particles.' },
  { name:'Uranus', type:'Ice giant', color:'#8ed8dc', size:0.88, orbit:23.1, year:'84 Earth years', day:'17 h 14 min', moons:'28', fact:'An ice giant that rotates almost on its side.' },
  { name:'Neptune', type:'Ice giant', color:'#4779db', size:0.86, orbit:27.0, year:'164.8 Earth years', day:'16 h 6 min', moons:'16', fact:'A distant, dark-blue world with supersonic winds.' }
];

function makePlanetTexture(base, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0,0,256,128);
  let n = seed;
  for (let i=0;i<650;i++) {
    n = (n * 1664525 + 1013904223) % 4294967296;
    const x = (n / 4294967296) * 128;
    n = (n * 1664525 + 1013904223) % 4294967296;
    const y = (n / 4294967296) * 256;
    const w = 8 + (n % 70), h = 2 + (n % 12);
    ctx.fillStyle = i%3===0 ? 'rgba(255,255,255,.12)' : 'rgba(12,20,35,.10)';
    ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

function Universe({ selected, setSelected, playing, speed }) {
  const host = useRef(null);
  const [renderError, setRenderError] = useState(false);
  const api = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050812');
    const camera = new THREE.PerspectiveCamera(45, el.clientWidth/el.clientHeight, 0.1, 500);
    camera.position.set(0, 24, 42);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.055;
    controls.minDistance = 8; controls.maxDistance = 90;
    controls.maxPolarAngle = Math.PI * 0.49;
    scene.add(new THREE.AmbientLight(0x8094c2, 1.1));
    const sunLight = new THREE.PointLight(0xffffff, 3.5, 180); scene.add(sunLight);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 18), new THREE.MeshBasicMaterial({ color:0xffc66d }));
    scene.add(sun);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(2.7, 20, 14), new THREE.MeshBasicMaterial({ color:0xffa43b, transparent:true, opacity:.12 }));
    scene.add(glow);
    const starsGeo = new THREE.BufferGeometry();
    const positions = [];
    for(let i=0;i<850;i++) {
      const r=65+Math.random()*100, a=Math.random()*Math.PI*2, y=(Math.random()-.5)*100;
      positions.push(Math.cos(a)*r,y,Math.sin(a)*r);
    }
    starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    const stars = new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0xb9c9ff,size:.22,transparent:true,opacity:.8}));
    scene.add(stars);
    const planetObjects = worlds.map((p,i) => {
      const pivot = new THREE.Group(); scene.add(pivot);
      const material = new THREE.MeshStandardMaterial({ map:makePlanetTexture(p.color, i+7), roughness:.92, metalness:.02 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.size, 20, 16), material);
      mesh.position.x = p.orbit; pivot.add(mesh);
      if (p.name==='Saturn') {
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.45,2.35,80), new THREE.MeshBasicMaterial({color:0xcbb98f,side:THREE.DoubleSide,transparent:true,opacity:.72}));
        ring.rotation.x = Math.PI/2.35; mesh.add(ring);
      }
      const orbit = new THREE.Mesh(new THREE.RingGeometry(p.orbit-.018,p.orbit+.018,180), new THREE.MeshBasicMaterial({color:0x52617f,side:THREE.DoubleSide,transparent:true,opacity:.38}));
      orbit.rotation.x = Math.PI/2; scene.add(orbit);
      mesh.userData.name=p.name;
      return { pivot, mesh, orbitSpeed:0.12/(i+1.4), spin:0.3/(i+1) };
    });
    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const onClick = (event) => {
      const rect=renderer.domElement.getBoundingClientRect();
      pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
      pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(pointer,camera);
      const hits=raycaster.intersectObjects(planetObjects.map(p=>p.mesh));
      if(hits.length) setSelected(hits[0].object.userData.name);
    };
    renderer.domElement.addEventListener('pointerdown',onClick);
    let frame=0, raf=0;
    const animate=()=>{
      raf=requestAnimationFrame(animate);
      if (api.current?.playing) {
        frame += 0.0018 * api.current.speed;
        planetObjects.forEach((p,i)=>{ p.pivot.rotation.y=frame*p.orbitSpeed*12; p.mesh.rotation.y += p.spin*.003; });
        sun.rotation.y += .0007;
      }
      controls.update(); renderer.render(scene,camera);
    };
    animate();
    const resize=()=>{
      const w=el.clientWidth,h=el.clientHeight;
      camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1));
    };
    const observer=new ResizeObserver(resize); observer.observe(el);
    api.current={camera,controls,playing,speed,planetObjects};
    return ()=>{ cancelAnimationFrame(raf); observer.disconnect(); renderer.domElement.removeEventListener('pointerdown',onClick); controls.dispose(); renderer.dispose(); if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement); };
    } catch (error) {
      console.error('COSMONIX WebGL initialization failed:', error);
      setRenderError(true);
    }
  }, []);
  useEffect(()=>{ if(api.current){api.current.playing=playing;api.current.speed=speed;} },[playing,speed]);
  useEffect(()=>{
    if(!api.current)return;
    const item=worlds.find(p=>p.name===selected);
    const obj=api.current.planetObjects[worlds.indexOf(item)];
    if(obj){ const v=obj.mesh.getWorldPosition(new THREE.Vector3()); api.current.controls.target.set(v.x,0,v.z); }
  },[selected]);
  return <div className={'universe-canvas '+(renderError?'render-fallback':'')} ref={host}>{renderError && <div className="render-message"><div className="fallback-solar">☀</div><strong>3D VIEW UNAVAILABLE</strong><span>Your browser could not start WebGL. The planet explorer below is still available.</span><button onClick={()=>window.location.reload()}>RETRY 3D VIEW</button></div>}<div className="canvas-hint">{renderError?'COSMONIX PLANET EXPLORER':'DRAG TO ORBIT · PINCH TO ZOOM · TAP A PLANET'}</div>{!renderError && <div className="sun-label">☀ SOL</div>}</div>
}

export default function App() {
  const [selected,setSelected]=useState('Earth');
  const [playing,setPlaying]=useState(true);
  const [speed,setSpeed]=useState(1);
  const [section,setSection]=useState('Solar system');
  const planet=worlds.find(p=>p.name===selected);
  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">✦</span><span>COSMO<span className="brand-accent">NIX</span><small>UNIVERSE EXPLORER</small></span></a>
      <div className="top-status"><i/> SYSTEM ONLINE <span>·</span> SCIENCE MODE</div>
      <button className="profile-button" aria-label="Profile">AG</button>
    </header>
    <div className="workspace">
      <aside className="sidebar">
        <div className="side-label">EXPLORE</div>
        {['Solar system','Nearby stars','Exoplanets','Milky Way','Deep universe'].map((s,i)=><button key={s} onClick={()=>setSection(s)} className={'nav-item '+(section===s?'active':'')}><span>{['☼','✧','◎','◉','✦'][i]}</span>{s}{i===0&&<b>LIVE</b>}</button>)}
        <div className="side-divider"/>
        <div className="side-label">YOUR MISSION</div>
        <div className="mission-card"><span className="mission-icon">⌁</span><strong>Curiosity has no limits.</strong><p>Travel through worlds, stars and galaxies — one discovery at a time.</p></div>
        <div className="sidebar-foot">CREATED BY <strong>ARYA GUPTA</strong><br/>COSMONIX BUILD 0.1</div>
      </aside>
      <section className="main-content">
        <div className="page-heading"><div><div className="eyebrow">THE LOCAL NEIGHBOURHOOD</div><h1>{section}</h1><p>Our cosmic home, from the Sun to the edge of the planetary frontier.</p></div><div className="live-pill"><i/> SIMULATION ACTIVE</div></div>
        {section==='Solar system' ? <>
          <div className="universe-frame"><Universe selected={selected} setSelected={setSelected} playing={playing} speed={speed}/><div className="frame-top"><span>01 / SOLAR SYSTEM</span><span>ILLUSTRATIVE ORBITAL VIEW</span></div></div>
          <div className="control-bar">
            <button className="play-button" onClick={()=>setPlaying(!playing)}>{playing?'Ⅱ':'▶'} <span>{playing?'PAUSE':'PLAY'}</span></button>
            <div className="control-divider"/>
            <span className="control-caption">TIME SPEED</span>
            <input aria-label="Simulation speed" type="range" min=".2" max="4" step=".2" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/>
            <strong className="speed-value">{speed.toFixed(1)}×</strong>
            <button className="reset-button" onClick={()=>{setSelected('Earth');setSpeed(1);setPlaying(true);}}>↺ RESET</button>
          </div>
          <div className="planet-section"><div className="section-title"><div><div className="eyebrow">CHOOSE YOUR DESTINATION</div><h2>Planetary systems</h2></div><span>8 WORLDS</span></div><div className="planet-list">{worlds.map((p,i)=><button key={p.name} onClick={()=>setSelected(p.name)} className={'planet-chip '+(selected===p.name?'chosen':'')}><span className="planet-dot" style={{'--planet':p.color,'--size':i>3?'20px':'15px'}}/><span>{p.name}</span></button>)}</div></div>
          <div className="detail-card"><div className="detail-orb" style={{'--planet':planet.color}}/><div className="detail-main"><div className="eyebrow">PLANET PROFILE · {planet.type.toUpperCase()}</div><h2>{planet.name}</h2><p>{planet.fact}</p></div><div className="detail-stats"><div><small>ORBITAL PERIOD</small><strong>{planet.year}</strong></div><div><small>ROTATION PERIOD</small><strong>{planet.day}</strong></div><div><small>KNOWN MOONS</small><strong>{planet.moons}</strong></div></div></div>
        </> : <div className="coming-card"><div className="coming-icon">✧</div><div className="eyebrow">NEXT FRONTIER</div><h2>{section}</h2><p>This exploration region is planned for a future COSMONIX update. The Solar System is the first mission.</p><button onClick={()=>setSection('Solar system')}>RETURN TO SOLAR SYSTEM ↗</button></div>}
        <footer className="page-footer">COSMONIX · EXPLORE THE UNIVERSE. UNDERSTAND EVERYTHING. <span>SIMULATION IS NOT TO SCALE</span></footer>
      </section>
    </div>
  </main>;
}