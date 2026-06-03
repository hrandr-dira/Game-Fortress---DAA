// ══════════════════════════════════════════════════════
//  FORTRESS ETERNAL v3 — Ultra Hardcore Edition
//  Full Indonesian Localization + All Features
// ══════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════
//  SOUND ENGINE — Web Audio API
// ══════════════════════════════════════════════════════
const SND = (() => {
  let ctx_a = null;
  let bgNodes = {};
  let bgStarted = false;
  let masterGain = null;
  // Throttle: last played time per sound key
  const lastPlayed = {};

  function init() {
    if (ctx_a) return;
    ctx_a = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx_a.createGain();
    masterGain.gain.value = 0.55;
    masterGain.connect(ctx_a.destination);
  }

  function resume() {
    if (ctx_a && ctx_a.state === 'suspended') ctx_a.resume();
  }

  function throttle(key, ms) {
    const now = performance.now();
    if (lastPlayed[key] && now - lastPlayed[key] < ms) return false;
    lastPlayed[key] = now;
    return true;
  }

  // Generic oscillator shot
  function osc(type, freq, freq2, duration, gainPeak, filterFreq, filterQ, detune=0) {
    if (!ctx_a) return;
    const g = ctx_a.createGain();
    const f = ctx_a.createBiquadFilter();
    const o = ctx_a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx_a.currentTime);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, ctx_a.currentTime + duration);
    if (detune) o.detune.value = detune;
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    f.Q.value = filterQ;
    g.gain.setValueAtTime(0.001, ctx_a.currentTime);
    g.gain.linearRampToValueAtTime(gainPeak, ctx_a.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, ctx_a.currentTime + duration);
    o.connect(f); f.connect(g); g.connect(masterGain);
    o.start(); o.stop(ctx_a.currentTime + duration + 0.05);
  }

  // Noise burst
  function noise(duration, gainPeak, filterFreq, filterQ, filterType='bandpass') {
    if (!ctx_a) return;
    const bufSize = ctx_a.sampleRate * duration;
    const buf = ctx_a.createBuffer(1, bufSize, ctx_a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
    const src = ctx_a.createBufferSource();
    src.buffer = buf;
    const f = ctx_a.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = filterFreq;
    f.Q.value = filterQ;
    const g = ctx_a.createGain();
    g.gain.setValueAtTime(gainPeak, ctx_a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx_a.currentTime + duration);
    src.connect(f); f.connect(g); g.connect(masterGain);
    src.start(); src.stop(ctx_a.currentTime + duration + 0.05);
  }

  // TOWER SOUNDS
  const TOWER_SFX = {
    // Panah: quick high-pitched twang
    panah() {
      if (!throttle('panah', 80)) return;
      osc('sawtooth', 900, 400, 0.12, 0.25, 3000, 2);
      noise(0.06, 0.06, 4000, 5);
    },
    // Kanon: deep booming thud
    kanon() {
      if (!throttle('kanon', 200)) return;
      osc('sine', 80, 30, 0.35, 0.7, 500, 1);
      osc('sawtooth', 180, 40, 0.2, 0.4, 900, 2);
      noise(0.18, 0.35, 600, 3, 'lowpass');
    },
    // Api (Fire): crackle-whoosh
    api() {
      if (!throttle('api', 100)) return;
      osc('sawtooth', 220, 80, 0.22, 0.3, 1800, 3);
      noise(0.2, 0.2, 2000, 4, 'bandpass');
    },
    // Es (Ice): cold crystal ping
    es() {
      if (!throttle('es', 90)) return;
      osc('sine', 1400, 800, 0.18, 0.2, 5000, 8);
      osc('triangle', 1800, 600, 0.14, 0.12, 6000, 6, 12);
    },
    // Listrik: electric zap
    listrik() {
      if (!throttle('listrik', 70)) return;
      noise(0.1, 0.4, 3500, 8, 'bandpass');
      osc('sawtooth', 600, 1800, 0.08, 0.25, 8000, 4);
    },
    // Cahaya: laser beam
    cahaya() {
      if (!throttle('cahaya', 85)) return;
      osc('sine', 2200, 1400, 0.14, 0.2, 10000, 2);
      osc('triangle', 3000, 1800, 0.1, 0.12, 12000, 3, -8);
    },
  };

  // MISC SOUNDS
  function playEnemyHit(enemyId) {
    if (!ctx_a) return;
    if (!throttle('hit_'+enemyId, 60)) return;
    if (enemyId === 'goblin')  osc('sine', 350, 180, 0.08, 0.12, 2000, 2);
    else if (enemyId === 'orc') osc('sine', 160, 80,  0.12, 0.2,  800,  2);
    else if (enemyId === 'specter') osc('sine', 600, 900, 0.1, 0.1, 5000, 5);
    else if (enemyId === 'golem') { osc('sine', 90, 40, 0.2, 0.35, 400, 1); noise(0.1, 0.15, 500, 3, 'lowpass'); }
    else if (enemyId === 'dragon') { osc('sawtooth', 100, 60, 0.25, 0.4, 700, 2); noise(0.15, 0.2, 900, 3, 'lowpass'); }
  }

  function playEnemyDeath(enemyId) {
    if (!ctx_a) return;
    if (enemyId === 'goblin')  { osc('square', 400, 100, 0.15, 0.3, 2000, 2); }
    else if (enemyId === 'orc') { osc('sawtooth', 200, 60, 0.22, 0.45, 1000, 2); noise(0.12, 0.2, 800, 3, 'lowpass'); }
    else if (enemyId === 'specter') { osc('sine', 1000, 200, 0.2, 0.25, 4000, 4); }
    else if (enemyId === 'golem') { osc('sine', 70, 25, 0.45, 0.8, 350, 1); noise(0.3, 0.55, 400, 2, 'lowpass'); }
    else if (enemyId === 'dragon') { osc('sawtooth', 120, 30, 0.5, 0.9, 600, 2); noise(0.4, 0.65, 700, 2, 'lowpass'); osc('sine', 80, 20, 0.6, 0.6, 300, 1); }
  }

  function playWaveStart() {
    if (!ctx_a) return;
    [0, 0.08, 0.18, 0.3].forEach((t, i) => {
      const f = [300, 400, 500, 700][i];
      setTimeout(() => osc('sine', f, f * 1.1, 0.4, 0.3, 4000, 2), t * 1000);
    });
  }

  function playWaveEnd() {
    if (!ctx_a) return;
    [700, 600, 900, 1200].forEach((f, i) => {
      setTimeout(() => osc('sine', f, f * 1.05, 0.3, 0.25, 6000, 2), i * 120);
    });
  }

  function playBuild() {
    if (!ctx_a) return;
    osc('sine', 500, 800, 0.2, 0.3, 5000, 3);
    osc('triangle', 700, 1000, 0.15, 0.2, 6000, 4);
  }

  function playUpgrade() {
    if (!ctx_a) return;
    [600, 800, 1100, 1500].forEach((f, i) => setTimeout(() => osc('sine', f, f * 1.08, 0.18, 0.25, 8000, 3), i * 80));
  }

  function playSell() {
    if (!ctx_a) return;
    osc('sine', 800, 400, 0.18, 0.2, 4000, 2);
  }

  function playHpLoss() {
    if (!ctx_a) return;
    osc('sawtooth', 120, 60, 0.4, 0.6, 800, 1);
    noise(0.25, 0.5, 500, 2, 'lowpass');
  }

  function playVictory() {
    if (!ctx_a) return;
    const melody = [523, 659, 784, 1047];
    melody.forEach((f, i) => setTimeout(() => osc('sine', f, f, 0.5, 0.35, 8000, 2), i * 200));
  }

  function playDefeat() {
    if (!ctx_a) return;
    const melody = [400, 350, 280, 220];
    melody.forEach((f, i) => setTimeout(() => osc('sawtooth', f, f * 0.8, 0.4, 0.4, 2000, 2), i * 250));
  }

  // ── BACKGROUND MUSIC (procedural) ──────────────────
  function startBGMusic() {
    if (!ctx_a || bgStarted) return;
    bgStarted = true;

    const bgGain = ctx_a.createGain();
    bgGain.gain.value = 0.08;
    bgGain.connect(ctx_a.destination);

    // Drone — low constant pad
    const droneOsc = ctx_a.createOscillator();
    const droneOsc2 = ctx_a.createOscillator();
    const droneFilter = ctx_a.createBiquadFilter();
    const droneGain = ctx_a.createGain();

    droneOsc.type = 'sawtooth';
    droneOsc.frequency.value = 55;
    droneOsc2.type = 'sawtooth';
    droneOsc2.frequency.value = 55.5; // slight detune for chorus
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 400;
    droneFilter.Q.value = 2;
    droneGain.gain.value = 0.45;

    droneOsc.connect(droneFilter);
    droneOsc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bgGain);
    droneOsc.start();
    droneOsc2.start();
    bgNodes.droneOsc = droneOsc;

    // Pulse rhythm — dark heartbeat
    let pulseOn = false;
    const pulseInterval = setInterval(() => {
      if (!ctx_a || !bgStarted) { clearInterval(pulseInterval); return; }
      const pg = ctx_a.createGain();
      const po = ctx_a.createOscillator();
      po.type = 'sine';
      po.frequency.value = 60;
      pg.gain.setValueAtTime(0.5, ctx_a.currentTime);
      pg.gain.exponentialRampToValueAtTime(0.001, ctx_a.currentTime + 0.18);
      po.connect(pg); pg.connect(bgGain);
      po.start(); po.stop(ctx_a.currentTime + 0.2);
    }, 500);
    bgNodes.pulseInterval = pulseInterval;

    // Melodic arpeggio — eerie high notes
    const arpeggioNotes = [220, 261.6, 293.7, 329.6, 261.6, 220, 196, 220];
    let arpIdx = 0;
    const arpInterval = setInterval(() => {
      if (!ctx_a || !bgStarted) { clearInterval(arpInterval); return; }
      const ag = ctx_a.createGain();
      const ao = ctx_a.createOscillator();
      const af = ctx_a.createBiquadFilter();
      ao.type = 'triangle';
      ao.frequency.value = arpeggioNotes[arpIdx % arpeggioNotes.length];
      af.type = 'bandpass';
      af.frequency.value = 2000;
      af.Q.value = 3;
      ag.gain.setValueAtTime(0.18, ctx_a.currentTime);
      ag.gain.exponentialRampToValueAtTime(0.001, ctx_a.currentTime + 0.35);
      ao.connect(af); af.connect(ag); ag.connect(bgGain);
      ao.start(); ao.stop(ctx_a.currentTime + 0.4);
      arpIdx++;
    }, 380);
    bgNodes.arpInterval = arpInterval;

    // Atmospheric sweep — slow filter sweep on drone
    let sweepDir = 1, sweepVal = 300;
    const sweepInterval = setInterval(() => {
      if (!ctx_a || !bgStarted) { clearInterval(sweepInterval); return; }
      sweepVal += sweepDir * 18;
      if (sweepVal > 900 || sweepVal < 200) sweepDir *= -1;
      droneFilter.frequency.setTargetAtTime(sweepVal, ctx_a.currentTime, 0.5);
    }, 80);
    bgNodes.sweepInterval = sweepInterval;
  }

  function stopBGMusic() {
    bgStarted = false;
    if (bgNodes.droneOsc) { try { bgNodes.droneOsc.stop(); } catch(e){} }
    clearInterval(bgNodes.pulseInterval);
    clearInterval(bgNodes.arpInterval);
    clearInterval(bgNodes.sweepInterval);
    bgNodes = {};
  }

  return {
    init, resume, startBGMusic, stopBGMusic,
    tower: TOWER_SFX,
    enemyHit: playEnemyHit,
    enemyDeath: playEnemyDeath,
    waveStart: playWaveStart,
    waveEnd: playWaveEnd,
    build: playBuild,
    upgrade: playUpgrade,
    sell: playSell,
    hpLoss: playHpLoss,
    victory: playVictory,
    defeat: playDefeat,
  };
})();
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

// ── PATH DEFINITION ──────────────────────────────────
// ── MULTI-PATH DEFINITIONS ────────────────────────────
// 4 jalur berbeda, tiap jalur punya karakter unik
const ALL_PATHS = [
  // PATH 0 — "Zig-Zag Klasik" (Babak 1-3)
  {
    name: 'Zig-Zag Klasik',
    color: '#44ff88',
    waypoints: [
      {x:0,y:260},{x:110,y:260},{x:110,y:110},{x:270,y:110},
      {x:270,y:390},{x:430,y:390},{x:430,y:170},{x:590,y:170},
      {x:590,y:350},{x:700,y:350}
    ]
  },
  // PATH 1 — "Spiral Dalam" (Babak 4-6): melingkar ke tengah
  {
    name: 'Spiral Dalam',
    color: '#ff9900',
    waypoints: [
      {x:0,y:130},{x:200,y:130},{x:200,y:60},{x:560,y:60},
      {x:560,y:420},{x:140,y:420},{x:140,y:240},{x:380,y:240},
      {x:380,y:310},{x:700,y:310}
    ]
  },
  // PATH 2 — "Lintas Diagonal" (Babak 7-9): jalur diagonal berani
  {
    name: 'Lintas Diagonal',
    color: '#ff44cc',
    waypoints: [
      {x:0,y:80},{x:160,y:80},{x:540,y:440},{x:700,y:440},
      {x:700,y:280},{x:500,y:280},{x:220,y:200},{x:100,y:340},
      {x:350,y:340},{x:700,y:180}
    ]
  },
  // PATH 3 — "Serang Balik" (Babak 10-12): jalur U menusuk
  {
    name: 'Serang Balik',
    color: '#ff2222',
    waypoints: [
      {x:0,y:460},{x:340,y:460},{x:340,y:340},{x:100,y:340},
      {x:100,y:200},{x:440,y:200},{x:440,y:80},{x:620,y:80},
      {x:620,y:390},{x:700,y:390}
    ]
  },
];

// Peta babak → path index
const WAVE_PATH_INDEX = [0,0,0, 1,1,1, 2,2,2, 3];
// (index 0 = babak 1, dst.)

const PATH_W = 38;

// ── ACTIVE PATH STATE (mutable) ──────────────────────
let currentPathIndex = -1;
let PATH_WAYPOINTS = ALL_PATHS[0].waypoints;
let pathSegments = [];
let TOTAL_PATH = 0;
let forbidden = new Set();
let pathTransition = {active:false, progress:0, oldWaypoints:[], newWaypoints:[], newPathIdx:0};

// ── TOWER DEFINITIONS (INDONESIAN) ───────────────────
const TOWER_DEFS = [
  {
    id:'panah', name:'Panah', icon:'🏹', cost:55, dmg:20, range:115, rate:0.90,
    color:'#e8a040', splash:0, slow:0, chain:0,
    desc:'Serangan cepat, prioritas target tercepat. Level 3: racun DoT.',
    targeting:'fastest'
  },
  {
    id:'kanon', name:'Kanon', icon:'💣', cost:170, dmg:90, range:82, rate:0.22,
    color:'#aa8866', splash:72, slow:0, chain:0,
    desc:'Artileri berat, prioritas target berperisai/golem. Splash dahsyat.',
    targeting:'highest_armor'
  },
  {
    id:'api', name:'Penyihir Api', icon:'🔥', cost:105, dmg:38, range:88, rate:0.42,
    color:'#ff5500', splash:52, slow:0, chain:0,
    desc:'Ledakan area. Level 3: meninggalkan kolam api 2 detik.',
    targeting:'first'
  },
  {
    id:'es', name:'Penyihir Es', icon:'❄️', cost:95, dmg:14, range:102, rate:0.48,
    color:'#00ccff', splash:32, slow:0.50, chain:0,
    desc:'Perlambat musuh 50%. Combo dengan Api = Pelelehan ×2!',
    targeting:'first'
  },
  {
    id:'listrik', name:'Listrik', icon:'⚡', cost:140, dmg:48, range:97, rate:0.32,
    color:'#ccff00', splash:0, slow:0, chain:3,
    desc:'Petir berantai. Level 3: rantai hingga 5 target.',
    targeting:'first'
  },
  {
    id:'cahaya', name:'Cahaya', icon:'✨', cost:210, dmg:25, range:135, rate:0.58,
    color:'#ffff88', splash:0, slow:0, chain:0,
    desc:'Tembus perisai & armor. Level 3: berkas laser berkelanjutan.',
    targeting:'first'
  },
];

// ── ENEMY TYPE DEFINITIONS ────────────────────────────
const ENEMY_TYPES = [
  {id:'goblin',  name:'Goblin',  hp:160,   spd:1.35, reward:12, color:'#44ee44', size:8,  armor:0},
  {id:'orc',     name:'Orc',     hp:450,   spd:0.78, reward:22, color:'#dd8800', size:12, armor:0.15},
  {id:'specter', name:'Hantu',   hp:300,   spd:2.20, reward:28, color:'#aa44ff', size:9,  armor:0},
  {id:'golem',   name:'Golem',   hp:2800,  spd:0.35, reward:90, color:'#6688aa', size:21, armor:0.5},
  {id:'dragon',  name:'Naga',    hp:5000,  spd:0.65, reward:120,color:'#ff2200', size:30, armor:0.2},
];

// ── WAVE DEFINITIONS (10 WAVES) ───────────────────────
const WAVES = [
  [{type:'goblin',  count:8,  delay:100}],
  [{type:'goblin',  count:12, delay:88}, {type:'orc',count:2,delay:190}],
  [{type:'orc',     count:6,  delay:120},{type:'goblin',count:12,delay:75}],
  [{type:'specter', count:7,  delay:85}, {type:'orc',count:5,delay:130}],
  [{type:'orc',     count:9,  delay:105},{type:'specter',count:9,delay:78}],
  [{type:'golem',   count:1,  delay:380},{type:'orc',count:10,delay:110},{type:'goblin',count:15,delay:68}],
  [{type:'specter', count:14, delay:70}, {type:'orc',count:8,delay:115},{type:'goblin',count:14,delay:65}],
  [{type:'dragon',  count:1,  delay:280},{type:'golem',count:2,delay:340},{type:'goblin',count:18,delay:60}],
  [{type:'dragon',  count:2,  delay:220},{type:'golem',count:2,delay:360},{type:'specter',count:18,delay:60}],
  [{type:'golem',   count:3,  delay:300},{type:'dragon',count:2,delay:200},{type:'orc',count:15,delay:80}],
];

// ── GAME STATE ─────────────────────────────────────────
let gold=200, hp=20, wave=0, kills=0;
let selectedTowerType=null, selectedTowerObj=null;
let towers=[], enemies=[], bullets=[], particles=[], fireTrails=[], burnPools=[];
let waveActive=false, spawnQueue=[], spawnTimer=0;
let gameOver=false, animId=null, tick=0;
let countdownSecs=15, countdownFrames=0, betweenWaves=false;
let screenShake={x:0,y:0,dur:0,mag:0};
let lightnings=[];
let buildGrid={};
let hoverCell=null;

// Gaji per babak — hanya cair setelah gelombang bersih
const WAVE_SALARY = [0, 60, 80, 100, 130, 160, 200, 250, 310, 380, 460, 550, 650];

// ptOnPath uses active pathSegments (rebuilt by rebuildPath)
function ptOnPath(dist){
  let r=dist;
  for(const s of pathSegments){
    const dx=s.to.x-s.from.x,dy=s.to.y-s.from.y,len=Math.hypot(dx,dy);
    if(r<=len)return{x:s.from.x+dx/len*r,y:s.from.y+dy/len*r};
    r-=len;
  }
  return{...PATH_WAYPOINTS[PATH_WAYPOINTS.length-1]};
}

// ── GRID / FORBIDDEN ──────────────────────────────────
const CELL=40;
function isOnPath(cx,cy,segs){
  const s2 = segs||pathSegments;
  const px=cx*CELL+CELL/2,py=cy*CELL+CELL/2;
  for(const s of s2){
    const dx=s.to.x-s.from.x,dy=s.to.y-s.from.y,len=Math.hypot(dx,dy);
    const t=Math.max(0,Math.min(1,((px-s.from.x)*dx+(py-s.from.y)*dy)/(len*len)));
    const nx=s.from.x+t*dx,ny=s.from.y+t*dy;
    if(Math.hypot(px-nx,py-ny)<PATH_W+15)return true;
  }
  return false;
}
function rebuildPath(pathIdx){
  currentPathIndex = pathIdx;
  PATH_WAYPOINTS = ALL_PATHS[pathIdx].waypoints;
  pathSegments = [];
  for(let i=0;i<PATH_WAYPOINTS.length-1;i++)
    pathSegments.push({from:PATH_WAYPOINTS[i],to:PATH_WAYPOINTS[i+1]});
  TOTAL_PATH = pathSegments.reduce((s,seg)=>s+Math.hypot(seg.to.x-seg.from.x,seg.to.y-seg.from.y),0);
  forbidden = new Set();
  for(let cy=0;cy<H/CELL;cy++)
    for(let cx=0;cx<W/CELL;cx++)
      if(isOnPath(cx,cy,pathSegments)) forbidden.add(`${cx},${cy}`);
}

// ── COLOR HELPERS ─────────────────────────────────────
function lighten(hex,amt){
  const n=parseInt(hex.replace('#',''),16);
  return`rgb(${Math.min(255,(n>>16)+amt)},${Math.min(255,((n>>8)&0xff)+amt)},${Math.min(255,(n&0xff)+amt)})`;
}
function darken(hex,amt){return lighten(hex,-amt);}

// ── SCREEN SHAKE ──────────────────────────────────────
function triggerShake(mag=8,dur=12){
  screenShake.mag=Math.max(screenShake.mag,mag);
  screenShake.dur=Math.max(screenShake.dur,dur);
}

// ── PARTICLES ─────────────────────────────────────────
function spawnParticles(x,y,color,count=8,spread=40,life=40,shape='circle'){
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2,spd=1+Math.random()*3.5;
    particles.push({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd-1,life,maxLife:life,color,size:2+Math.random()*3,shape:shape||'circle'});
  }
}
function spawnDeathBurst(e){
  const c=e.color||'#fff';
  if(e.id==='goblin'){for(let i=0;i<22;i++){const a=Math.random()*Math.PI*2,s=2+Math.random()*5;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2.5,life:38,maxLife:38,color:c,size:3+Math.random()*3,shape:'triangle'});}}
  else if(e.id==='orc'){for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,s=1.5+Math.random()*4.5;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1.5,life:50,maxLife:50,color:c,size:4+Math.random()*5,shape:'diamond'});}}
  else if(e.id==='specter'){for(let i=0;i<25;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*4;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s*0.5,vy:Math.sin(a)*s*0.5-1,life:55,maxLife:55,color:c,size:2+Math.random()*4,shape:'circle'});}}
  else if(e.id==='golem'){
    for(let i=0;i<28;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*3.5;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,life:60,maxLife:60,color:c,size:5+Math.random()*8,shape:'rect'});}
    for(let i=0;i<16;i++){const a=Math.random()*Math.PI*2,s=2+Math.random()*5;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2,life:40,maxLife:40,color:'#00ddff',size:3+Math.random()*5,shape:'diamond'});}
  }
  else if(e.id==='dragon'){
    for(let i=0;i<40;i++){const a=Math.random()*Math.PI*2,s=2+Math.random()*7;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2.5,life:65,maxLife:65,color:i%2===0?'#ff4400':'#ffaa00',size:4+Math.random()*9,shape:'circle'});}
  }
  spawnParticles(e.x,e.y,'#ffffff',12,35,28);
}

// ── LIGHTNING ─────────────────────────────────────────
function spawnLightning(x1,y1,x2,y2,intense=false){
  const pts=[{x:x1,y:y1}];
  const segs=intense?14:9;
  for(let i=1;i<segs;i++){
    const t=i/segs,jitter=intense?45:25;
    pts.push({x:x1+(x2-x1)*t+(Math.random()-0.5)*jitter,y:y1+(y2-y1)*t+(Math.random()-0.5)*jitter});
  }
  pts.push({x:x2,y:y2});
  lightnings.push({pts,life:intense?18:11,intense});
}

// ── SYNERGY FLASH ─────────────────────────────────────
function showSynergyBadge(){
  // notifikasi dinonaktifkan
}

// ── ENEMY CLASS ───────────────────────────────────────
class Enemy {
  constructor(type,scaleMult=1){
    const def=ENEMY_TYPES.find(e=>e.id===type)||ENEMY_TYPES[0];
    Object.assign(this,def);
    // Babak 1-5 normal (naik 28%), babak 6+ NERF: hanya +0% per babak (tidak naik lagi)
    const waveScale = wave<=5
      ? Math.pow(1.28, wave)
      : Math.pow(1.28, 5) * Math.pow(1.00, wave-5);
    this.hp=def.hp*waveScale*scaleMult;
    this.maxHp=this.hp;
    this.baseSpd=def.spd*(1+wave*0.05);
    this.spd=this.baseSpd;
    this.reward=Math.round(def.reward*(1+wave*0.15));
    this.dist=0;this.dead=false;this.reached=false;
    this.x=PATH_WAYPOINTS[0].x;this.y=PATH_WAYPOINTS[0].y;
    this.glowPhase=Math.random()*Math.PI*2;
    this.bobPhase=Math.random()*Math.PI*2;
    this.wobblePhase=Math.random()*Math.PI*2;
    this.slowTimer=0;this.frenzy=false;this.regenAcc=0;
    this.shieldBroken=false;this.shieldFx=0;
    this.squash=1;this.squashV=1;this.hitFlash=0;
    this.poisonTimer=0;this.poisonAcc=0;
    this.isMelted=false;
    // Dragon
    this.wingPhase=0;this.rage=false;
    this.minionsSpitCooldown=240+Math.random()*120;
    this.spitCharging=0;this.fireTrailTimer=0;
    // Tower slow aura (Golem)
    this.towerSlowPulse=0;
  }

  update(){
    if(this.dead||this.reached)return;

    // Poison DoT
    if(this.poisonTimer>0){
      this.poisonTimer--;
      this.poisonAcc+=(6/60);
      if(this.poisonAcc>=1){this.hp=Math.max(0,this.hp-1);this.poisonAcc-=1;}
      if(this.hp<=0){this._die();return;}
    }

    // Specter immune to slow
    let curSpd=this.baseSpd;
    if(this.id==='specter'){/* immune */}
    else if(this.slowTimer>0){curSpd*=0.5;this.slowTimer--;}

    // Goblin frenzy: +75% at <50% HP
    if(this.id==='goblin'&&this.hp/this.maxHp<0.5&&!this.frenzy){this.frenzy=true;}
    if(this.frenzy)curSpd*=1.75;

    // Orc regen +8 HP/s
    if(this.id==='orc'){
      this.regenAcc+=(8/60);
      if(this.regenAcc>=1){this.hp=Math.min(this.maxHp,this.hp+1);this.regenAcc-=1;}
    }

    // Dragon rage + fire trail
    if(this.id==='dragon'){
      if(this.hp/this.maxHp<0.6&&!this.rage){this.rage=true;}
      if(this.rage)curSpd*=1.40;
      this.wingPhase+=0.09;
      this.fireTrailTimer++;
      if(this.rage&&this.fireTrailTimer%3===0){
        fireTrails.push({x:this.x,y:this.y,life:180,maxLife:180});
      }
      this.minionsSpitCooldown--;
      if(this.minionsSpitCooldown<=0){
        this.spitCharging=72;
        this.minionsSpitCooldown=280+Math.random()*160;
      }
      if(this.spitCharging>0){
        this.spitCharging--;
        if(this.spitCharging===0)this._spitMinions();
      }
    }

    // Golem tower slow aura
    if(this.id==='golem'&&this.towerSlowPulse>0)this.towerSlowPulse--;

    this.squash+=(1-this.squash)*0.22;
    this.squashV+=(1-this.squashV)*0.22;
    this.wobblePhase+=0.22;this.bobPhase+=0.04;this.glowPhase+=0.07;
    this.hitFlash=Math.max(0,this.hitFlash-1);

    this.spd=curSpd;
    this.dist+=curSpd;
    const p=ptOnPath(this.dist);
    this.x=p.x;this.y=p.y;

    if(this.dist>=TOTAL_PATH){
      this.reached=true;
      hp-=(this.id==='golem'||this.id==='dragon')?3:1;
      SND.hpLoss();
      updateUI();
      spawnParticles(this.x,this.y,'#ff4444',16,32,55);
      triggerShake(12,22);
      if(hp<=0)endGame(false);
    }

    // Fire trail speed boost
    fireTrails.forEach(ft=>{
      if(this.id!=='dragon'&&Math.hypot(this.x-ft.x,this.y-ft.y)<50){
        this.dist+=0.35;// speed boost on fire trail
      }
    });
  }

  _die(){
    if(this.dead)return;
    this.dead=true;
    SND.enemyDeath(this.id);
    // Gold tidak langsung cair — lihat sistem Gaji per Babak
    kills++;
    updateUI();
    spawnDeathBurst(this);
  }

  _spitMinions(){
    for(let i=0;i<3;i++){
      const e=new Enemy('goblin',0.55);
      e.dist=Math.max(0,this.dist-25-i*18);
      const p=ptOnPath(e.dist);
      e.x=p.x;e.y=p.y;
      e.frenzy=true;
      enemies.push(e);
    }
    spawnParticles(this.x,this.y,'#ff4400',22,55,45);
    triggerShake(5,8);
  }

  takeDmg(dmg,towerId=''){
    if(this.dead)return;

    // Specter 25% dodge from panah
    if(this.id==='specter'&&towerId==='panah'&&Math.random()<0.25){
      spawnParticles(this.x,this.y,'rgba(180,100,255,0.6)',4,15,20);
      return;
    }

    // Golem shield: 50% reduction until broken
    if(this.id==='golem'&&!this.shieldBroken){
      const shieldHp=this.maxHp*0.38;
      if(this.hp>this.maxHp-shieldHp){
        dmg*=0.5;
      } else {
        this.shieldBroken=true;this.shieldFx=25;
        spawnParticles(this.x,this.y,'#00ddff',18,35,35);
        triggerShake(7,12);
        // Slow nearby towers
        this.towerSlowPulse=120;
        towers.forEach(t=>{if(Math.hypot(t.x-this.x,t.y-this.y)<100)t.slowAura=90;});
      }
    }

    // Cahaya ignores armor
    if(towerId!=='cahaya'&&this.armor>0&&!this.shieldBroken){
      dmg*=(1-this.armor*0.5);
    }

    // Melt synergy: slowed by es + hit by api = 2x damage
    if((towerId==='api'||towerId==='kanon')&&this.slowTimer>0){
      dmg*=2;
      showSynergyBadge();
      spawnParticles(this.x,this.y,'#ff6600',10,25,25);
    }

    this.hp-=dmg;
    this.squash=0.55;this.squashV=1.45;
    this.hitFlash=5;
    spawnParticles(this.x,this.y,this.color,3,14,18);

    if(this.hp<=0)this._die();
  }

  draw(){
    if(this.dead||this.reached)return;
    const glow=0.5+0.5*Math.sin(this.glowPhase);
    ctx.save();
    ctx.translate(this.x,this.y+(this.id==='specter'?Math.sin(this.bobPhase)*6:0));
    ctx.scale(this.squash,this.squashV);

    if(this.id==='goblin')this._drawGoblin(glow);
    else if(this.id==='orc')this._drawOrc(glow);
    else if(this.id==='specter')this._drawSpecter(glow);
    else if(this.id==='golem')this._drawGolem(glow);
    else if(this.id==='dragon')this._drawDragon(glow);

    ctx.restore();

    // Slow ring
    if(this.slowTimer>0&&this.id!=='specter'){
      ctx.save();ctx.strokeStyle='#00ccff';ctx.lineWidth=2;ctx.globalAlpha=0.5;
      ctx.beginPath();ctx.arc(this.x,this.y,this.size+7,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    // Poison ring
    if(this.poisonTimer>0){
      ctx.save();ctx.strokeStyle='#44ff44';ctx.lineWidth=2;ctx.globalAlpha=0.6;ctx.setLineDash([3,4]);
      ctx.beginPath();ctx.arc(this.x,this.y,this.size+9,0,Math.PI*2);ctx.stroke();
      ctx.setLineDash([]);ctx.restore();
    }
    // Frenzy indicator
    if(this.frenzy&&this.id==='goblin'){
      ctx.save();ctx.shadowColor='#ffff00';ctx.shadowBlur=12;ctx.strokeStyle='#ffff00';ctx.lineWidth=1.5;ctx.globalAlpha=0.7;
      ctx.beginPath();ctx.arc(this.x,this.y,this.size+11,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    this._drawHpBar();
  }

  _drawHpBar(){
    const bw=Math.max(this.size*2.8,38),bh=4;
    const bx=this.x-bw/2,by=this.y-this.size-16;
    ctx.fillStyle='rgba(0,0,0,0.75)';ctx.fillRect(bx-1,by-1,bw+2,bh+2);
    ctx.fillStyle='#220000';ctx.fillRect(bx,by,bw,bh);
    const pct=Math.max(0,this.hp/this.maxHp);
    ctx.fillStyle=pct>0.6?'#44ff44':pct>0.3?'#ffcc00':'#ff3333';
    ctx.fillRect(bx,by,bw*pct,bh);
  }

  _drawGoblin(glow){
    const s=this.size;
    const ws=1+0.18*Math.sin(this.wobblePhase);
    ctx.save();ctx.scale(ws,1/ws);
    // Neon green shadow trail
    const shadowCols=['rgba(57,255,20,0.10)','rgba(57,255,20,0.06)','rgba(57,255,20,0.03)'];
    for(let i=0;i<3;i++){
      ctx.save();ctx.translate(-(8+i*5),0);
      ctx.beginPath();this._goblinPath(s);ctx.fillStyle=shadowCols[i];ctx.fill();ctx.restore();
    }
    ctx.shadowColor='#39ff14';ctx.shadowBlur=10+glow*14;
    ctx.beginPath();this._goblinPath(s);
    const g=ctx.createLinearGradient(0,-s*1.2,0,s*0.9);
    g.addColorStop(0,'#aaffaa');g.addColorStop(0.4,this.color);g.addColorStop(1,'#1a6620');
    ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle=this.frenzy?'#ffff00':'#55ff55';ctx.lineWidth=1.5;ctx.stroke();
    // Jagged teeth spikes at top
    ctx.fillStyle='#88ff88';
    for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*s*0.4,-s*1.05);ctx.lineTo(i*s*0.4+s*0.2,-s*0.7);ctx.lineTo(i*s*0.4-s*0.2,-s*0.7);ctx.closePath();ctx.fill();}
    // Eyes
    ctx.globalAlpha=1;
    ctx.fillStyle=this.frenzy?'#ff0':'#ddffdd';ctx.shadowColor=this.frenzy?'#ff0':'#39ff14';ctx.shadowBlur=7;
    ctx.beginPath();ctx.ellipse(-s*0.3,-s*0.3,s*0.22,s*0.17,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(s*0.3,-s*0.3,s*0.22,s*0.17,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#000';ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(-s*0.3,-s*0.3,s*0.1,s*0.12,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(s*0.3,-s*0.3,s*0.1,s*0.12,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  _goblinPath(s){
    ctx.moveTo(0,-s*1.2);ctx.lineTo(s*0.65,-s*0.15);ctx.lineTo(s*0.5,s*0.85);
    ctx.lineTo(0,s*0.45);ctx.lineTo(-s*0.5,s*0.85);ctx.lineTo(-s*0.65,-s*0.15);ctx.closePath();
  }

  _drawOrc(glow){
    const s=this.size;
    const shrug=Math.sin(this.wobblePhase*0.35)*3;
    ctx.save();ctx.translate(0,shrug);
    ctx.shadowColor='#cc6600';ctx.shadowBlur=12+glow*10;
    // Heavy diamond/shield body
    ctx.beginPath();
    ctx.moveTo(0,-s*1.15);ctx.lineTo(s*1.05,-s*0.05);ctx.lineTo(0,s*1.15);ctx.lineTo(-s*1.05,-s*0.05);ctx.closePath();
    const g=ctx.createRadialGradient(0,-s*0.2,0,0,0,s*1.2);
    g.addColorStop(0,'#ffcc55');g.addColorStop(0.45,this.color);g.addColorStop(1,'#331100');
    ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle='#ff9900';ctx.lineWidth=2.5;ctx.stroke();
    // Inner armor plate
    ctx.beginPath();
    ctx.moveTo(0,-s*0.7);ctx.lineTo(s*0.6,s*0.1);ctx.lineTo(0,s*0.7);ctx.lineTo(-s*0.6,s*0.1);ctx.closePath();
    ctx.strokeStyle='rgba(255,180,80,0.35)';ctx.lineWidth=1.5;ctx.stroke();
    // Glowing red eyes
    ctx.fillStyle='#ff1111';ctx.shadowColor='#ff0000';ctx.shadowBlur=14;
    ctx.beginPath();ctx.ellipse(-s*0.32,-s*0.08,s*0.22,s*0.16,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(s*0.32,-s*0.08,s*0.22,s*0.16,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#440000';ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(-s*0.32,-s*0.08,s*0.09,s*0.1,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(s*0.32,-s*0.08,s*0.09,s*0.1,0,0,Math.PI*2);ctx.fill();
    // Regen glow
    if(this.regenAcc>0.3){
      ctx.strokeStyle=`rgba(80,255,80,${this.regenAcc*0.5})`;ctx.lineWidth=2;ctx.shadowColor='#44ff44';ctx.shadowBlur=8;
      ctx.beginPath();ctx.arc(0,0,s*1.3,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }

  _drawSpecter(glow){
    const s=this.size;
    ctx.save();
    ctx.globalAlpha=0.72+0.18*Math.sin(this.glowPhase);
    // Ghostly teardrop with mist
    ctx.beginPath();
    ctx.moveTo(0,-s*1.35);
    ctx.bezierCurveTo(s*0.95,-s*0.8,s*1.15,s*0.3,s*0.6,s*0.95);
    ctx.bezierCurveTo(s*0.2,s*1.45,-s*0.2,s*1.45,-s*0.6,s*0.95);
    ctx.bezierCurveTo(-s*1.15,s*0.3,-s*0.95,-s*0.8,0,-s*1.35);
    const g=ctx.createRadialGradient(0,-s*0.2,0,0,0,s*1.3);
    g.addColorStop(0,'rgba(230,190,255,0.97)');
    g.addColorStop(0.45,'rgba(170,80,255,0.75)');
    g.addColorStop(1,'rgba(80,0,200,0)');
    ctx.fillStyle=g;ctx.shadowColor='#cc66ff';ctx.shadowBlur=18+glow*14;ctx.fill();
    // Wispy bottom
    ctx.globalAlpha=0.45+0.2*Math.sin(this.bobPhase*2);
    for(let i=-1;i<=1;i++){
      ctx.beginPath();ctx.moveTo(i*s*0.4,s*0.8);ctx.quadraticCurveTo(i*s*0.5+s*0.1,s*1.4,i*s*0.3,s*1.7);
      ctx.strokeStyle='rgba(180,100,255,0.5)';ctx.lineWidth=2;ctx.stroke();
    }
    // Glowing cyan eyes
    ctx.globalAlpha=1;ctx.fillStyle='#00ffff';ctx.shadowColor='#00ffff';ctx.shadowBlur=10;
    ctx.beginPath();ctx.ellipse(-s*0.32,-s*0.22,s*0.24,s*0.2,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(s*0.32,-s*0.22,s*0.24,s*0.2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#002233';ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(-s*0.32,-s*0.22,s*0.11,s*0.14,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(s*0.32,-s*0.22,s*0.11,s*0.14,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  _drawGolem(glow){
    const s=this.size;
    ctx.save();
    ctx.shadowColor='#4488cc';ctx.shadowBlur=14+glow*9;
    // Dual-layered octagon
    for(let layer=0;layer<2;layer++){
      const r=layer===0?s:s*0.62;
      ctx.beginPath();
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2-Math.PI/8;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
      ctx.closePath();
      const g=ctx.createRadialGradient(0,0,0,0,0,r);
      if(layer===0){g.addColorStop(0,'#aabbcc');g.addColorStop(0.5,this.color);g.addColorStop(1,'#1a2a3a');}
      else{g.addColorStop(0,'rgba(80,130,180,0.6)');g.addColorStop(1,'rgba(20,50,90,0.3)');}
      ctx.fillStyle=g;ctx.fill();
      ctx.strokeStyle=layer===0?'#556677':'rgba(100,160,220,0.4)';ctx.lineWidth=layer===0?2:1;ctx.stroke();
    }
    // Crystalline cracks (texture lines)
    ctx.strokeStyle='rgba(180,220,255,0.2)';ctx.lineWidth=1;
    for(let i=0;i<4;i++){
      const a1=Math.random()*Math.PI*2,a2=a1+0.8+Math.random()*0.8;
      ctx.beginPath();ctx.moveTo(Math.cos(a1)*s*0.2,Math.sin(a1)*s*0.2);
      ctx.lineTo(Math.cos(a2)*s*0.7,Math.sin(a2)*s*0.7);ctx.stroke();
    }
    // Shield layer
    if(!this.shieldBroken){
      ctx.strokeStyle=`rgba(80,200,255,${0.55+0.4*glow})`;ctx.lineWidth=3.5;
      ctx.shadowColor='#00ddff';ctx.shadowBlur=22+glow*18;
      ctx.beginPath();
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2-Math.PI/8;ctx.lineTo(Math.cos(a)*(s+8),Math.sin(a)*(s+8));}
      ctx.closePath();ctx.stroke();
    } else if(this.shieldFx>0){
      this.shieldFx--;
      for(let i=0;i<8;i++){
        const a=i/8*Math.PI*2+tick*0.15,r=s+9+this.shieldFx*0.8;
        ctx.save();ctx.globalAlpha=this.shieldFx/25;ctx.strokeStyle='#00ddff';ctx.lineWidth=2;ctx.shadowColor='#00ddff';ctx.shadowBlur=10;
        ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
        ctx.lineTo(Math.cos(a+0.4)*(r+14),Math.sin(a+0.4)*(r+14));ctx.stroke();ctx.restore();
      }
    }
    // Tower slow aura pulse
    if(this.towerSlowPulse>0){
      const pa=this.towerSlowPulse/120;
      ctx.strokeStyle=`rgba(255,150,0,${pa*0.6})`;ctx.lineWidth=3;ctx.shadowColor='#ff9900';ctx.shadowBlur=15*pa;
      ctx.beginPath();ctx.arc(0,0,s*1.8+pa*20,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }

  _drawDragon(glow){
    const s=this.size;
    ctx.save();
    // Animated wings using sine
    const wf=Math.sin(this.wingPhase)*0.75;
    ctx.globalAlpha=0.58;
    const wingColor=this.rage?'rgba(255,120,0,0.55)':'rgba(160,0,0,0.52)';
    ctx.fillStyle=wingColor;
    // Left wing
    ctx.beginPath();ctx.moveTo(-s*0.35,0);
    ctx.bezierCurveTo(-s*2.6,-s*1.6+wf*s,-s*3.0,s*0.5+wf*s*0.5,-s*0.5,s*0.4);ctx.closePath();ctx.fill();
    // Right wing
    ctx.beginPath();ctx.moveTo(s*0.35,0);
    ctx.bezierCurveTo(s*2.6,-s*1.6+wf*s,s*3.0,s*0.5+wf*s*0.5,s*0.5,s*0.4);ctx.closePath();ctx.fill();
    ctx.globalAlpha=1;

    // Body
    ctx.shadowColor=this.rage?'#ffffff':'#ff4400';ctx.shadowBlur=22+glow*22;
    ctx.beginPath();ctx.ellipse(0,0,s*0.9,s*0.68,0,0,Math.PI*2);
    const bg=ctx.createRadialGradient(0,-s*0.25,0,0,0,s);
    if(this.rage){bg.addColorStop(0,'#ffffff');bg.addColorStop(0.25,'#ffdd00');bg.addColorStop(0.6,'#ff4400');bg.addColorStop(1,'#880000');}
    else{bg.addColorStop(0,'#ff9944');bg.addColorStop(0.4,'#dd2200');bg.addColorStop(1,'#440000');}
    ctx.fillStyle=bg;ctx.fill();
    ctx.strokeStyle=this.rage?'#ffee00':'#ff6600';ctx.lineWidth=2.5;ctx.stroke();
    // Spine spikes
    ctx.fillStyle=this.rage?'#ffcc00':'#ff6600';ctx.shadowColor=this.rage?'#ffcc00':'#ff6600';ctx.shadowBlur=8;
    for(let i=0;i<5;i++){
      const ax=(i/4-0.5)*s*1.5,ay=-s*0.55-Math.abs(Math.sin(i*0.7+this.wingPhase))*s*0.3;
      ctx.beginPath();ctx.moveTo(ax,0);ctx.lineTo(ax+s*0.12,ay);ctx.lineTo(ax-s*0.12,ay);ctx.closePath();ctx.fill();
    }
    // Head
    ctx.shadowColor=this.rage?'#ff8800':'#cc3300';ctx.shadowBlur=16;
    ctx.beginPath();ctx.ellipse(s*0.75,-s*0.32,s*0.58,s*0.42,0.5,0,Math.PI*2);
    ctx.fillStyle=this.rage?'#ff9900':'#cc3300';ctx.fill();ctx.strokeStyle='#ff6600';ctx.lineWidth=2;ctx.stroke();
    // Horns
    ctx.strokeStyle='#ffaa44';ctx.lineWidth=3.5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(s*0.92,-s*0.58);ctx.lineTo(s*1.28,-s*0.98);ctx.stroke();
    ctx.beginPath();ctx.moveTo(s*1.05,-s*0.42);ctx.lineTo(s*1.45,-s*0.78);ctx.stroke();
    // Jagged teeth
    ctx.fillStyle='#ffeeaa';ctx.shadowBlur=5;
    for(let i=0;i<4;i++){
      const tx=s*0.55+i*s*0.15,ty=-s*0.12;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx+s*0.07,ty+s*0.2);ctx.lineTo(tx-s*0.07,ty+s*0.2);ctx.closePath();ctx.fill();
    }
    // Eye
    ctx.fillStyle='#ffff00';ctx.shadowColor='#ffff00';ctx.shadowBlur=14;
    ctx.beginPath();ctx.ellipse(s*0.88,-s*0.3,s*0.19,s*0.15,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#000';ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(s*0.91,-s*0.3,s*0.08,s*0.11,0,0,Math.PI*2);ctx.fill();
    // Spit charge aura
    if(this.spitCharging>48){
      const pha=(72-this.spitCharging)/24;
      ctx.strokeStyle=`rgba(255,0,0,${pha*0.85})`;ctx.lineWidth=5;ctx.shadowColor='#ff0000';ctx.shadowBlur=28;
      ctx.beginPath();ctx.arc(s*0.75,-s*0.32,s*0.65+pha*12,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
}

// ── BURN POOL ────────────────────────────────────────
class BurnPool{
  constructor(x,y){this.x=x;this.y=y;this.life=120;this.maxLife=120;this.r=36;this.dmgAcc=0;}
  update(){
    this.life--;this.dmgAcc+=(30/60);// 30 dps
    if(this.dmgAcc>=1){
      enemies.forEach(e=>{if(!e.dead&&!e.reached&&Math.hypot(e.x-this.x,e.y-this.y)<this.r){e.takeDmg(1,'api');}});
      this.dmgAcc-=1;
    }
  }
  draw(){
    const a=this.life/this.maxLife;
    ctx.save();ctx.globalAlpha=a*0.55;ctx.shadowColor='#ff6600';ctx.shadowBlur=16*a;
    const g=ctx.createRadialGradient(this.x,this.y,0,this.x,this.y,this.r);
    g.addColorStop(0,'rgba(255,220,50,0.9)');g.addColorStop(0.5,'rgba(255,80,0,0.6)');g.addColorStop(1,'rgba(255,0,0,0)');
    ctx.beginPath();ctx.arc(this.x,this.y,this.r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    // Flickering inner flames
    for(let i=0;i<5;i++){
      const fa=i/5*Math.PI*2+tick*0.12,fr=this.r*(0.2+0.4*Math.sin(tick*0.2+i));
      ctx.globalAlpha=a*0.35;ctx.beginPath();
      ctx.arc(this.x+Math.cos(fa)*fr*0.5,this.y+Math.sin(fa)*fr*0.4,4+Math.random()*4,0,Math.PI*2);
      ctx.fillStyle='#ff4400';ctx.fill();
    }
    ctx.restore();
  }
}

// ── BULLET CLASS ─────────────────────────────────────
class Bullet{
  constructor(x,y,target,dmg,color,speed=8,splash=0,slow=0,chain=0,level=1,towerId=''){
    this.x=x;this.y=y;this.target=target;this.dmg=dmg;this.color=color;this.speed=speed;
    this.splash=splash;this.slow=slow;this.chain=chain;this.level=level;this.towerId=towerId;
    this.dead=false;this.trail=[];
    this.size=splash>30?7:towerId==='cahaya'?4:3;
    if(level===3&&towerId==='api')this.size=11;
    if(level===3&&towerId==='cahaya')this.size=6;
    this.isLaser=(towerId==='cahaya'&&level===3);
  }
  update(){
    if(this.dead)return;
    if(this.target.dead||this.target.reached){this.dead=true;return;}
    const dx=this.target.x-this.x,dy=this.target.y-this.y,dist=Math.hypot(dx,dy);
    if(dist<this.speed+3){this.hit();}
    else{
      const r=this.speed/dist;
      this.trail.push({x:this.x,y:this.y});
      if(this.trail.length>10)this.trail.shift();
      this.x+=dx*r;this.y+=dy*r;
    }
  }
  hit(){
    this.dead=true;
    const chainMax=this.level===3&&this.towerId==='listrik'?5:this.chain;
    if(this.splash>0){
      spawnParticles(this.target.x,this.target.y,this.color,18,this.splash*0.65,38);
      if(this.towerId==='kanon')triggerShake(8,12);
      if(this.towerId==='api'&&this.level===3){triggerShake(10,16);burnPools.push(new BurnPool(this.target.x,this.target.y));}
      enemies.forEach(e=>{
        if(!e.dead&&!e.reached){
          const d=Math.hypot(e.x-this.target.x,e.y-this.target.y);
          if(d<=this.splash){
            const fo=1-d/this.splash*0.45;
            e.takeDmg(this.dmg*fo,this.towerId);
            if(this.slow)e.slowTimer=95;
          }
        }
      });
    } else {
      // Panah L3: poison DoT
      if(this.towerId==='panah'&&this.level===3){
        this.target.poisonTimer=180;// 3 seconds
      }
      // Cahaya: armor pierce
      this.target.takeDmg(this.dmg,this.towerId);
      if(this.slow)this.target.slowTimer=95;
      if(chainMax>0){
        let chained=0,last=this.target;const hit=new Set([this.target]);
        while(chained<chainMax){
          let nearest=null,nd=140;
          enemies.forEach(e=>{if(!e.dead&&!e.reached&&!hit.has(e)){const d=Math.hypot(e.x-last.x,e.y-last.y);if(d<nd){nd=d;nearest=e;}}});
          if(!nearest)break;
          hit.add(nearest);nearest.takeDmg(this.dmg*0.52,this.towerId);
          spawnLightning(last.x,last.y,nearest.x,nearest.y,this.level===3);
          last=nearest;chained++;
        }
      }
    }
  }
  draw(){
    if(this.dead)return;
    // Laser beam for Cahaya L3
    if(this.isLaser&&!this.target.dead){
      ctx.save();
      ctx.strokeStyle='rgba(255,255,200,0.9)';ctx.lineWidth=3;ctx.shadowColor='#ffff88';ctx.shadowBlur=22;
      ctx.beginPath();ctx.moveTo(this.x,this.y);ctx.lineTo(this.target.x,this.target.y);ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,0.5)';ctx.lineWidth=1.5;ctx.shadowBlur=8;
      ctx.beginPath();ctx.moveTo(this.x,this.y);ctx.lineTo(this.target.x,this.target.y);ctx.stroke();
      ctx.restore();return;
    }
    // Trail
    this.trail.forEach((pt,i)=>{
      const a=(i+1)/this.trail.length*0.45;
      ctx.beginPath();ctx.arc(pt.x,pt.y,this.size*(i+1)/this.trail.length*0.65,0,Math.PI*2);
      ctx.fillStyle=this.color;ctx.globalAlpha=a;ctx.fill();ctx.globalAlpha=1;
    });
    // Bullet
    ctx.save();
    ctx.shadowColor=this.color;ctx.shadowBlur=this.level===3?22:13;
    ctx.beginPath();ctx.arc(this.x,this.y,this.size,0,Math.PI*2);
    const g=ctx.createRadialGradient(this.x,this.y,0,this.x,this.y,this.size);
    g.addColorStop(0,'#ffffff');g.addColorStop(0.5,this.color);g.addColorStop(1,darken(this.color,40));
    ctx.fillStyle=g;ctx.fill();
    if(this.towerId==='api'&&this.level===3){
      ctx.strokeStyle='rgba(255,180,0,0.65)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(this.x,this.y,this.size+5,0,Math.PI*2);ctx.stroke();
    }
    if(this.towerId==='cahaya'){
      ctx.strokeStyle='rgba(255,255,200,0.6)';ctx.lineWidth=1.5;ctx.shadowColor='#ffffaa';ctx.shadowBlur=18;
      ctx.beginPath();ctx.arc(this.x,this.y,this.size+4,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
}

// ── TOWER CLASS ───────────────────────────────────────
class Tower{
  constructor(cx,cy,def){
    this.cx=cx;this.cy=cy;
    this.x=cx*CELL+CELL/2;this.y=cy*CELL+CELL/2;
    this.def=def;this.cooldown=0;this.shootAngle=0;
    this.level=1;this.totalDmg=0;this.shootFlash=0;
    this.selected=false;this.buildAnim=0;
    this.glowPhase=Math.random()*Math.PI*2;
    this.slowAura=0;// From golem hits
    this.totalInvestment=def.cost;
    this.onNewPath=false; // true = tower tertimbun jalur baru, akan dihancurkan
    this.destroyTimer=0;  // hitung mundur sebelum auto-hancur
  }
  get effectiveRange(){return this.def.range*(1+(this.level-1)*0.22);}
  get effectiveDmg(){return this.def.dmg*(1+(this.level-1)*0.60);}
  get effectiveRate(){return this.def.rate*(1+(this.level-1)*0.38);}
  upgradeCost(){
    if(this.level===1)return Math.round(this.def.cost*1.7);
    if(this.level===2)return Math.round(this.def.cost*2.5);
    return Infinity;
  }
  sellValue(){
    return Math.round(this.totalInvestment*(this.onNewPath?0.70:0.85));
  }
  update(){
    // Jika di jalur baru: berkedip lalu hancur otomatis (refund 70%)
    if(this.onNewPath){
      this.destroyTimer++;
      if(this.destroyTimer===1){
        // Auto-refund saat jalur berubah
        const refund=this.sellValue();
        gold+=refund;updateUI();
        spawnParticles(this.x,this.y,'#ff4400',20,45,45);
      }
      if(this.destroyTimer>80){
        // Remove from game
        delete buildGrid[`${this.cx},${this.cy}`];
        towers=towers.filter(t=>t!==this);
        if(selectedTowerObj===this){selectedTowerObj=null;}
      }
      return; // tidak menembak
    }
    if(this.buildAnim<1){this.buildAnim=Math.min(1,this.buildAnim+0.06);return;}
    this.cooldown=Math.max(0,this.cooldown-1);
    if(this.slowAura>0)this.slowAura--;
    this.shootFlash=Math.max(0,this.shootFlash-1);
    this.glowPhase+=0.04;
    if(this.cooldown>0)return;
    const rateSlowMult=this.slowAura>0?0.6:1;
    const rate=(this.effectiveRate*60)/rateSlowMult;

    // Target selection
    let target=null;
    if(this.def.targeting==='fastest'){
      // Panah: prioritize fastest (highest spd)
      let bestSpd=-1;
      enemies.forEach(e=>{
        if(e.dead||e.reached)return;
        const d=Math.hypot(e.x-this.x,e.y-this.y);
        if(d<=this.effectiveRange&&e.spd>bestSpd){bestSpd=e.spd;target=e;}
      });
    } else if(this.def.targeting==='highest_armor'){
      // Kanon: prioritize golem/highest armor
      let bestPriority=-1;
      enemies.forEach(e=>{
        if(e.dead||e.reached)return;
        const d=Math.hypot(e.x-this.x,e.y-this.y);
        const priority=(e.id==='golem'?100:e.id==='dragon'?80:e.id==='orc'?40:0)+e.armor*50;
        if(d<=this.effectiveRange&&priority>bestPriority){bestPriority=priority;target=e;}
      });
    } else {
      // First (furthest along path)
      let bestDist=-1;
      enemies.forEach(e=>{
        if(e.dead||e.reached)return;
        const d=Math.hypot(e.x-this.x,e.y-this.y);
        if(d<=this.effectiveRange&&e.dist>bestDist){bestDist=e.dist;target=e;}
      });
    }
    if(!target)return;

    this.shootAngle=Math.atan2(target.y-this.y,target.x-this.x);
    const dmg=this.effectiveDmg;
    const splashMult=this.level===3?1.55:1;
    const chainCount=this.level===3&&this.def.id==='listrik'?5:this.def.chain;
    const spd=this.def.id==='cahaya'?14:this.def.id==='listrik'?12:7+this.level*1.5;
    bullets.push(new Bullet(this.x,this.y,target,dmg,this.def.color,spd,
      this.def.splash*splashMult,this.def.slow,chainCount,this.level,this.def.id));

    // Panah L3: fire second arrow at different target
    if(this.level===3&&this.def.id==='panah'){
      const t2=enemies.find(e=>!e.dead&&!e.reached&&e!==target&&Math.hypot(e.x-this.x,e.y-this.y)<=this.effectiveRange);
      if(t2)setTimeout(()=>{if(!t2.dead&&!t2.reached)bullets.push(new Bullet(this.x,this.y,t2,dmg*0.75,this.def.color,9,0,0,0,3,'panah'));},70);
    }

    this.shootFlash=8;this.totalDmg+=dmg;this.cooldown=Math.round(rate);
    // ── SFX ──
    if(SND.tower[this.def.id]) SND.tower[this.def.id]();
  }
  draw(){
    const sc=this.buildAnim;
    ctx.save();ctx.translate(this.x,this.y);ctx.scale(sc,sc);

    // ── Menara di jalur baru: berkedip merah ──
    if(this.onNewPath){
      const flashA=0.5+0.5*Math.sin(tick*0.25);
      ctx.shadowColor='#ff0000';ctx.shadowBlur=28*flashA;
      ctx.strokeStyle=`rgba(255,50,0,${flashA})`;ctx.lineWidth=4;
      ctx.beginPath();
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/6;ctx.lineTo(Math.cos(a)*22,Math.sin(a)*22);}
      ctx.closePath();ctx.stroke();
      ctx.fillStyle=`rgba(255,0,0,${flashA*0.35})`;ctx.fill();
      ctx.restore();
      // ❌ ikon
      ctx.save();ctx.font='bold 14px serif';ctx.textAlign='center';ctx.fillStyle='#ff4400';
      ctx.shadowColor='#ff0000';ctx.shadowBlur=10;
      ctx.fillText('❌',this.x,this.y-22);ctx.restore();
      return;
    }
    const glow=this.shootFlash/8;
    const lv=this.level;
    // Glow shadow
    ctx.shadowColor=this.def.color;ctx.shadowBlur=this.selected?28:(12+glow*28);
    // Base hexagon
    const baseR=lv===3?20:lv===2?18:16;
    ctx.beginPath();
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/6;if(i===0)ctx.moveTo(Math.cos(a)*baseR,Math.sin(a)*baseR);else ctx.lineTo(Math.cos(a)*baseR,Math.sin(a)*baseR);}
    ctx.closePath();
    const bg=ctx.createRadialGradient(0,0,0,0,0,20);
    if(lv===3){bg.addColorStop(0,'rgba(60,42,12,0.99)');bg.addColorStop(1,'rgba(20,10,3,0.96)');}
    else if(lv===2){bg.addColorStop(0,'rgba(30,22,64,0.99)');bg.addColorStop(1,'rgba(10,5,32,0.96)');}
    else{bg.addColorStop(0,'rgba(22,15,50,0.98)');bg.addColorStop(1,'rgba(10,5,28,0.94)');}
    ctx.fillStyle=bg;ctx.fill();
    ctx.strokeStyle=lv===3?'#FFD700':lv===2?lighten(this.def.color,42):this.def.color;
    ctx.lineWidth=this.selected?3.5:2;ctx.stroke();
    // Level 3: gold crown dots
    if(lv===3){
      ctx.shadowColor='#FFD700';ctx.shadowBlur=22+Math.sin(this.glowPhase)*10;
      for(let i=0;i<6;i++){
        const a=i/6*Math.PI*2-Math.PI/6;
        ctx.beginPath();ctx.arc(Math.cos(a)*baseR,Math.sin(a)*baseR,3.5,0,Math.PI*2);
        ctx.fillStyle='#FFD700';ctx.fill();
      }
    }
    // Level 2+: pulsing ring
    if(lv>=2){
      ctx.strokeStyle=`rgba(${lv===3?'255,200,0':'185,120,255'},${0.38+Math.sin(this.glowPhase)*0.2})`;
      ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,lv===3?23:21,0,Math.PI*2);ctx.stroke();
    }
    // Slow aura visual
    if(this.slowAura>0){
      ctx.strokeStyle=`rgba(255,140,0,${this.slowAura/90*0.5})`;ctx.lineWidth=2;ctx.shadowColor='#ff9900';ctx.shadowBlur=10;
      ctx.beginPath();ctx.arc(0,0,baseR+8,0,Math.PI*2);ctx.stroke();
    }
    // Tower body (rotates to aim)
    ctx.rotate(this.shootAngle+Math.PI/2);
    const bh=13+lv*2,bw=5+lv;
    ctx.beginPath();ctx.roundRect(-bw/2,-bh,bw,bh+5,2);
    const bodyG=ctx.createLinearGradient(-bw/2,-bh,bw/2,5);
    bodyG.addColorStop(0,lighten(this.def.color,55));bodyG.addColorStop(1,this.def.color);
    ctx.fillStyle=bodyG;ctx.fill();
    // Barrel tip
    ctx.beginPath();ctx.roundRect(-bw/2-1,-bh-7,bw+2,11,2);ctx.fillStyle=lighten(this.def.color,75);ctx.fill();
    // Muzzle flash
    if(this.shootFlash>0){
      const alpha=this.shootFlash/8;
      ctx.beginPath();ctx.arc(0,-bh-7,8*alpha,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,255,200,${alpha})`;ctx.shadowColor='#ffffcc';ctx.shadowBlur=22*alpha;ctx.fill();
    }
    ctx.restore();
    // Level stars
    if(this.level>1){
      ctx.save();ctx.shadowColor='#FFD700';ctx.shadowBlur=7;ctx.fillStyle='#FFD700';
      ctx.font='bold 10px serif';ctx.textAlign='center';
      for(let i=0;i<this.level-1;i++)ctx.fillText('★',this.x-(this.level-2)*6+i*12,this.y+26);
      ctx.textAlign='left';ctx.restore();
    }
    // Range circle (selected)
    if(this.selected){
      ctx.save();ctx.strokeStyle=this.def.color;ctx.globalAlpha=0.18;ctx.lineWidth=1;ctx.setLineDash([5,5]);
      ctx.beginPath();ctx.arc(this.x,this.y,this.effectiveRange,0,Math.PI*2);ctx.stroke();
      ctx.setLineDash([]);ctx.restore();
    }
  }
}

// ── WAVE AUTOMATION ───────────────────────────────────
// Countdown makin lama di babak tinggi; babak path change dapat extra waktu
function getCountdownSecs(nextWave){
  // nextWave = wave yg akan datang (1-based)
  const pathChangeBabak=[4,7,10]; // babak yg jalurnya berubah
  const isPathChange=pathChangeBabak.includes(nextWave);
  let base=12;
  if(nextWave>=10) base=22;
  else if(nextWave>=7) base=18;
  else if(nextWave>=4) base=15;
  if(isPathChange) base+=8; // extra waktu utk atur ulang menara
  return base;
}
const COUNTDOWN_SECS=12; // dipakai hanya untuk babak 1

function buildSpawnQueue(idx){
  const groups=WAVES[idx]||WAVES[WAVES.length-1];
  let t=0;spawnQueue=[];
  groups.forEach(g=>{for(let i=0;i<g.count;i++){t+=g.delay;spawnQueue.push({type:g.type,at:t});}});
}
function startWave(){
  if(wave>=WAVES.length){setTimeout(()=>endGame(true),1500);return;}
  wave++;updateUI();
  SND.waveStart();
  // ── CEK PERUBAHAN JALUR ──
  const newPathIdx = WAVE_PATH_INDEX[Math.min(wave-1, WAVE_PATH_INDEX.length-1)];
  if(newPathIdx !== currentPathIndex){
    triggerPathChange(newPathIdx);
  }

  waveActive=true;betweenWaves=false;
  buildSpawnQueue(wave-1);spawnTimer=0;
  updateWaveTimerUI();
}
function triggerPathChange(newIdx){
  const oldWP = [...PATH_WAYPOINTS];
  const newPath = ALL_PATHS[newIdx];

  // Kick off visual transition
  pathTransition = {
    active: true,
    progress: 0,
    oldWaypoints: oldWP,
    newWaypoints: newPath.waypoints,
    newPathIdx: newIdx
  };

  // Rebuild forbidden & path immediately so towers can't be built on new path
  rebuildPath(newIdx);

  // Show path change banner
  showPathChangeBanner(newPath);

  // Screen shake for impact
  triggerShake(14, 28);

  // Musuh yang sedang berjalan — reset dist mereka ke 0 (mereka mulai dari jalur baru)
  enemies.forEach(e=>{
    if(!e.dead&&!e.reached){
      e.dist=0;
      const p=ptOnPath(0);
      e.x=p.x;e.y=p.y;
    }
  });

  // Tandai menara yang kini di atas jalur baru sebagai "terkunci"
  towers.forEach(t=>{
    const key=`${t.cx},${t.cy}`;
    t.onNewPath = forbidden.has(key);
  });
}

function showPathChangeBanner(pathDef){
  const el=document.getElementById('pathChangeBanner');
  document.getElementById('pathChangeTitle').textContent=`🗺 JALUR BARU: ${pathDef.name.toUpperCase()}`;
  document.getElementById('pathChangeTitle').style.color=pathDef.color;
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'),3200);
}

function endWave(){
  waveActive=false;
  if(wave>=WAVES.length){setTimeout(()=>endGame(true),1500);return;}
  SND.waveEnd();
  // ── GAJI PER BABAK cair sekarang ──
  const salary=WAVE_SALARY[Math.min(wave,WAVE_SALARY.length-1)];
  gold+=salary;updateUI();

  // Speed clear bonus (hanya kalau babak bersih cepat)
  const nextCD=getCountdownSecs(wave+1);
  const remaining=countdownSecs;
  if(remaining>2){
    const speedBonus=remaining*12;
    gold+=speedBonus;updateUI();
    showSpeedClear(salary, speedBonus);
    countdownSecs=Math.max(2, Math.round(nextCD*0.4)); // speed clear: dapat 40% dari normal
  } else {
    showSpeedClear(salary, 0);
    countdownSecs=nextCD;
  }
  betweenWaves=true;countdownFrames=0;
  updateWaveTimerUI();
}
function showSpeedClear(salary, speedBonus){
  const el=document.getElementById('speedClearBanner');
  const scTitle=el.querySelector('.sc-title');
  if(speedBonus>0){
    scTitle.textContent='⚡ SPEED CLEAR!';
    document.getElementById('scBonusText').innerHTML=`Gaji: +${salary}g &nbsp; Bonus: +${speedBonus}g`;
  } else {
    scTitle.textContent='💰 BABAK SELESAI!';
    document.getElementById('scBonusText').textContent=`Gaji: +${salary} Emas`;
  }
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'),2500);
}
function updateWaveTimerUI(){
  const el=document.getElementById('waveTimerCount');
  const pre=document.getElementById('nextWavePreview');
  const salaryPrev=document.getElementById('salaryPreview');
  if(waveActive){
    el.textContent='⚔ GEL. '+wave;
    el.style.color='#ff6644';el.style.textShadow='0 0 15px rgba(255,80,40,0.85)';
    pre.textContent='Gelombang aktif!';
    if(salaryPrev)salaryPrev.textContent='💵 Gaji cair setelah bersih!';
  } else if(wave>=WAVES.length){
    el.textContent='—';pre.textContent='Semua gelombang selesai!';
    if(salaryPrev)salaryPrev.textContent='';
  } else {
    el.style.color='#00eeff';el.style.textShadow='0 0 18px rgba(0,210,255,0.8)';
    el.textContent=countdownSecs+'d';
    if(wave<WAVES.length){
      const next=WAVES[wave];
      const parts=next.map(g=>{const e=ENEMY_TYPES.find(et=>et.id===g.type);return`${e.name}×${g.count}`;});
      pre.textContent=parts.join(' ');
      const nSal=WAVE_SALARY[Math.min(wave+1,WAVE_SALARY.length-1)];
      const upcomingPathIdx = WAVE_PATH_INDEX[Math.min(wave,WAVE_PATH_INDEX.length-1)];
      if(upcomingPathIdx !== currentPathIndex){
        const np=ALL_PATHS[upcomingPathIdx];
        if(salaryPrev)salaryPrev.innerHTML=`⚠️ <span style="color:${np.color}">JALUR BERUBAH: ${np.name}!</span>`;
      } else {
        if(salaryPrev)salaryPrev.textContent=`💵 Gaji babak ini: +${nSal}g`;
      }
    }
  }
}

// ── BACKGROUND ────────────────────────────────────────
function drawBackground(){
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#080414');sky.addColorStop(0.5,'#0d0c24');sky.addColorStop(1,'#090812');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // Stars
  ctx.save();
  for(let i=0;i<80;i++){
    const sx=(i*137.5+55)%W,sy=(i*97.3+35)%(H*0.72);
    const sz=0.35+(i%3)*0.38;
    const flicker=0.5+0.5*Math.sin(tick*0.016+i*0.7);
    ctx.beginPath();ctx.arc(sx,sy,sz,0,Math.PI*2);
    ctx.fillStyle=`rgba(255,255,255,${flicker*0.65})`;ctx.fill();
  }
  ctx.restore();
  // Grid dots
  for(let cy=0;cy<H/CELL;cy++)for(let cx=0;cx<W/CELL;cx++){
    if(forbidden.has(`${cx},${cy}`)||buildGrid[`${cx},${cy}`])continue;
    ctx.fillStyle='rgba(90,70,190,0.055)';ctx.fillRect(cx*CELL,cy*CELL,CELL,CELL);
    ctx.beginPath();ctx.arc(cx*CELL+CELL/2,cy*CELL+CELL/2,1.1,0,Math.PI*2);
    ctx.fillStyle='rgba(140,110,255,0.16)';ctx.fill();
  }
  // Hover preview
  if(hoverCell&&selectedTowerType){
    const {cx,cy}=hoverCell,key=`${cx},${cy}`;
    const ok=!forbidden.has(key)&&!buildGrid[key];
    ctx.fillStyle=ok?'rgba(80,255,80,0.12)':'rgba(255,40,40,0.12)';ctx.fillRect(cx*CELL,cy*CELL,CELL,CELL);
    ctx.strokeStyle=ok?'rgba(80,255,80,0.6)':'rgba(255,40,40,0.6)';ctx.lineWidth=1.5;ctx.strokeRect(cx*CELL+1,cy*CELL+1,CELL-2,CELL-2);
  }
}

// ── PATH DRAWING ──────────────────────────────────────
function drawWaypointsAsPath(wps, alpha, color, width){
  ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();wps.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
  ctx.restore();
}

function drawPath(){
  const pathColor = ALL_PATHS[currentPathIndex].color;

  // If transitioning, draw old path fading out
  if(pathTransition.active){
    pathTransition.progress=Math.min(1,pathTransition.progress+0.025);
    const fade=1-pathTransition.progress;
    if(fade>0){
      drawWaypointsAsPath(pathTransition.oldWaypoints, fade*0.4, '#ffffff', PATH_W+5);
    }
    if(pathTransition.progress>=1) pathTransition.active=false;
  }

  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  // Shadow/depth layers
  ctx.strokeStyle='rgba(50,35,90,0.3)';ctx.lineWidth=PATH_W+18;
  ctx.beginPath();PATH_WAYPOINTS.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
  ctx.strokeStyle='#1e1330';ctx.lineWidth=PATH_W+5;
  ctx.beginPath();PATH_WAYPOINTS.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
  const pg=ctx.createLinearGradient(0,0,W,H);
  pg.addColorStop(0,'#322244');pg.addColorStop(0.5,'#402e55');pg.addColorStop(1,'#322244');
  ctx.strokeStyle=pg;ctx.lineWidth=PATH_W;
  ctx.beginPath();PATH_WAYPOINTS.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
  // Colored edge glow (path identity color)
  ctx.strokeStyle=pathColor;ctx.lineWidth=2;ctx.globalAlpha=0.35+0.15*Math.sin(tick*0.05);
  ctx.shadowColor=pathColor;ctx.shadowBlur=14;
  ctx.beginPath();PATH_WAYPOINTS.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
  ctx.shadowBlur=0;ctx.globalAlpha=1;
  // Animated dashes
  for(let i=0;i<3;i++){
    ctx.strokeStyle='rgba(90,70,140,0.12)';ctx.lineWidth=2;ctx.setLineDash([6,14]);ctx.lineDashOffset=tick*0.65+i*10;
    ctx.beginPath();PATH_WAYPOINTS.forEach((p,i2)=>i2===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // Draw ghost preview of NEXT path (if path is about to change)
  const nextWaveIdx = Math.min(wave, WAVE_PATH_INDEX.length-1);
  const nextPathIdx = WAVE_PATH_INDEX[nextWaveIdx];
  if(nextPathIdx !== currentPathIndex && betweenWaves){
    const nextPath = ALL_PATHS[nextPathIdx];
    const pulse = 0.18+0.12*Math.sin(tick*0.08);
    ctx.save();ctx.globalAlpha=pulse;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle=nextPath.color;ctx.lineWidth=PATH_W*0.5;ctx.setLineDash([12,18]);ctx.lineDashOffset=-tick*1.2;
    ctx.shadowColor=nextPath.color;ctx.shadowBlur=20;
    ctx.beginPath();nextPath.waypoints.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
    ctx.setLineDash([]);ctx.restore();
    // Label
    ctx.save();ctx.globalAlpha=0.7+0.3*Math.sin(tick*0.1);
    ctx.fillStyle=nextPath.color;ctx.font='bold 10px Rajdhani';ctx.textAlign='center';
    ctx.shadowColor=nextPath.color;ctx.shadowBlur=10;
    ctx.fillText('← JALUR BERIKUTNYA: '+nextPath.name.toUpperCase(), W/2, 22);
    ctx.restore();
  }

  drawMarker(PATH_WAYPOINTS[0].x,PATH_WAYPOINTS[0].y,'MASUK','#44ff44');
  drawMarker(PATH_WAYPOINTS[PATH_WAYPOINTS.length-1].x,PATH_WAYPOINTS[PATH_WAYPOINTS.length-1].y,'BENTENG','#ff4444');
}
function drawMarker(x,y,label,color){
  ctx.save();ctx.shadowColor=color;ctx.shadowBlur=18;
  ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.restore();
  ctx.fillStyle='rgba(0,0,0,0.75)';ctx.fillRect(x-24,y-30,48,15);
  ctx.fillStyle=color;ctx.font='bold 8px Rajdhani';ctx.textAlign='center';ctx.fillText(label,x,y-19);ctx.textAlign='left';
}

// ── FIRE TRAILS ───────────────────────────────────────
function updateFireTrails(){
  fireTrails=fireTrails.filter(ft=>ft.life>0);
  fireTrails.forEach(ft=>{
    ft.life--;
    const a=ft.life/ft.maxLife;
    ctx.save();ctx.globalAlpha=a*0.48;ctx.shadowColor='#ff6600';ctx.shadowBlur=14*a;
    ctx.beginPath();ctx.arc(ft.x,ft.y,9*a+2,0,Math.PI*2);
    const fg=ctx.createRadialGradient(ft.x,ft.y,0,ft.x,ft.y,12);
    fg.addColorStop(0,'rgba(255,220,50,0.85)');fg.addColorStop(0.5,'rgba(255,80,0,0.5)');fg.addColorStop(1,'rgba(255,0,0,0)');
    ctx.fillStyle=fg;ctx.fill();ctx.restore();
  });
}

// ── BURN POOLS ───────────────────────────────────────
function updateBurnPools(){
  burnPools=burnPools.filter(bp=>bp.life>0);
  burnPools.forEach(bp=>{bp.update();bp.draw();});
}

// ── LIGHTNING DRAW ────────────────────────────────────
function drawLightnings(){
  lightnings=lightnings.filter(l=>l.life>0);
  lightnings.forEach(l=>{
    l.life--;const a=l.life/(l.intense?18:11);
    ctx.save();
    // Jagged neon bolt
    ctx.strokeStyle=l.intense?`rgba(160,240,255,${a})`:`rgba(200,230,255,${a*0.8})`;
    ctx.lineWidth=(l.intense?3.5:2.2)*a;
    ctx.shadowColor=l.intense?'#00ffff':'#aaccff';ctx.shadowBlur=(l.intense?28:14)*a;
    ctx.beginPath();l.pts.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
    if(l.intense){
      ctx.strokeStyle=`rgba(255,255,255,${a*0.55})`;ctx.lineWidth=a;ctx.shadowBlur=8*a;
      ctx.beginPath();l.pts.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
    }
    // Neon orange flicker overlay
    if(l.intense&&Math.random()<0.5){
      ctx.strokeStyle=`rgba(255,160,0,${a*0.4})`;ctx.lineWidth=1.5;
      ctx.beginPath();l.pts.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();
    }
    ctx.restore();
  });
}

// ── PARTICLES ─────────────────────────────────────────
function updateParticles(){
  particles=particles.filter(p=>p.life>0);
  particles.forEach(p=>{
    p.x+=p.vx;p.y+=p.vy;p.vy+=0.065;p.life--;
    const a=p.life/p.maxLife;
    ctx.save();ctx.globalAlpha=a;ctx.shadowColor=p.color;ctx.shadowBlur=6;ctx.fillStyle=p.color;
    if(p.shape==='triangle'){ctx.beginPath();ctx.moveTo(p.x,p.y-p.size*a);ctx.lineTo(p.x+p.size*a,p.y+p.size*a);ctx.lineTo(p.x-p.size*a,p.y+p.size*a);ctx.closePath();ctx.fill();}
    else if(p.shape==='diamond'){ctx.beginPath();ctx.moveTo(p.x,p.y-p.size*a);ctx.lineTo(p.x+p.size*a*0.7,p.y);ctx.lineTo(p.x,p.y+p.size*a);ctx.lineTo(p.x-p.size*a*0.7,p.y);ctx.closePath();ctx.fill();}
    else if(p.shape==='rect'){ctx.fillRect(p.x-p.size*a*0.5,p.y-p.size*a*0.5,p.size*a,p.size*a);}
    else{ctx.beginPath();ctx.arc(p.x,p.y,p.size*a,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  });
}

// ── HUD ───────────────────────────────────────────────
function drawHUD(){
  if(waveActive){
    const alive=enemies.filter(e=>!e.dead&&!e.reached).length;
    const total=wave<=WAVES.length?WAVES[wave-1].reduce((s,g)=>s+g.count,0):0;
    const prog=total>0?1-(alive/(total+spawnQueue.length)):1;
    ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(10,8,W-20,7);
    const wg=ctx.createLinearGradient(10,0,W-10,0);
    wg.addColorStop(0,'#ff4444');wg.addColorStop(0.5,'#ffcc00');wg.addColorStop(1,'#44ff44');
    ctx.fillStyle=wg;ctx.fillRect(10,8,(W-20)*prog,7);
    ctx.strokeStyle='rgba(255,255,255,0.18)';ctx.lineWidth=1;ctx.strokeRect(10,8,W-20,7);
  }
  if(betweenWaves&&!waveActive){
    const txt=`GELOMBANG ${wave+1} DALAM: ${countdownSecs}d`;
    ctx.save();ctx.font='bold 14px Rajdhani';ctx.textAlign='center';
    ctx.shadowColor='#00eeff';ctx.shadowBlur=22;ctx.fillStyle='rgba(0,220,255,0.92)';
    ctx.fillText(txt,W/2,27);ctx.textAlign='left';ctx.restore();
  }
}

// ── GAME LOOP ─────────────────────────────────────────
function gameLoop(){
  if(gameOver)return;
  tick++;

  // Screen shake
  let sx=0,sy=0;
  if(screenShake.dur>0){
    screenShake.dur--;
    const mag=screenShake.mag*(screenShake.dur/14);
    sx=(Math.random()-0.5)*mag;sy=(Math.random()-0.5)*mag;
    if(screenShake.dur===0)screenShake.mag=0;
  }
  ctx.save();ctx.translate(sx,sy);
  ctx.clearRect(-15,-15,W+30,H+30);

  drawBackground();
  drawPath();
  updateFireTrails();
  updateBurnPools();

  // Spawn logic
  if(waveActive&&spawnQueue.length>0){
    spawnTimer++;
    while(spawnQueue.length&&spawnQueue[0].at<=spawnTimer)enemies.push(new Enemy(spawnQueue.shift().type));
    if(spawnQueue.length===0&&enemies.every(e=>e.dead||e.reached))endWave();
  } else if(waveActive&&enemies.every(e=>e.dead||e.reached)){endWave();}

  // Between-wave countdown (12 seconds)
  if(betweenWaves&&!waveActive){
    countdownFrames++;
    if(countdownFrames>=60){
      countdownFrames=0;countdownSecs--;
      updateWaveTimerUI();
      if(countdownSecs<=0){countdownSecs=COUNTDOWN_SECS;startWave();}
    }
  }

  // Specter mist trail
  if(tick%3===0){
    enemies.forEach(e=>{if(!e.dead&&!e.reached&&e.id==='specter')spawnParticles(e.x,e.y,'rgba(170,90,255,0.45)',1,6,32);});
  }
  // Dragon fire sparks
  if(tick%5===0){
    enemies.forEach(e=>{if(!e.dead&&!e.reached&&e.id==='dragon'&&e.rage)spawnParticles(e.x+Math.random()*20-10,e.y,e.rage?'rgba(255,200,0,0.5)':'rgba(255,80,0,0.4)',1,10,28);});
  }

  towers.forEach(t=>{t.update();t.draw();});
  enemies.forEach(e=>{e.update();e.draw();});
  bullets=bullets.filter(b=>!b.dead);
  bullets.forEach(b=>{b.update();b.draw();});
  drawLightnings();
  updateParticles();
  drawHUD();

  ctx.restore();
  animId=requestAnimationFrame(gameLoop);
}

// ── UI ────────────────────────────────────────────────
function updateUI(){
  document.getElementById('goldVal').textContent=gold;
  document.getElementById('hpVal').textContent=hp;
  document.getElementById('waveVal').textContent=wave;
  document.getElementById('killVal').textContent=kills;
  // Tampilkan nama jalur aktif
  const pathEl=document.getElementById('pathVal');
  if(pathEl&&currentPathIndex>=0){
    const p=ALL_PATHS[currentPathIndex];
    pathEl.textContent=p.name;
    pathEl.style.color=p.color;
  }
  const nextWave=wave+1;
  const nextSalary=WAVE_SALARY[Math.min(nextWave,WAVE_SALARY.length-1)];
  const salEl=document.getElementById('salaryVal');
  if(salEl){salEl.textContent=waveActive?'(setelah bersih)':'+'+nextSalary+'g';}
  const pct=Math.max(0,hp/20*100);
  document.getElementById('hpBar').style.width=pct+'%';
  document.querySelectorAll('.tower-card').forEach(card=>{
    const tid=card.dataset.id,def=TOWER_DEFS.find(d=>d.id===tid);
    card.classList.toggle('cannot-afford',def&&def.cost>gold);
  });
}

function buildTowerGrid(){
  const grid=document.getElementById('towerGrid');grid.innerHTML='';
  TOWER_DEFS.forEach(def=>{
    const card=document.createElement('div');card.className='tower-card';card.dataset.id=def.id;
    card.innerHTML=`<span class="tower-icon">${def.icon}</span><div class="tower-name">${def.name}</div><div class="tower-cost">${def.cost}g</div>`;
    card.onclick=()=>selectTowerType(def.id,card);
    grid.appendChild(card);
  });
}

function selectTowerType(id,cardEl){
  const def=TOWER_DEFS.find(d=>d.id===id);
  if(def.cost>gold)return;
  selectedTowerType=id;selectedTowerObj=null;
  document.querySelectorAll('.tower-card').forEach(c=>c.classList.remove('selected'));
  cardEl.classList.add('selected');
  towers.forEach(t=>t.selected=false);
  document.getElementById('sellBtn').disabled=true;
  document.getElementById('upgradeBtn').disabled=true;
  document.getElementById('infoBox').innerHTML=
    `<strong>${def.icon} ${def.name}</strong><br>${def.desc}<br><br>`+
    `Range: ${def.range} | DMG: ${def.dmg}<br>Rate: ${(def.rate*60).toFixed(0)} frm/tembak`;
}

function showTowerInfo(t){
  const cost=t.level<3?t.upgradeCost():null;
  const sell=t.sellValue();
  const lvStars='★'.repeat(t.level)+'☆'.repeat(3-t.level);
  document.getElementById('infoBox').innerHTML=
    `<strong>${t.def.icon} ${t.def.name}</strong> <span style="color:#FFD700">${lvStars}</span><br>`+
    `DMG: ${t.effectiveDmg.toFixed(0)} | Range: ${t.effectiveRange.toFixed(0)}<br>`+
    `Total DMG: ${t.totalDmg|0}<br>`+
    (cost?`<br>Tingkatkan L${t.level+1}: <strong style="color:#66ccff">${cost}g</strong><br>`:'<br><em style="color:#FFD700">LEVEL MAKS</em><br>')+
    `Jual: <strong style="color:#FFD700">+${sell}g</strong>`;
  document.getElementById('sellBtn').disabled=false;
  document.getElementById('upgradeBtn').disabled=t.level>=3||(t.upgradeCost()>gold);
}

function upgradeSelected(){
  if(!selectedTowerObj)return;
  const t=selectedTowerObj;
  if(t.level>=3){flash('⛔ Level maksimum!');return;}
  const cost=t.upgradeCost();
  if(gold<cost){flash('❌ Emas tidak cukup!');return;}
  gold-=cost;
  t.totalInvestment+=cost;
  t.level++;
  SND.upgrade();
  spawnParticles(t.x,t.y,t.def.color,22,42,42);
  triggerShake(4,6);
  updateUI();showTowerInfo(t);
}

function sellSelected(){
  if(!selectedTowerObj)return;
  const t=selectedTowerObj;
  const refund=t.sellValue();
  gold+=refund;
  SND.sell();
  delete buildGrid[`${t.cx},${t.cy}`];
  towers=towers.filter(tw=>tw!==t);
  selectedTowerObj=null;
  document.getElementById('sellBtn').disabled=true;
  document.getElementById('upgradeBtn').disabled=true;
  document.getElementById('infoBox').textContent='Menara dijual.';
  updateUI();
}

// ── CANVAS EVENTS ─────────────────────────────────────
canvas.addEventListener('mousemove',e=>{
  const rect=canvas.getBoundingClientRect();
  const mx=(e.clientX-rect.left)*W/rect.width,my=(e.clientY-rect.top)*H/rect.height;
  hoverCell={cx:Math.floor(mx/CELL),cy:Math.floor(my/CELL)};
});
canvas.addEventListener('click',e=>{
  const rect=canvas.getBoundingClientRect();
  const mx=(e.clientX-rect.left)*W/rect.width,my=(e.clientY-rect.top)*H/rect.height;
  const cx=Math.floor(mx/CELL),cy=Math.floor(my/CELL),key=`${cx},${cy}`;
  if(selectedTowerType){
    if(forbidden.has(key)||buildGrid[key]){flash('❌ Tidak bisa membangun di sini!');return;}
    const def=TOWER_DEFS.find(d=>d.id===selectedTowerType);
    if(gold<def.cost){flash('❌ Emas tidak cukup!');return;}
    gold-=def.cost;
    const tower=new Tower(cx,cy,def);towers.push(tower);buildGrid[key]=tower;
    SND.build();
    spawnParticles(tower.x,tower.y,def.color,22,42,42);
    updateUI();selectedTowerType=null;
    document.querySelectorAll('.tower-card').forEach(c=>c.classList.remove('selected'));
    document.getElementById('infoBox').textContent=`✅ ${def.name} dibangun!`;
  } else {
    towers.forEach(t=>t.selected=false);
    const clicked=towers.find(t=>t.cx===cx&&t.cy===cy);
    if(clicked){
      clicked.selected=true;selectedTowerObj=clicked;
      document.querySelectorAll('.tower-card').forEach(c=>c.classList.remove('selected'));
      selectedTowerType=null;showTowerInfo(clicked);
    } else {
      selectedTowerObj=null;
      document.getElementById('sellBtn').disabled=true;
      document.getElementById('upgradeBtn').disabled=true;
      document.getElementById('infoBox').textContent='Pilih kartu menara lalu klik area hijau.';
    }
  }
});
canvas.addEventListener('mouseleave',()=>{hoverCell=null;});

function flash(msg){
  const box=document.getElementById('infoBox');
  box.innerHTML=`<span style="color:#ff5577">${msg}</span>`;
  setTimeout(()=>{box.textContent='Pilih kartu menara lalu klik area hijau.';},1700);
}

// ── GAME FLOW ─────────────────────────────────────────
function endGame(won){
  gameOver=true;cancelAnimationFrame(animId);
  SND.stopBGMusic();
  if(won) SND.victory(); else SND.defeat();
  const overlay=document.getElementById('overlay');overlay.innerHTML='';overlay.classList.remove('hidden');
  const title=document.createElement('div');title.className='overlay-title';
  title.textContent=won?'⚔ KEMENANGAN! ⚔':'💀 BENTENG HANCUR! 💀';
  if(!won){title.style.background='linear-gradient(135deg,#ff4444,#cc0000)';title.style.webkitBackgroundClip='text';title.style.backgroundClip='text';}
  overlay.appendChild(title);
  const sub=document.createElement('div');sub.className='overlay-sub';
  sub.textContent=won?`Semua ${WAVES.length} gelombang berhasil dihalau!`:`Benteng jatuh di gelombang ${wave}`;
  overlay.appendChild(sub);
  const stats=document.createElement('div');
  stats.style.cssText='color:#c0a0ff;margin-bottom:28px;text-align:center;font-size:15px;line-height:2.2;';
  stats.innerHTML=`💀 Musuh tewas: <strong style="color:#FFD700">${kills}</strong><br>🌊 Gelombang: <strong style="color:#00BFFF">${wave}/${WAVES.length}</strong><br>💰 Emas tersisa: <strong style="color:#FFD700">${gold}</strong>`;
  overlay.appendChild(stats);
  const btn=document.createElement('button');btn.className='overlay-btn';btn.textContent='🔄 Main Lagi';btn.onclick=()=>location.reload();overlay.appendChild(btn);
}

function startGame(){
  SND.init();SND.resume();
  document.getElementById('overlay').classList.add('hidden');
  rebuildPath(0);
  buildTowerGrid();updateUI();
  betweenWaves=true;countdownSecs=getCountdownSecs(1);countdownFrames=0;
  updateWaveTimerUI();
  SND.startBGMusic();
  gameLoop();
}

// ── BG PARTICLES ──────────────────────────────────────
function initBgParticles(){
  const container=document.getElementById('particles');
  for(let i=0;i<25;i++){
    const el=document.createElement('div');el.className='floaty';
    const size=2+Math.random()*4.5;
    const colors=['rgba(130,60,255,0.4)','rgba(60,130,255,0.35)','rgba(255,180,60,0.3)','rgba(0,200,255,0.3)','rgba(255,60,130,0.25)'];
    el.style.cssText=`width:${size}px;height:${size}px;left:${Math.random()*100}%;top:${Math.random()*100}%;background:${colors[i%colors.length]};animation-duration:${4+Math.random()*6}s;animation-delay:${Math.random()*5}s;`;
    container.appendChild(el);
  }
}
initBgParticles();