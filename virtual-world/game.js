// ============================================================
//  PODCAST PARK — Austin Virtual World (Retro Pixel Style)
// ============================================================

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// ── Canvas sizing ──
const SCALE = 3;
const BASE_W = 320;
const BASE_H = 240;
canvas.width = BASE_W * SCALE;
canvas.height = BASE_H * SCALE;
ctx.imageSmoothingEnabled = false;

// ── Color palette (retro) ──
const PAL = {
  sky:        ['#5fcde4', '#41a6f6', '#3b5dc9'],
  grass1:     '#4b7a3e',
  grass2:     '#3d6632',
  path:       '#c8a96e',
  pathEdge:   '#b08e50',
  treeTrunk:  '#6a4420',
  treeTop:    '#2d8b46',
  treeTopLt:  '#5ab460',
  water:      '#3978a8',
  waterLt:    '#5fc4d4',
  bench:      '#8b5e3c',
  white:      '#f0ead6',
  sign:       '#d4a24e',
  boothWall:  '#6e4830',
  boothRoof:  '#c83737',
  boothRoof2: '#3b5dc9',
  boothRoof3: '#8b5ec8',
  boothAccent:'#e6c86e',
  playerSkin: '#f5c5a3',
  playerHair: '#4a3728',
  playerShirt:'#3b82c4',
  playerPants:'#2c3e6e',
  playerShoe: '#333',
  shadow:     'rgba(0,0,0,0.18)',
};

// ── Booth data (edit these for your guests!) ──
const BOOTHS = [
  {
    id: 'booth1',
    name: 'Guest Booth #1',
    guestName: 'Your First Guest',
    desc: 'Welcome to the first booth! This guest shared amazing insights about entrepreneurship and building a brand in Austin.',
    // Replace with your actual YouTube video ID
    youtubeId: 'dQw4w9WgXcQ',
    products: [
      { icon: '\u{1F4D6}', name: 'E-Book: Startup Hustle', desc: 'The ultimate guide to starting a business in Texas' },
      { icon: '\u{1F3A7}', name: 'Premium Podcast Feed', desc: 'Ad-free episodes with bonus content' },
    ],
    // World position (in base pixels)
    x: 60, y: 90,
    roofColor: PAL.boothRoof,
  },
  {
    id: 'booth2',
    name: 'Guest Booth #2',
    guestName: 'Your Second Guest',
    desc: 'This guest is a local Austin chef who talked about the intersection of food and community.',
    youtubeId: 'dQw4w9WgXcQ',
    products: [
      { icon: '\u{1F355}', name: 'Secret Recipe Zine', desc: 'Top 10 recipes from the episode' },
      { icon: '\u{1F455}', name: 'Merch T-Shirt', desc: 'Limited edition collab tee' },
    ],
    x: 160, y: 70,
    roofColor: PAL.boothRoof2,
  },
  {
    id: 'booth3',
    name: 'Guest Booth #3',
    guestName: 'Your Third Guest',
    desc: 'A musician and tech creative who blends live coding with live performance. Wild episode!',
    youtubeId: 'dQw4w9WgXcQ',
    products: [
      { icon: '\u{1F3B5}', name: 'Beat Pack Vol. 1', desc: 'Royalty-free beats from the show' },
      { icon: '\u{1F3AE}', name: 'Mini Game Demo', desc: 'Play the game they built on-air' },
    ],
    x: 255, y: 95,
    roofColor: PAL.boothRoof3,
  },
];

// Booth dimensions (base pixels)
const BOOTH_W = 44;
const BOOTH_H = 38;

// ── Player ──
const player = {
  x: 155,
  y: 170,
  w: 10,
  h: 14,
  speed: 1.2,
  dir: 0,    // 0=down, 1=left, 2=right, 3=up
  frame: 0,
  frameTimer: 0,
  moving: false,
};

// ── Input ──
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'e') tryInteract();
  if (e.key === 'Escape') closeModal();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

// ── Click-to-interact ──
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) / SCALE;
  const my = (e.clientY - rect.top) / SCALE;
  for (const b of BOOTHS) {
    if (mx >= b.x && mx <= b.x + BOOTH_W && my >= b.y && my <= b.y + BOOTH_H) {
      openModal(b);
      return;
    }
  }
});

// ── Trees ──
const TREES = [
  { x: 20, y: 60 }, { x: 300, y: 55 }, { x: 140, y: 45 },
  { x: 15, y: 150 }, { x: 305, y: 150 }, { x: 50, y: 200 },
  { x: 270, y: 200 }, { x: 10, y: 220 }, { x: 310, y: 220 },
];

// ── Clouds (parallax) ──
const CLOUDS = [
  { x: 30, y: 15, w: 40 },
  { x: 140, y: 8, w: 50 },
  { x: 250, y: 20, w: 35 },
];

// ── Pond ──
const POND = { x: 130, y: 195, rx: 30, ry: 14 };

// ── Benches ──
const BENCHES = [
  { x: 100, y: 170 },
  { x: 210, y: 175 },
];

// ── Fireflies (retro particles) ──
const FIREFLIES = Array.from({ length: 12 }, () => ({
  x: Math.random() * BASE_W,
  y: 50 + Math.random() * 180,
  phase: Math.random() * Math.PI * 2,
}));

// ── Interaction prompt state ──
let nearBooth = null;
let promptAlpha = 0;

// ── Collision helpers ──
function playerBounds() {
  return { x: player.x - player.w / 2, y: player.y - player.h / 2, w: player.w, h: player.h };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function isWalkable(nx, ny) {
  const pb = { x: nx - player.w / 2, y: ny - player.h / 2, w: player.w, h: player.h };
  // World bounds
  if (pb.x < 4 || pb.x + pb.w > BASE_W - 4 || pb.y < 40 || pb.y + pb.h > BASE_H - 4) return false;
  // Booth collision
  for (const b of BOOTHS) {
    const bb = { x: b.x + 2, y: b.y + 10, w: BOOTH_W - 4, h: BOOTH_H - 10 };
    if (rectsOverlap(pb, bb)) return false;
  }
  // Pond collision
  const dx = (nx - POND.x) / POND.rx;
  const dy = (ny - POND.y) / POND.ry;
  if (dx * dx + dy * dy < 1) return false;
  return true;
}

// ── Update ──
let time = 0;

function update(dt) {
  time += dt;

  // Movement
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) { dx = -1; player.dir = 1; }
  if (keys['arrowright'] || keys['d']) { dx = 1; player.dir = 2; }
  if (keys['arrowup'] || keys['w']) { dy = -1; player.dir = 3; }
  if (keys['arrowdown'] || keys['s']) { dy = 1; player.dir = 0; }

  player.moving = dx !== 0 || dy !== 0;

  if (player.moving) {
    // Normalize diagonal
    const len = Math.sqrt(dx * dx + dy * dy);
    dx = (dx / len) * player.speed;
    dy = (dy / len) * player.speed;

    const nx = player.x + dx;
    const ny = player.y + dy;
    if (isWalkable(nx, player.y)) player.x = nx;
    if (isWalkable(player.x, ny)) player.y = ny;

    player.frameTimer += dt;
    if (player.frameTimer > 0.15) {
      player.frame = (player.frame + 1) % 4;
      player.frameTimer = 0;
    }
  } else {
    player.frame = 0;
  }

  // Proximity check
  nearBooth = null;
  const pb = playerBounds();
  for (const b of BOOTHS) {
    const proximity = { x: b.x - 8, y: b.y - 8, w: BOOTH_W + 16, h: BOOTH_H + 16 };
    if (rectsOverlap(pb, proximity)) {
      nearBooth = b;
      break;
    }
  }
  const targetAlpha = nearBooth ? 1 : 0;
  promptAlpha += (targetAlpha - promptAlpha) * 0.1;
}

// ── Drawing helpers ──
function px(x) { return Math.round(x); }

function fillRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(px(x * SCALE), px(y * SCALE), px(w * SCALE), px(h * SCALE));
}

function drawPixelText(text, x, y, color, size) {
  ctx.fillStyle = color;
  ctx.font = `${size * SCALE}px 'Press Start 2P', monospace`;
  ctx.fillText(text, x * SCALE, y * SCALE);
}

// ── Draw Sky ──
function drawSky() {
  const grad = ctx.createLinearGradient(0, 0, 0, 60 * SCALE);
  grad.addColorStop(0, PAL.sky[0]);
  grad.addColorStop(0.5, PAL.sky[1]);
  grad.addColorStop(1, PAL.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, 60 * SCALE);
}

// ── Draw Clouds ──
function drawClouds() {
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (const c of CLOUDS) {
    const cx = ((c.x + time * 4) % (BASE_W + 60)) - 30;
    ctx.beginPath();
    ctx.arc(cx * SCALE, c.y * SCALE, (c.w / 3) * SCALE, 0, Math.PI * 2);
    ctx.arc((cx + c.w / 4) * SCALE, (c.y - 4) * SCALE, (c.w / 2.5) * SCALE, 0, Math.PI * 2);
    ctx.arc((cx + c.w / 2) * SCALE, c.y * SCALE, (c.w / 3) * SCALE, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Draw Ground ──
function drawGround() {
  // Grass base
  fillRect(0, 50, BASE_W, BASE_H - 50, PAL.grass1);

  // Grass pattern stripes
  for (let row = 50; row < BASE_H; row += 8) {
    fillRect(0, row, BASE_W, 4, PAL.grass2);
  }

  // Main path (horizontal)
  fillRect(0, 155, BASE_W, 18, PAL.path);
  fillRect(0, 154, BASE_W, 1, PAL.pathEdge);
  fillRect(0, 173, BASE_W, 1, PAL.pathEdge);

  // Vertical connector paths to booths
  for (const b of BOOTHS) {
    const px = b.x + BOOTH_W / 2 - 6;
    fillRect(px, b.y + BOOTH_H, 12, 155 - (b.y + BOOTH_H), PAL.path);
    fillRect(px - 1, b.y + BOOTH_H, 1, 155 - (b.y + BOOTH_H), PAL.pathEdge);
    fillRect(px + 12, b.y + BOOTH_H, 1, 155 - (b.y + BOOTH_H), PAL.pathEdge);
  }
}

// ── Draw Pond ──
function drawPond() {
  const wave = Math.sin(time * 2) * 1.5;
  ctx.fillStyle = PAL.water;
  ctx.beginPath();
  ctx.ellipse(POND.x * SCALE, POND.y * SCALE, POND.rx * SCALE, POND.ry * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shimmer
  ctx.fillStyle = PAL.waterLt;
  ctx.beginPath();
  ctx.ellipse((POND.x + wave) * SCALE, (POND.y - 2) * SCALE, (POND.rx * 0.5) * SCALE, (POND.ry * 0.4) * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ── Draw Tree ──
function drawTree(tx, ty) {
  // Shadow
  ctx.fillStyle = PAL.shadow;
  ctx.beginPath();
  ctx.ellipse(tx * SCALE, (ty + 2) * SCALE, 10 * SCALE, 3 * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  fillRect(tx - 2, ty - 18, 4, 20, PAL.treeTrunk);

  // Canopy layers
  ctx.fillStyle = PAL.treeTop;
  ctx.beginPath();
  ctx.arc(tx * SCALE, (ty - 22) * SCALE, 10 * SCALE, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PAL.treeTopLt;
  ctx.beginPath();
  ctx.arc((tx - 2) * SCALE, (ty - 24) * SCALE, 6 * SCALE, 0, Math.PI * 2);
  ctx.fill();
}

// ── Draw Bench ──
function drawBench(bx, by) {
  fillRect(bx, by, 20, 3, PAL.bench);
  fillRect(bx + 1, by + 3, 3, 4, PAL.bench);
  fillRect(bx + 16, by + 3, 3, 4, PAL.bench);
  fillRect(bx, by - 1, 20, 1, '#a0754e');
}

// ── Draw Booth ──
function drawBooth(b) {
  const bx = b.x, by = b.y;
  const isNear = nearBooth === b;
  const glow = isNear ? Math.sin(time * 4) * 0.3 + 0.7 : 0;

  // Shadow
  ctx.fillStyle = PAL.shadow;
  ctx.beginPath();
  ctx.ellipse((bx + BOOTH_W / 2) * SCALE, (by + BOOTH_H + 2) * SCALE, (BOOTH_W / 2 + 2) * SCALE, 4 * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();

  // Booth base / counter
  fillRect(bx, by + 14, BOOTH_W, BOOTH_H - 14, PAL.boothWall);
  fillRect(bx + 2, by + 14, BOOTH_W - 4, 2, PAL.boothAccent); // counter top

  // Back wall
  fillRect(bx + 2, by + 8, BOOTH_W - 4, 8, '#5a3a22');

  // Roof
  fillRect(bx - 3, by + 4, BOOTH_W + 6, 6, b.roofColor);
  fillRect(bx - 1, by + 2, BOOTH_W + 2, 3, b.roofColor);

  // Roof stripe
  fillRect(bx - 3, by + 7, BOOTH_W + 6, 1, 'rgba(255,255,255,0.15)');

  // Booth sign (guest name placeholder)
  fillRect(bx + 4, by + 18, BOOTH_W - 8, 8, '#222');
  ctx.fillStyle = '#e6c86e';
  ctx.font = `${4 * SCALE}px 'Press Start 2P', monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(b.guestName.length > 10 ? b.guestName.substring(0, 10) : b.guestName, (bx + BOOTH_W / 2) * SCALE, (by + 24) * SCALE);
  ctx.textAlign = 'left';

  // Items on counter
  fillRect(bx + 6, by + 28, 4, 6, '#e74c3c');
  fillRect(bx + 14, by + 29, 5, 5, '#3498db');
  fillRect(bx + 24, by + 28, 4, 6, '#2ecc71');
  fillRect(bx + 33, by + 29, 5, 5, '#f39c12');

  // Glow highlight when near
  if (glow > 0) {
    ctx.strokeStyle = `rgba(230,200,110,${glow * 0.6})`;
    ctx.lineWidth = 2 * SCALE;
    ctx.strokeRect((bx - 4) * SCALE, (by + 1) * SCALE, (BOOTH_W + 8) * SCALE, (BOOTH_H + 2) * SCALE);
  }
}

// ── Draw Player ──
function drawPlayer() {
  const px = player.x;
  const py = player.y;
  const bobY = player.moving ? Math.sin(player.frame * Math.PI / 2) * 1 : 0;
  const legOff = player.moving ? Math.sin(player.frame * Math.PI / 2) * 2 : 0;

  // Shadow
  ctx.fillStyle = PAL.shadow;
  ctx.beginPath();
  ctx.ellipse(px * SCALE, (py + 7) * SCALE, 5 * SCALE, 2 * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();

  const dy = -bobY;

  // Legs
  fillRect(px - 3, py + 2 + dy, 2, 5, PAL.playerPants);
  fillRect(px + 1, py + 2 + dy, 2, 5, PAL.playerPants);

  // Shoes
  fillRect(px - 3 + (legOff > 0 ? 1 : 0), py + 6 + dy, 2, 2, PAL.playerShoe);
  fillRect(px + 1 + (legOff < 0 ? -1 : 0), py + 6 + dy, 2, 2, PAL.playerShoe);

  // Body / shirt
  fillRect(px - 4, py - 4 + dy, 8, 7, PAL.playerShirt);

  // Arms
  const armSwing = player.moving ? Math.sin(player.frame * Math.PI / 2) * 1.5 : 0;
  fillRect(px - 5, py - 3 + dy + armSwing, 2, 5, PAL.playerSkin);
  fillRect(px + 3, py - 3 + dy - armSwing, 2, 5, PAL.playerSkin);

  // Head
  fillRect(px - 3, py - 9 + dy, 6, 6, PAL.playerSkin);

  // Hair
  fillRect(px - 3, py - 10 + dy, 6, 3, PAL.playerHair);
  if (player.dir === 1) fillRect(px + 2, py - 9 + dy, 1, 4, PAL.playerHair);
  if (player.dir === 2) fillRect(px - 3, py - 9 + dy, 1, 4, PAL.playerHair);

  // Eyes
  if (player.dir !== 3) {
    const eyeOff = player.dir === 1 ? -1 : player.dir === 2 ? 1 : 0;
    fillRect(px - 1 + eyeOff, py - 7 + dy, 1, 1, '#333');
    fillRect(px + 1 + eyeOff, py - 7 + dy, 1, 1, '#333');
  }
}

// ── Draw Fireflies ──
function drawFireflies() {
  for (const f of FIREFLIES) {
    const alpha = Math.sin(time * 1.5 + f.phase) * 0.4 + 0.4;
    const fx = f.x + Math.sin(time * 0.7 + f.phase) * 8;
    const fy = f.y + Math.cos(time * 0.5 + f.phase * 1.3) * 5;
    ctx.fillStyle = `rgba(230,220,110,${alpha})`;
    ctx.beginPath();
    ctx.arc(fx * SCALE, fy * SCALE, 1.5 * SCALE, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Draw Interaction Prompt ──
function drawPrompt() {
  if (promptAlpha < 0.05) return;
  ctx.globalAlpha = promptAlpha;
  const tx = player.x;
  const ty = player.y - 20;
  fillRect(tx - 18, ty - 4, 36, 10, 'rgba(0,0,0,0.7)');
  ctx.fillStyle = '#e6c86e';
  ctx.font = `${5 * SCALE}px 'Press Start 2P', monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('Press E', tx * SCALE, (ty + 3) * SCALE);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

// ── Draw Austin sign ──
function drawSign() {
  fillRect(145, 45, 30, 8, PAL.sign);
  fillRect(147, 53, 2, 6, PAL.treeTrunk);
  fillRect(171, 53, 2, 6, PAL.treeTrunk);
  ctx.fillStyle = '#fff';
  ctx.font = `${4 * SCALE}px 'Press Start 2P', monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('AUSTIN', 160 * SCALE, 51 * SCALE);
  ctx.textAlign = 'left';
}

// ── Sorted render (Y-sort for depth) ──
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawSky();
  drawClouds();
  drawGround();
  drawSign();
  drawPond();

  // Collect renderable items for y-sort
  const items = [];

  for (const b of BENCHES) items.push({ y: b.y + 4, draw: () => drawBench(b.x, b.y) });
  for (const t of TREES) items.push({ y: t.y, draw: () => drawTree(t.x, t.y) });
  for (const b of BOOTHS) items.push({ y: b.y + BOOTH_H, draw: () => drawBooth(b) });
  items.push({ y: player.y + 7, draw: drawPlayer });

  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  drawFireflies();
  drawPrompt();
}

// ── Modal ──
function openModal(booth) {
  document.getElementById('modal-title').textContent = booth.name + ' — ' + booth.guestName;
  document.getElementById('modal-desc').textContent = booth.desc;
  document.getElementById('modal-video').innerHTML =
    `<iframe src="https://www.youtube.com/embed/${booth.youtubeId}" title="Podcast Episode" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;

  const prodContainer = document.getElementById('modal-products');
  prodContainer.innerHTML = '';
  for (const p of booth.products) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <div class="product-icon">${p.icon}</div>
      <div class="product-name">${p.name}</div>
      <div class="product-desc">${p.desc}</div>
    `;
    prodContainer.appendChild(card);
  }

  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.getElementById('modal-video').innerHTML = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

function tryInteract() {
  if (nearBooth) openModal(nearBooth);
}

// ── Game Loop ──
let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (document.getElementById('modal-overlay').classList.contains('hidden')) {
    update(dt);
  }
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
