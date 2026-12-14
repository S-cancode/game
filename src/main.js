import { createEngine, THREE } from './engine.js';
import { createUI } from './ui.js';
import { createPlayer } from './player.js';
import { buildHub, roomPlacement } from './hub.js';
import { buildRoomShell, ROOM_W, ROOM_D } from './rooms/common.js';
import { ROOMS } from './content.js';
import { buildBrain } from './rooms/brain.js';
import { buildContext } from './rooms/context.js';
import { buildPrompt } from './rooms/prompt.js';
import { buildAgent } from './rooms/agent.js';
import { buildSkills } from './rooms/skills.js';
import { buildTeam } from './rooms/team.js';
import { buildFactory } from './rooms/factory.js';
import { buildLibrary } from './rooms/library.js';
import { buildModels } from './rooms/models.js';
import { buildMarket } from './rooms/market.js';
import { buildSafety } from './rooms/safety.js';
import { buildStudio } from './rooms/studio.js';
import { celebrate } from './celebrate.js';
import { VIDEOS, ROOM_TIPS } from './videos.js';

const BUILDERS = {
  brain: buildBrain, context: buildContext, prompt: buildPrompt, agent: buildAgent,
  skills: buildSkills, team: buildTeam, factory: buildFactory, library: buildLibrary,
  models: buildModels, market: buildMarket, safety: buildSafety, studio: buildStudio,
};

const engine = createEngine(document.getElementById('c'));
const ui = createUI();
const player = createPlayer(engine, ui);
ui.player = player;
window.__game = { engine, ui, player }; // handy for debugging in the console

buildHub(engine, ui, ROOMS);

const placed = [];
ROOMS.forEach((def, i) => {
  const { origin, yaw } = roomPlacement(i, ROOMS.length);
  const ctx = buildRoomShell(engine, ui, def, origin, yaw);
  try {
    BUILDERS[def.id]?.(ctx);
  } catch (err) {
    console.error('Room build failed', def.id, err);
  }
  // Each room: three lesson boards on the side walls + quiz kiosk near the door
  const L = def.lessons;
  const hw = ROOM_W / 2 - 0.26, hd = ROOM_D / 2;
  if (!ctx.customBoards) {
    ctx.board(L[0].id, L[0], -hw, 2.2, -hd + 4.2, Math.PI / 2);
    ctx.board(L[1].id, L[1], -hw, 2.2, -hd + 8.2, Math.PI / 2);
    ctx.board(L[2].id, L[2], hw, 2.2, -hd + 4.2, -Math.PI / 2);
  }
  ctx.quiz(def.quiz, hw - 1.4, -hd + 8.6, -Math.PI / 2);
  // the videos this room was built from
  const vids = VIDEOS.filter(v => v.room === def.id);
  const also = VIDEOS.filter(v => v.room !== def.id && v.rooms.includes(def.id));
  ctx.board('videos', {
    title: `📺 ${vids.length + also.length} videos behind this room`,
    short: `Nate Herk's videos that teach ${def.subtitle.toLowerCase()}. Press E to see the list.`,
    body: [`These are the videos from Nate Herk's last 100 uploads that this room's lessons came from. Watch them with a grown-up to learn even more!`],
    list: [
      { heading: 'Mostly about this room', items: vids.map(v => v.title) },
      ...(also.length ? [{ heading: 'Also touches on it', items: also.map(v => v.title) }] : []),
    ],
  }, -hw, 2.2, -hd + 12.2, Math.PI / 2);
  // extra concepts pulled straight from the videos' analysis
  const tips = ROOM_TIPS[def.id] || [];
  if (tips.length) {
    ctx.board('tips', {
      title: '💡 More from the videos',
      short: `${tips.length} extra ideas from Nate's videos about ${def.subtitle.toLowerCase()}.`,
      body: ['Here are more ideas from the videos, explained simply:'],
      list: tips.map(t => ({ heading: t.name, items: [t.text, `📺 ${t.video}`] })),
    }, -hw, 2.2, -hd + 16.2, Math.PI / 2);
  }
  // experiment instructions board
  ctx.board('howto', { title: '🧪 Experiment', short: def.experiment, body: [def.experiment, ...(def.experimentMore || [])] }, hw, 2.2, -hd + 12.6, -Math.PI / 2, 3.0, 1.9);
  placed.push({ def, ctx, origin, yaw });
  def.boardCount = ctx.boardIds.length;
});
ui.registerRooms(ROOMS.map(r => ({ id: r.id, name: r.name, subtitle: r.subtitle, color: r.color, icon: r.icon, boardCount: r.boardCount })));

// teleport + room detection
const spawn = () => player.teleport(new THREE.Vector3(0, 0.2, 15), 0);
const goTo = (id) => {
  if (id === 'hub') return spawn();
  const p = placed.find(p => p.def.id === id);
  const pos = p.ctx.f.toWorld(0, 0.2, -ROOM_D / 2 + 2.5);
  // face into the room (+z local)
  player.teleport(pos, p.yaw + Math.PI);
};
ui.setTeleport(goTo);
window.__game.go = goTo;
window.__game.placed = placed;
// test helpers
window.__game.press = (label) => {
  const m = engine.interactables.find(o => o.userData.label && o.userData.label.startsWith(label));
  if (!m) return 'notfound';
  m.userData.interact();
  return 'pressed ' + m.userData.label;
};
window.__game.state = () => ({ toast: document.getElementById('toast').textContent, stars: document.getElementById('star-count').textContent });
window.__game.start = () => { document.getElementById('voice-toggle').checked = false; document.getElementById('play-btn').click(); };
window.__game.goLocal = (id, x, z, lookYaw = 0) => {
  const p = placed.find(p => p.def.id === id);
  player.teleport(p.ctx.f.toWorld(x, 0.2, z), p.yaw + Math.PI + lookYaw);
};
spawn();

let currentRoom = null;
function detectRoom() {
  const pos = player.body.position;
  let found = null;
  for (const p of placed) {
    const l = p.ctx.f.toLocal(new THREE.Vector3(pos.x, 0, pos.z));
    if (Math.abs(l.x) < ROOM_W / 2 && Math.abs(l.z) < ROOM_D / 2) { found = p.def; break; }
  }
  if (found !== currentRoom) {
    currentRoom = found;
    if (found) ui.roomToast(found);
  }
}

ui.setResume(() => { if (player.enabled) player.lock(); });
ui.onAllComplete = () => celebrate(engine, ui);
ui.startScreen(() => {
  player.enabled = true;
  player.lock();
  ui.toast('Tip: walk up to Byte the robot or the glowing AI Core and press E', false, 5000);
});

// ---------------------------------------------------------------- main loop
const clock = new THREE.Clock();
const FIXED = 1 / 120;
let acc = 0, roomTimer = 0;
// Cannon treats a sleeping body as immovable on the first impact, so fast movers wake
// anything just ahead of them before the step (stacks topple instead of acting like walls).
function wakeAhead() {
  const bodies = engine.world.bodies;
  for (const fast of bodies) {
    if (fast.type !== 1 || fast.sleepState !== 0) continue;
    const v2 = fast.velocity.lengthSquared();
    if (v2 < 1) continue;
    const reach = (fast.boundingRadius || 0.5) + Math.sqrt(v2) * 0.06 + 0.1;
    for (const b of bodies) {
      if (b === fast || b.type !== 1 || b.sleepState !== 2) continue;
      const r = reach + (b.boundingRadius || 0.5);
      if (fast.position.distanceSquared(b.position) < r * r) b.wakeUp();
    }
  }
}
function tick(dt) {
  engine.time += dt;
  acc += dt;
  while (acc >= FIXED) {
    wakeAhead();
    engine.world.step(FIXED);
    acc -= FIXED;
  }
  for (const s of engine.synced) {
    s.mesh.position.copy(s.body.position);
    s.mesh.quaternion.copy(s.body.quaternion);
  }
  player.update(dt);
  for (const u of engine.updaters) u(dt, engine.time);
  engine.followShadow(player.body.position);
  roomTimer -= dt;
  if (roomTimer <= 0) { detectRoom(); roomTimer = 0.25; }
}
function frame() {
  tick(Math.min(clock.getDelta(), 0.05));
  engine.renderer.render(engine.scene, engine.camera);
  if (!FORCE_TICK) requestAnimationFrame(frame);
}
// Debug: advance the simulation deterministically (used by automated tests)
window.__game.advance = (seconds, render = true) => {
  for (let t = 0; t < seconds; t += 1 / 60) tick(1 / 60);
  clock.getDelta();
  if (render) engine.renderer.render(engine.scene, engine.camera);
};
// ?tick drives the loop with a timer (for automated testing in hidden tabs)
const FORCE_TICK = new URLSearchParams(location.search).has('tick');
if (FORCE_TICK) setInterval(frame, 16);
else requestAnimationFrame(frame);
