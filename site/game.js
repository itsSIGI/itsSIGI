'use strict';
(function () {
  const rotate = (m) => ((m << 1) & 15) | (m >> 3);
  const dirs = [
    [-4, 1, 4],
    [1, 2, 8],
    [4, 4, 1],
    [-1, 8, 2],
  ];

  function reachable(masks) {
    const seen = new Set();
    if (!(masks[0] & 8)) return seen;
    const queue = [0];
    seen.add(0);
    while (queue.length) {
      const i = queue.shift();
      for (const [d, bit, op] of dirs) {
        const j = i + d;
        if (j < 0 || j > 15 || (d === 1 && i % 4 === 3) || (d === -1 && i % 4 === 0)) continue;
        if (masks[i] & bit && masks[j] & op && !seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
      }
    }
    return seen;
  }

  const path = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15];

  function solution() {
    const masks = Array(16).fill(5);
    for (let p = 0; p < path.length; p++) {
      const i = path[p];
      let m = p === 0 ? 8 : 0;
      if (p === path.length - 1) m |= 2;
      for (const j of [path[p - 1], path[p + 1]]) {
        if (j !== undefined) {
          const d = j - i;
          m |= d === 1 ? 2 : d === -1 ? 8 : d === 4 ? 4 : 1;
        }
      }
      masks[i] = m;
    }
    return masks;
  }

  function solved(m) {
    return reachable(m).has(15) && !!(m[15] & 2);
  }

  function puzzle() {
    const m = solution().map((mask) => {
      let cur = mask;
      for (let r = Math.floor(Math.random() * 4); r > 0; r--) cur = rotate(cur);
      return cur;
    });
    if (solved(m)) m[0] = rotate(m[0]);
    return m;
  }

  const api = { rotate, reachable, solution, solved, puzzle };
  if (typeof module !== 'undefined') {
    module.exports = api;
    return;
  }
  window.SigiGame = api;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // -------------------------------------------------------------------------
  // 1. Ambient Twinkling Pixel Stars Canvas
  // -------------------------------------------------------------------------
  const starCanvas = document.querySelector('#ambient-stars');
  const stars = Array.from({ length: 28 }, (_, i) => ({
    rx: ((i * 37 + 13) % 97) / 97,
    ry: ((i * 53 + 29) % 89) / 89,
    col: ['#5536F5', '#1FE5FF', '#22DF9A', '#FFE033', '#FF3D8B'][i % 5],
    phase: i * 0.7,
  }));

  function drawAmbientStars(t) {
    if (!starCanvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (starCanvas.width !== w || starCanvas.height !== h) {
      starCanvas.width = w;
      starCanvas.height = h;
    }
    const ctx = starCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    stars.forEach((s) => {
      const alpha = reduceMotion.matches ? 0.35 : 0.15 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.002 + s.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.col;
      const sz = alpha > 0.45 ? 4 : 3;
      ctx.fillRect(Math.floor(s.rx * w), Math.floor(s.ry * h), sz, sz);
    });
    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // 2. Live 36x28 Miniature Chroma Dino Companion Theater
  // -------------------------------------------------------------------------
  const PAL = {
    P: '#FF3D8B', p: '#FF85B8', Y: '#FFE033', y: '#F5AE18', U: '#FFF9D6',
    C: '#1FE5FF', c: '#B8FCFF', H: '#85FFD2', G: '#22DF9A', S: '#11A670',
    E: '#161326', W: '#FFFFFF', O: '#FF7A35', V: '#B56BFF',
  };

  function getDinoRows(isWin, tick) {
    const tailUp = Math.floor(tick / 18) % 2 === 1;
    const blink = !isWin && tick % 140 > 130;
    const boltHi = Math.floor(tick / 15) % 3 === 0;
    if (!isWin) {
      const b = boltHi ? 'U' : 'Y';
      const rows = [
        '.......PPPPPP.......',
        `......PVVVVVVP..${b}Y..`,
        `.....PPGGGGGGPP${b}Y...`,
        `....VVGGGGGGGGVVY${b}..`,
        '....VVGGGGGGGGVV.YY.',
        blink ? '....CC.HGGGGGGGGGG..' : '....CC.HGGGEWGGGEW..',
        '...CCC.HGGGEEGGGEEG.',
        '.......HGGGGGGGGPG..',
        '......SHGGGGYYYYYGS.',
        '.....SSHGGGGYYYYYYS.',
        '...cC..GGGGyYYYYYYG.',
        '..CCC.SGGGGYYYYYYGS.',
        tailUp ? '.SS..SSGGGGGyyyyGGS.' : '.....SSGGGGGyyyyGGS.',
        tailUp ? '..SSSSGGGGGGGGGGGS..' : '...SSSGGGGGGGGGGGS..',
        tailUp ? '...SSGGGGGGGGGGGS...' : '..SSGGGGGGGGGGGGS...',
        '...SSSGGG....GGG....',
        '......GGW....GGW....',
      ];
      return rows;
    }
    return [
      '.........pP.........',
      '........PPP......C..',
      '......YY.HHHHHHHHC..',
      '.....YYYHGGGGGGGGH..',
      '.......HGGGGGGGGGGH.',
      '....CC.HCCCCCCCCCCC.',
      '...CCC.HCcWCCCCcWCC.',
      '.......HGGGGGGGGPGWW',
      '......SHGGGGGGGGGGPP',
      '.....SSHGGGGYYYYYGOP',
      '...cC..GGGGGYYYYYYPP',
      '..CCC.SGGGGyYYYYYYG.',
      '.....SSGGGGYYYYYYGS.',
      tailUp ? '.SS.SSGGGGGGyyyyGGS.' : '...SSSGGGGGGyyyyGGS.',
      tailUp ? '..SSSGGGGGGGGGGGGS..' : '..SSGGGGGGGGGGGGGS..',
      '..SSGGGGGGGGGGGGS...',
      '...SSSGGG....GGG....',
      '......GGW....GGW....',
    ];
  }

  const dinoCanvas = document.querySelector('#dino-companion');
  const dinoUnit = document.querySelector('#dino-unit');
  const dinoSpeech = document.querySelector('#dino-speech');
  let dinoJumpFrames = 0;

  function drawDinoStage(isWin, tick) {
    if (!dinoCanvas) return;
    const off = document.createElement('canvas');
    off.width = 36;
    off.height = 28;
    const ctx = off.getContext('2d');

    // Deep studio stage background
    ctx.fillStyle = isWin ? '#12383A' : '#1E1747';
    ctx.fillRect(0, 0, 36, 28);

    // Floor strip
    ctx.fillStyle = isWin ? '#1D5E57' : '#33296E';
    ctx.fillRect(0, 23, 36, 5);
    ctx.fillStyle = isWin ? '#22DF9A' : '#6E52FF';
    ctx.fillRect(0, 23, 36, 1);

    // Subtle circular aura behind Dino
    const auraCol = isWin ? '#19735C' : '#3B2B8C';
    for (let y = 2; y < 23; y++) {
      for (let x = 2; x < 28; x++) {
        if ((x - 13) ** 2 + (y - 13) ** 2 <= 9.5 * 9.5) {
          ctx.fillStyle = auraCol;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    const grooveBob = reduceMotion.matches
      ? 0
      : isWin
        ? (Math.floor(tick / 10) % 2 === 0 ? -1 : 0)
        : (Math.floor(tick / 20) % 2 === 1 ? 1 : 0);
    const clickJump = dinoJumpFrames > 0 ? -2 : 0;
    const dy = Math.max(-3, grooveBob + clickJump);

    const rows = getDinoRows(isWin, tick);
    for (let ry = 0; ry < rows.length; ry++) {
      const line = rows[ry];
      for (let rx = 0; rx < line.length; rx++) {
        const ch = line[rx];
        if (ch !== '.' && PAL[ch]) {
          ctx.fillStyle = PAL[ch];
          ctx.fillRect(3 + rx, 6 + dy + ry, 1, 1);
        }
      }
    }

    if (!reduceMotion.matches) {
      if (!isWin) {
        // Floating musical note on right + sparking mini wire on floor!
        const nAge = Math.floor(tick / 8) % 10;
        const ny = 14 - nAge;
        const nx = 27 + (nAge % 2);
        if (ny >= 2) {
          ctx.fillStyle = nAge < 5 ? '#FF5D8F' : '#1FE5FF';
          ctx.fillRect(nx + 1, ny, 2, 1);
          ctx.fillRect(nx + 1, ny + 1, 1, 2);
          ctx.fillRect(nx, ny + 2, 2, 1);
        }
        // Mini sparking socket at bottom-right (x=27..34, y=21)
        ctx.fillStyle = '#1FE5FF';
        ctx.fillRect(26, 21, 3, 1);
        ctx.fillStyle = '#52478C';
        ctx.fillRect(31, 21, 3, 1);
        if (Math.floor(tick / 6) % 3 === 0) {
          ctx.fillStyle = '#FFE033';
          ctx.fillRect(29, 20, 1, 1);
          ctx.fillRect(30, 22, 1, 1);
        }
      } else {
        // Celebration mode: rising pink pixel heart + golden sparkles!
        const hAge = Math.floor(tick / 7) % 10;
        const hy = 13 - hAge;
        const hx = 27 + (hAge % 2);
        if (hy >= 2) {
          ctx.fillStyle = '#FF5D8F';
          ctx.fillRect(hx, hy, 1, 1);
          ctx.fillRect(hx + 2, hy, 1, 1);
          ctx.fillRect(hx, hy + 1, 3, 1);
          ctx.fillRect(hx + 1, hy + 2, 1, 1);
        }
        ctx.fillStyle = '#22DF9A';
        ctx.fillRect(26, 21, 8, 1);
        if (Math.floor(tick / 10) % 2 === 0) {
          ctx.fillStyle = '#FFE033';
          ctx.fillRect(5, 4, 1, 1);
          ctx.fillRect(31, 6, 1, 1);
        }
      }
    }

    const outCtx = dinoCanvas.getContext('2d');
    outCtx.imageSmoothingEnabled = false;
    outCtx.clearRect(0, 0, dinoCanvas.width, dinoCanvas.height);
    outCtx.drawImage(off, 0, 0, dinoCanvas.width, dinoCanvas.height);
  }

  // -------------------------------------------------------------------------
  // 3. Pixel Confetti & Click Spark FX Overlay Canvas
  // -------------------------------------------------------------------------
  const fxCanvas = document.querySelector('#fx-canvas');
  let particles = [];

  function spawnPixelBurst(cx, cy, count, speedScale = 1) {
    if (reduceMotion.matches || !fxCanvas) return;
    const cols = ['#FFE033', '#22DF9A', '#1FE5FF', '#FF3D8B', '#8570FF', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (1.4 + Math.random() * 2.8) * speedScale;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2 * speedScale,
        size: Math.random() > 0.4 ? 6 : 4,
        col: cols[i % cols.length],
        life: 1.0,
        decay: 0.02 + Math.random() * 0.018,
      });
    }
  }

  function updateAndDrawFX() {
    if (!fxCanvas) return;
    const rect = fxCanvas.getBoundingClientRect();
    if (fxCanvas.width !== Math.round(rect.width) || fxCanvas.height !== Math.round(rect.height)) {
      fxCanvas.width = Math.round(rect.width);
      fxCanvas.height = Math.round(rect.height);
    }
    const ctx = fxCanvas.getContext('2d');
    ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    if (!particles.length) return;

    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.11; // pixel gravity
      p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.col;
      // Snap particle positions to 2px pixel grid for authentic 8-bit feel!
      ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // 4. Persistent DOM Board with Smooth 90° Clockwise Tile Rotation!
  // -------------------------------------------------------------------------
  const board = document.querySelector('#board');
  const consoleShell = document.querySelector('.console');
  let initial = puzzle();
  let masks = initial.slice();
  let angles = Array(16).fill(0);
  let moves = 0;
  let sound = false;
  let wasSolved = false;
  let audioCtx;
  const tileEls = [];

  function beep(win) {
    if (!sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      audioCtx.resume();
      const notes = win ? [523.25, 659.25, 783.99, 1046.5] : [280];
      notes.forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'square';
        o.frequency.value = freq;
        o.connect(g);
        g.connect(audioCtx.destination);
        const t0 = audioCtx.currentTime + idx * 0.065;
        g.gain.setValueAtTime(0.025, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
        o.start(t0);
        o.stop(t0 + 0.12);
      });
    } catch {
      // Ignore WebAudio restrictions
    }
  }

  function maskPath(mask) {
    let d = '';
    [
      [50, 0],
      [100, 50],
      [50, 100],
      [0, 50],
    ].forEach(([x, y], n) => {
      if (mask & (1 << n)) d += `M50 50L${x} ${y}`;
    });
    return d;
  }

  function buildBoard() {
    board.replaceChildren();
    tileEls.length = 0;
    angles = Array(16).fill(0);

    initial.forEach((baseMask, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.index = i;

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('aria-hidden', 'true');

      const d = maskPath(baseMask);
      const pBase = document.createElementNS(svg.namespaceURI, 'path');
      pBase.setAttribute('class', 'wire-base');
      pBase.setAttribute('d', d);

      const pPulse = document.createElementNS(svg.namespaceURI, 'path');
      pPulse.setAttribute('class', 'wire-pulse');
      pPulse.setAttribute('d', d);

      const hub = document.createElementNS(svg.namespaceURI, 'rect');
      hub.setAttribute('class', 'hub');
      hub.setAttribute('x', '41');
      hub.setAttribute('y', '41');
      hub.setAttribute('width', '18');
      hub.setAttribute('height', '18');

      svg.append(pBase, pPulse, hub);
      b.append(svg);

      b.addEventListener('click', () => {
        if (solved(masks)) return;
        masks[i] = rotate(masks[i]);
        angles[i] += 90;
        moves++;
        dinoJumpFrames = 10;

        const tileRect = b.getBoundingClientRect();
        const stageRect = board.getBoundingClientRect();
        const cx = tileRect.left - stageRect.left + tileRect.width / 2;
        const cy = tileRect.top - stageRect.top + tileRect.height / 2;

        const nowWin = solved(masks);
        beep(nowWin);
        syncBoardState();

        if (nowWin && !wasSolved) {
          wasSolved = true;
          spawnPixelBurst(stageRect.width * 0.5, stageRect.height * 0.48, 38, 1.55);
        } else {
          spawnPixelBurst(cx, cy, 6, 0.7);
        }
      });

      board.append(b);
      tileEls.push({ button: b, svg });
    });
  }

  function syncBoardState() {
    const power = reachable(masks);
    const win = solved(masks);
    board.classList.toggle('restored', win);
    if (consoleShell) consoleShell.classList.toggle('restored-shell', win);

    masks.forEach((mask, i) => {
      const { button: b, svg } = tileEls[i];
      b.className =
        'tile' +
        (power.has(i) ? ' connected' : '') +
        (i === 0 ? ' source' : '') +
        (i === 15 ? ' target' : '');
      b.disabled = win;
      svg.style.transform = `rotate(${angles[i]}deg)`;

      const openDirs = ['north', 'east', 'south', 'west'].filter((_, d) => mask & (1 << d)).join(', ');
      b.setAttribute(
        'aria-label',
        `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}. Connections ${openDirs}. Rotate clockwise`
      );
    });

    document.querySelector('#moves').textContent = moves;
    document.querySelector('#status').textContent = win
      ? 'CORE ONLINE // CHROMA STUDIO RESTORED!'
      : `CORE OFFLINE // ${power.size} OF 16 NODES POWERED`;

    if (dinoUnit && dinoSpeech) {
      dinoUnit.textContent = win ? 'CORE ONLINE' : 'CHROMA UNIT 01';
      dinoUnit.classList.toggle('online', win);
      dinoSpeech.textContent = win
        ? 'Shades on, boba ready. Studio power is back at 100%!'
        : 'Headphones on. Rotate tiles to bridge IN to CORE.';
    }
  }

  document.querySelector('#reset').addEventListener('click', () => {
    masks = initial.slice();
    moves = 0;
    wasSolved = false;
    buildBoard();
    syncBoardState();
  });

  document.querySelector('#new-game').addEventListener('click', () => {
    initial = puzzle();
    masks = initial.slice();
    moves = 0;
    wasSolved = false;
    buildBoard();
    syncBoardState();
  });

  document.querySelector('#sound').addEventListener('click', (e) => {
    sound = !sound;
    e.currentTarget.textContent = `SOUND: ${sound ? 'ON' : 'OFF'}`;
    e.currentTarget.setAttribute('aria-pressed', String(sound));
    if (sound) beep(false);
  });

  // Master 60fps loop for Dino companion stage, pixel confetti, and ambient stars
  let tick = 0;
  function frameLoop(now) {
    tick++;
    if (dinoJumpFrames > 0) dinoJumpFrames--;
    drawDinoStage(solved(masks), tick);
    updateAndDrawFX();
    if (tick % 3 === 0) drawAmbientStars(now);
    requestAnimationFrame(frameLoop);
  }

  buildBoard();
  syncBoardState();
  requestAnimationFrame(frameLoop);
})();
