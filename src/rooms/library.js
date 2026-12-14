// Room 8 — Second Brain Library: bring the right notebook to the AI librarian; a knowledge graph floats above.
import { THREE, CANNON, mat, woodTexture } from '../engine.js';
import { makeRobot, labelSprite } from './common.js';

function bookCoverTex(emoji, title, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 256, 360);
  g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, 0, 24, 360);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '110px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
  g.fillText(emoji, 140, 130);
  g.fillStyle = '#fff'; g.font = '900 36px Nunito, system-ui';
  const words = title.split(' ');
  words.forEach((w, i) => g.fillText(w, 140, 250 + i * 40));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildLibrary(ctx) {
  const { f, engine, ui, def } = ctx;
  const BOOKS = [
    { id: 'pets', emoji: '🐶', title: 'Pet notes', color: '#e0483e' },
    { id: 'recipes', emoji: '🍕', title: 'My recipes', color: '#f2a100' },
    { id: 'space', emoji: '🪐', title: 'Space notes', color: '#7c4dff' },
    { id: 'sports', emoji: '⚽', title: 'Sports diary', color: '#1fa463' },
    { id: 'rules', emoji: '📜', title: 'Rule book', color: '#2f7bf6' },
  ];
  const QUESTIONS = [
    { q: 'When is Rex\'s next vet visit?', book: 'pets', a: 'Rex sees the vet on Tuesday at 4pm. Don\'t forget his treats! 🐶' },
    { q: 'How do I make my pizza dough?', book: 'recipes', a: 'Flour, water, yeast and a pinch of salt. Let it rise for 2 hours! 🍕' },
    { q: 'Which planet has the biggest storm?', book: 'space', a: 'Jupiter! Its Great Red Spot is a storm bigger than Earth. 🪐' },
    { q: 'What time is football practice?', book: 'sports', a: 'Saturdays at 10am. Bring your shin pads! ⚽' },
    { q: 'How do you like your reports written?', book: 'rules', a: 'Short, friendly, with bullet points and one emoji. (From your rule book!) 📜' },
  ];

  // shelves on the back wall
  const wood = mat(0xffffff, { map: woodTexture('#7a5230'), rough: 0.7 });
  const SX = 6.4, SZ = 10.35;
  f.box(0, 1.6, SZ + 0.2, SX * 2, 3.2, 0.1, wood, { collide: false });
  for (const y of [0.1, 0.85, 1.6, 2.35, 3.1]) f.box(0, y, SZ - 0.05, SX * 2, 0.06, 0.55, wood);
  for (const x of [-SX, -SX / 3, SX / 3, SX]) f.box(x, 1.6, SZ - 0.05, 0.08, 3.2, 0.55, wood);
  // filler books (instanced)
  const fillerGeo = new THREE.BoxGeometry(0.1, 0.5, 0.4);
  const filler = new THREE.InstancedMesh(fillerGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), 300);
  let n = 0;
  const m4 = new THREE.Matrix4();
  const hues = [0.0, 0.08, 0.13, 0.33, 0.55, 0.62, 0.75, 0.95];
  for (const y of [0.13, 0.88, 1.63, 2.38]) {
    for (let x = -SX + 0.15; x < SX - 0.1 && n < 300; x += 0.105 + Math.random() * 0.02) {
      if (Math.abs(x - -SX / 3) < 0.1 || Math.abs(x - SX / 3) < 0.1) continue;
      // leave gaps for topic books
      if ((y === 0.88 || y === 1.63) && Math.abs(x) < 3.6 && Math.abs(x) > 0.2) { if (Math.random() < 0.55) continue; }
      const h = 0.36 + Math.random() * 0.2;
      const p = new THREE.Vector3(x, y + 0.03 + h / 2, SZ - 0.05);
      const wp = p; // local coords inside group
      m4.compose(wp, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (Math.random() - 0.5) * 0.08)), new THREE.Vector3(1, h / 0.5, 1));
      filler.setMatrixAt(n, m4);
      filler.setColorAt(n, new THREE.Color().setHSL(hues[Math.floor(Math.random() * hues.length)], 0.45, 0.35 + Math.random() * 0.15));
      n++;
    }
  }
  filler.count = n;
  filler.castShadow = true;
  f.group.add(filler);

  // topic books: grabbable, standing on a display table so they're easy to find
  ctx.table(-5.6, 5.2, 1.3, 4.6, 0.9);
  const bl = labelSprite('📚 Your notebooks', { scale: 0.85 });
  bl.position.set(-5.6, 2.2, 5.2);
  f.group.add(bl);
  const bookShape = new CANNON.Box(new CANNON.Vec3(0.2, 0.28, 0.06));
  const books = BOOKS.map((b, i) => {
    const cover = bookCoverTex(b.emoji, b.title, b.color);
    const side = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.8 });
    const spine = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.6 });
    const coverM = new THREE.MeshStandardMaterial({ map: cover, roughness: 0.6 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.12), [side, spine, side, side, coverM, coverM]);
    const o = ctx.grabbable(mesh, bookShape, 0.5, -5.6, 0.9 + 0.3, 3.3 + i * 0.95, `Grab ${b.emoji} ${b.title}`, { rot: new THREE.Euler(0, Math.PI / 2, 0) });
    o.book = b;
    return o;
  });

  // reading desk + librarian robot
  const DZ = 4.4;
  const deskM = mat(0xffffff, { map: woodTexture('#8a5a33'), rough: 0.6 });
  f.box(0, 0.45, DZ, 2.6, 0.9, 1.0, deskM);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshStandardMaterial({ color: 0x1fa463, emissive: 0x1fa463, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }));
  pad.rotation.x = -Math.PI / 2;
  f.add(pad, 0, 0.91, DZ);
  const pl = labelSprite('📖 Put the notebook here', { bg: 'rgba(31,164,99,.95)', scale: 0.7 });
  pl.position.set(0, 1.35, DZ - 0.4);
  f.group.add(pl);
  const robot = makeRobot(def.color, 1.1);
  f.add(robot, 0, 0, DZ + 1.1);
  robot.rotation.y = Math.PI;
  const glasses = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 16), mat(0x1d2330));
  const glasses2 = glasses.clone();
  glasses.position.set(-0.09, 1.38, 0.3); glasses2.position.set(0.09, 1.38, 0.3);
  robot.add(glasses, glasses2);
  const rb = new CANNON.Body({ mass: 0 });
  rb.addShape(new CANNON.Cylinder(0.45, 0.45, 2.0, 10));
  const rp = f.toWorld(0, 1.0, DZ + 1.1); rb.position.set(rp.x, rp.y, rp.z);
  engine.world.addBody(rb);

  // knowledge graph floating above
  const graph = new THREE.Group();
  const nodes = {
    me: { p: new THREE.Vector3(0, 0, 0), label: '🙂 Me', color: 0xffffff },
    pets: { p: new THREE.Vector3(-1.4, 0.5, 0.3), label: '🐶 Pets', color: 0xe0483e },
    recipes: { p: new THREE.Vector3(1.3, 0.6, -0.2), label: '🍕 Recipes', color: 0xf2a100 },
    space: { p: new THREE.Vector3(-1.0, -0.6, -0.5), label: '🪐 Space', color: 0x7c4dff },
    sports: { p: new THREE.Vector3(1.2, -0.5, 0.4), label: '⚽ Sports', color: 0x1fa463 },
    rules: { p: new THREE.Vector3(0.1, 1.0, 0.5), label: '📜 Rules', color: 0x2f7bf6 },
    party: { p: new THREE.Vector3(0.2, 0.2, -1.1), label: '🎉 Party plan', color: 0xff7a3d },
    school: { p: new THREE.Vector3(-0.3, -1.0, 0.6), label: '🏫 School', color: 0x00a7c4 },
  };
  const links = [['me', 'pets'], ['me', 'recipes'], ['me', 'space'], ['me', 'sports'], ['me', 'rules'], ['recipes', 'party'], ['pets', 'party'], ['space', 'school'], ['sports', 'school']];
  for (const [k, nd] of Object.entries(nodes)) {
    nd.mat = new THREE.MeshStandardMaterial({ color: nd.color, emissive: nd.color, emissiveIntensity: 0.25, roughness: 0.3 });
    const s = new THREE.Mesh(new THREE.SphereGeometry(k === 'me' ? 0.2 : 0.14, 20, 14), nd.mat);
    s.position.copy(nd.p);
    graph.add(s);
    const l = labelSprite(nd.label, { scale: 0.5 });
    l.position.copy(nd.p).add(new THREE.Vector3(0, 0.26, 0));
    graph.add(l);
  }
  const pts = [];
  for (const [a, b] of links) pts.push(nodes[a].p, nodes[b].p);
  graph.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8a6a4a, transparent: true, opacity: 0.7 })));
  graph.position.set(3.8, 2.6, 6.8);
  f.group.add(graph);
  const gl = labelSprite('🕸️ Knowledge graph: linked notes', { scale: 0.75 });
  gl.position.set(3.8, 4.3, 6.8);
  f.group.add(gl);

  // screen
  const scr = ctx.screen(3.0, 1.9, 3.6, 1.7, DZ - 0.2, Math.PI);
  let qi = -1, answer = 'Press "Ask a question" and I\'ll try to answer.', correct = new Set();
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'left';
      g.fillStyle = '#ffd98a'; g.font = '800 32px Nunito, system-ui';
      g.fillText('❓ Question:', 28, 52);
      g.fillStyle = '#fff'; g.font = '700 30px Nunito, system-ui';
      wrap(g, qi >= 0 ? QUESTIONS[qi].q : '(none yet)', 28, 96, w - 56, 38);
      g.fillStyle = '#9fe8ff'; g.font = '800 30px Nunito, system-ui';
      g.fillText('🤖 Librarian:', 28, 220);
      g.fillStyle = '#fff'; g.font = '600 28px Nunito, system-ui';
      wrap(g, answer, 28, 262, w - 56, 36);
      g.fillStyle = '#6fe3a1'; g.font = '800 24px Nunito, system-ui';
      g.fillText(`Answered with notes: ${correct.size}/3`, 28, h - 22);
    });
  }
  function wrap(g, text, x, y, maxW, lh) {
    let line = '';
    for (const wd of text.split(' ')) {
      if (g.measureText(line + wd).width > maxW) { g.fillText(line, x, y); line = ''; y += lh; }
      line += wd + ' ';
    }
    g.fillText(line, x, y);
  }
  draw();

  ctx.button('Ask a question ❓', -1.6, DZ - 2.0, () => {
    qi = (qi + 1) % QUESTIONS.length;
    answer = 'Hmm… without my notes I can only guess! 🤔 Bring me the right notebook.';
    ui.toast(`Question: ${QUESTIONS[qi].q}`);
    draw();
  }, { color: def.color });

  let cool = 0, highlight = null, hlT = 0;
  engine.onUpdate((dt, t) => {
    graph.rotation.y += dt * 0.25;
    if (highlight) {
      hlT -= dt;
      highlight.mat.emissiveIntensity = 0.8 + Math.sin(t * 10) * 0.4;
      if (hlT <= 0) { highlight.mat.emissiveIntensity = 0.25; highlight = null; }
    }
    cool -= dt;
    if (cool > 0) return;
    const heldBody = ui.player?.held?.body;
    for (const o of books) {
      if (o.body === heldBody) continue;
      const l = f.toLocal(new THREE.Vector3().copy(o.body.position));
      if (Math.abs(l.x) < 1.3 && Math.abs(l.z - DZ) < 0.55 && l.y > 0.85 && l.y < 1.6) {
        cool = 2.5;
        if (qi < 0) {
          answer = `That's my ${o.book.title}. Ask me a question first!`;
        } else if (o.book.id === QUESTIONS[qi].book) {
          answer = `Found it in "${o.book.title}": ${QUESTIONS[qi].a}`;
          correct.add(qi);
          highlight = nodes[o.book.id]; hlT = 3;
          ui.toast('The right notes = the right answer!', true);
          if (correct.size >= 3) ui.award(def.id, 'exp');
        } else {
          answer = `"${o.book.title}" doesn't have that answer. Try another notebook!`;
        }
        draw();
        setTimeout(() => { const h = o.body.userData.home; o.body.position.copy(h.p); o.body.quaternion.copy(h.q); o.body.velocity.setZero(); o.body.angularVelocity.setZero(); }, 2000);
        break;
      }
    }
  });
}
