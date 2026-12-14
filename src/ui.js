// HTML overlays: lesson cards, quizzes, map, toasts, stars & saved progress, read-aloud.
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);

function load() {
  try { return JSON.parse(localStorage.getItem('ai-academy-progress') || '{}'); } catch { return {}; }
}
function save(p) {
  try { localStorage.setItem('ai-academy-progress', JSON.stringify(p)); } catch { /* storage unavailable */ }
}

export function createUI() {
  const progress = load(); // roomId -> {boards: [ids], exp: bool, quiz: bool}
  let rooms = [];          // [{id, name, subtitle, color, boardCount}]
  let openModal = null;    // 'card' | 'quiz' | 'map' | 'pause' | 'start'
  let voice = true;
  let onResume = () => {};
  let teleportFn = () => {};
  let toastTimer = 0, roomToastTimer = 0;

  const ui = {
    player: null,
    modalOpen: () => openModal !== null,
    onLockChange(locked) {
      if (!locked && openModal === null && ui.player?.enabled) showPause();
    },
    setPrompt(html) {
      const el = $('prompt');
      if (!html) { el.hidden = true; return; }
      if (el.innerHTML !== html) el.innerHTML = html;
      el.hidden = false;
    },
    setCrosshair(on) { $('crosshair').classList.toggle('active', on); },
    registerRooms(list) { rooms = list; updateStars(); buildMap(); },
    setTeleport(fn) { teleportFn = fn; },
    setResume(fn) { onResume = fn; },
    get voice() { return voice; },

    toast(msg, win = false, ms = 3200) {
      const el = $('toast');
      el.textContent = msg;
      el.classList.toggle('win', win);
      el.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => (el.hidden = true), ms);
    },
    roomToast(room) {
      const el = $('room-toast');
      const s = roomStars(room.id);
      el.innerHTML = `<div class="t">${room.name}</div><div class="s">${room.subtitle}</div><div class="rs">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</div>`;
      el.hidden = false;
      clearTimeout(roomToastTimer);
      roomToastTimer = setTimeout(() => (el.hidden = true), 3500);
    },

    /** Show a lesson card. lesson = {title, body:[...paragraphs], analogy, tip, source} */
    showCard(roomId, boardId, lesson, kicker) {
      $('card-kicker').textContent = kicker || 'Lesson';
      $('card-title').textContent = lesson.title;
      const body = $('card-body');
      body.innerHTML = '';
      for (const p of lesson.body) { const el = document.createElement('p'); el.textContent = p; body.appendChild(el); }
      if (lesson.list) {
        for (const group of lesson.list) {
          if (group.heading) { const h = document.createElement('h3'); h.textContent = group.heading; h.className = 'list-h'; body.appendChild(h); }
          const ul = document.createElement('ul');
          ul.className = 'vid-list';
          for (const item of group.items) { const li = document.createElement('li'); li.textContent = item; ul.appendChild(li); }
          body.appendChild(ul);
        }
      }
      if (lesson.analogy) { const el = document.createElement('p'); el.className = 'analogy'; el.textContent = '🧠 Think of it like this: ' + lesson.analogy; body.appendChild(el); }
      if (lesson.tip) { const el = document.createElement('p'); el.className = 'tip'; el.textContent = '💡 Pro tip: ' + lesson.tip; body.appendChild(el); }
      if (lesson.source) { const el = document.createElement('p'); el.className = 'src'; el.textContent = '📺 From: ' + lesson.source; body.appendChild(el); }
      open('card');
      if (voice) speak(lessonSpeech(lesson));
      $('card-speak').onclick = () => speak(lessonSpeech(lesson));
      if (roomId && boardId) markBoard(roomId, boardId);
    },

    /** Quiz: questions = [{q, options:[...], answer: index, why}] */
    showQuiz(roomId, roomName, questions) {
      let i = 0, correct = 0;
      $('quiz-kicker').textContent = `${roomName} · Quiz`;
      const render = () => {
        const Q = questions[i];
        $('quiz-q').textContent = `${i + 1}/${questions.length}: ${Q.q}`;
        $('quiz-feedback').textContent = '';
        const box = $('quiz-options');
        box.innerHTML = '';
        let answered = false;
        Q.options.forEach((opt, k) => {
          const b = document.createElement('button');
          b.className = 'opt';
          b.textContent = opt;
          b.onclick = () => {
            if (answered) return;
            answered = true;
            const right = k === Q.answer;
            if (right) correct++;
            b.classList.add(right ? 'right' : 'wrong');
            if (right) sfx.click(); else sfx.buzz();
            box.children[Q.answer].classList.add('right');
            $('quiz-feedback').textContent = (right ? '✅ Yes! ' : '❌ Not quite. ') + (Q.why || '');
            if (voice) speak((right ? 'Yes! ' : 'Not quite. ') + (Q.why || ''));
            setTimeout(() => {
              i++;
              if (i < questions.length) render();
              else finish();
            }, 2600);
          };
          box.appendChild(b);
        });
      };
      const finish = () => {
        const pass = correct >= Math.ceil(questions.length * 0.67);
        $('quiz-q').textContent = pass ? `You got ${correct}/${questions.length}! Star earned ⭐` : `You got ${correct}/${questions.length}. Read the boards and try again!`;
        $('quiz-options').innerHTML = '';
        $('quiz-feedback').textContent = '';
        if (pass) ui.award(roomId, 'quiz');
      };
      render();
      open('quiz');
    },

    award(roomId, kind) {
      const p = progress[roomId] || (progress[roomId] = { boards: [], exp: false, quiz: false });
      if (p[kind]) return;
      p[kind] = true;
      save(progress);
      updateStars(true);
      sfx.chime();
      ui.toast(kind === 'exp' ? '⭐ Experiment complete! Star earned!' : '⭐ Quiz passed! Star earned!', true);
      checkAll();
    },
    hasAward(roomId, kind) { return !!progress[roomId]?.[kind]; },
    roomStars,
    totalStars,
    onAllComplete: null,

    startScreen(onPlay) {
      openModal = 'start';
      $('play-btn').onclick = () => {
        voice = $('voice-toggle').checked;
        sfx.unlock();
        $('start').hidden = true;
        openModal = null;
        $('hud').hidden = false;
        onPlay();
      };
    },
    closeAll() { closeModal(); },
    toggleMap() { if (openModal === 'map') closeModal(); else if (!openModal) { buildMap(); open('map'); } },
  };

  function lessonSpeech(l) { return [l.title, ...l.body, l.analogy ? 'Think of it like this: ' + l.analogy : '', l.tip ? 'Pro tip: ' + l.tip : ''].join('. '); }

  function speak(text) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0; u.pitch = 1.05;
      const vs = speechSynthesis.getVoices();
      const pick = vs.find(v => /Samantha|Google UK English Female|Karen|Daniel/.test(v.name)) || vs.find(v => v.lang?.startsWith('en'));
      if (pick) u.voice = pick;
      speechSynthesis.speak(u);
    } catch { /* speech unavailable */ }
  }

  function open(which) {
    openModal = which;
    $(which).hidden = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function closeModal() {
    if (!openModal) return;
    if (openModal !== 'start') $(openModal).hidden = true;
    openModal = null;
    try { speechSynthesis.cancel(); } catch { /* ignore */ }
    onResume();
  }
  function showPause() {
    $('pause-progress').textContent = `You have ${totalStars()} of ${rooms.length * 3} stars. Keep going!`;
    open('pause');
  }

  function markBoard(roomId, boardId) {
    const p = progress[roomId] || (progress[roomId] = { boards: [], exp: false, quiz: false });
    if (!p.boards.includes(boardId)) {
      p.boards.push(boardId);
      save(progress);
      const room = rooms.find(r => r.id === roomId);
      if (room && p.boards.length === room.boardCount) {
        updateStars(true);
        setTimeout(() => { ui.toast('⭐ You read every board in this room! Star earned!', true); sfx.chime(); }, 400);
        checkAll();
      }
    }
  }
  function roomStars(id) {
    const p = progress[id];
    const room = rooms.find(r => r.id === id);
    if (!p || !room) return 0;
    return (p.boards.length >= room.boardCount ? 1 : 0) + (p.exp ? 1 : 0) + (p.quiz ? 1 : 0);
  }
  function totalStars() { return rooms.reduce((s, r) => s + roomStars(r.id), 0); }
  function updateStars(bump) {
    $('star-count').textContent = totalStars();
    $('star-total').textContent = rooms.length * 3;
    if (bump) { const el = $('stars'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function checkAll() {
    if (rooms.length && totalStars() === rooms.length * 3) ui.onAllComplete?.();
  }
  function buildMap() {
    const grid = $('map-grid');
    grid.innerHTML = '';
    const hub = document.createElement('button');
    hub.className = 'map-room';
    hub.style.background = '#3d4658';
    hub.innerHTML = `<span>🏛️ Central Hub</span><small>Start here · history of AI</small>`;
    hub.onclick = () => { closeModal(); teleportFn('hub'); };
    grid.appendChild(hub);
    for (const r of rooms) {
      const b = document.createElement('button');
      b.className = 'map-room';
      b.style.background = r.color;
      const s = roomStars(r.id);
      b.innerHTML = `<span>${r.icon} ${r.name}</span><small>${r.subtitle}</small><span class="st">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</span>`;
      b.onclick = () => { closeModal(); teleportFn(r.id); };
      grid.appendChild(b);
    }
  }

  $('card-close').onclick = closeModal;
  $('quiz-close').onclick = closeModal;
  $('map-close').onclick = closeModal;
  $('resume-btn').onclick = closeModal;
  $('reset-btn').onclick = () => {
    for (const k of Object.keys(progress)) delete progress[k];
    save(progress);
    updateStars();
    $('pause-progress').textContent = 'Stars reset. Fresh start!';
  };
  window.addEventListener('keydown', (e) => {
    if (openModal === 'card' && (e.code === 'KeyE' || e.code === 'Enter')) { e.stopImmediatePropagation(); closeModal(); return; }
    if (openModal === 'quiz' && e.code === 'Escape') closeModal();
    if (e.code === 'KeyM' && ui.player?.enabled && (openModal === null || openModal === 'map')) { e.stopImmediatePropagation(); ui.toggleMap(); }
    if (e.code === 'KeyH' && openModal === null && ui.player?.enabled) {
      ui.showCard(null, null, {
        title: 'How to play',
        body: ['Walk with W A S D and look around with the mouse. Hold Shift to run and press Space to jump.',
          'Look at a glowing board and press E to read it. Look at a button and press E to press it. Look at an object and press E to pick it up, then click to throw it or press E again to drop it.',
          'Every room has three stars: read all the boards, finish the experiment, and pass the quiz at the quiz terminal. Press M any time to see the map and teleport.'],
      }, 'Help');
    }
  }, true);

  return ui;
}
