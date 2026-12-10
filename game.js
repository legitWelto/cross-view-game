(() => {
      'use strict';

      const NS = 'http://www.w3.org/2000/svg';
      const CENTER = 160;
      const RADIUS = 145;
      const MAX_TRIES = 3;
      const MIN_RADIUS_RATIO = 0.028;
      const COLORS = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'];
      const LEVELS = {
        practice: { dots: 140, radius: 0.20 },
        classic: { dots: 360, radius: 0.13 },
        dense: { dots: 760, radius: 0.08 }
      };
      const state = {
        phase: 'ready',
        level: 'classic',
        dots: [],
        target: null,
        missingSide: 0,
        selection: null,
        roundRadius: LEVELS.classic.radius * RADIUS,
        sweepStartedAt: 0,
        attempts: 0,
        streak: 0
      };

      const app = document.querySelector('.app');
      const boards = [document.querySelector('#board-one'), document.querySelector('#board-two')];
      const status = document.querySelector('#status');
      const mainAction = document.querySelector('#main-action');
      const secondaryAction = document.querySelector('#secondary-action');
      const levelPicker = document.querySelector('#level-picker');
      const precisionChip = document.querySelector('#precision-chip');
      const streakDisplay = document.querySelector('#streak');
      const helpBackdrop = document.querySelector('#help-backdrop');
      const helpButton = document.querySelector('#help-button');
      const closeHelp = document.querySelector('#close-help');
      let statusTimer;

      function svg(name, attrs = {}) {
        const node = document.createElementNS(NS, name);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        return node;
      }

      function radiusFor(level, streak) {
        const base = LEVELS[level].radius * RADIUS;
        return Math.max(MIN_RADIUS_RATIO * RADIUS, base * Math.pow(0.9, Math.min(streak, 30)));
      }

      function radiusPercent(radius) {
        return Math.max(1, Math.round((radius / RADIUS) * 100));
      }

      function setStatus(message, tone = '') {
        window.clearTimeout(statusTimer);
        status.textContent = message;
        status.dataset.tone = tone;
        if (message) {
          statusTimer = window.setTimeout(() => {
            status.textContent = '';
            status.dataset.tone = '';
          }, 2000);
        }
      }

      function makeDots(count) {
        const dots = [];
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const distance = Math.sqrt(Math.random()) * (RADIUS - 4);
          dots.push({
            x: CENTER + Math.sin(angle) * distance,
            y: CENTER - Math.cos(angle) * distance,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            size: 1.25 + Math.random() * 1.15
          });
        }
        return dots;
      }

      function addStaticField(board) {
        const clipId = board.id + '-clip';
        const defs = svg('defs');
        const clip = svg('clipPath', { id: clipId });
        clip.append(svg('circle', { cx: CENTER, cy: CENTER, r: RADIUS }));
        defs.append(clip);
        board.append(defs);

        board.append(svg('circle', { class: 'disk', cx: CENTER, cy: CENTER, r: RADIUS }));
        board.append(svg('circle', { class: 'guide', cx: CENTER, cy: CENTER, r: RADIUS / 3 }));
        board.append(svg('circle', { class: 'guide', cx: CENTER, cy: CENTER, r: (RADIUS * 2) / 3 }));
      }

      function appendDots(board, side) {
        const group = svg('g', { 'clip-path': 'url(#' + board.id + '-clip)' });
        for (let i = 0; i < state.dots.length; i++) {
          if (i === state.dots.length - 1 && side === state.missingSide) continue;
          const dot = state.dots[i];
          group.append(svg('circle', {
            class: 'dot ' + dot.color,
            cx: dot.x,
            cy: dot.y,
            r: dot.size
          }));
        }
        board.append(group);
      }

      function appendSweep(board, animationDelay) {
        const group = svg('g', { class: 'sweep', 'clip-path': 'url(#' + board.id + '-clip)' });
        group.style.animationDelay = animationDelay;
        group.append(svg('path', {
          class: 'sweep-path',
          d: 'M 160 160 L 160 15 A 145 145 0 1 1 67 49 Z'
        }));
        board.append(group);
      }

      function appendLockedCover(board) {
        board.append(svg('circle', { class: 'cover', cx: CENTER, cy: CENTER, r: RADIUS - 1 }));
        const label = svg('text', { class: 'svg-label', x: CENTER, y: CENTER });
        label.textContent = state.selection ? 'CAPTURE CIRCLE' : 'PATTERN LOCKED';
        board.append(label);
      }

      function appendSelection(board) {
        if (!state.selection) return;
        const group = svg('g', { 'clip-path': 'url(#' + board.id + '-clip)' });
        group.append(svg('circle', {
          class: 'selection-ring',
          cx: state.selection.x,
          cy: state.selection.y,
          r: state.roundRadius
        }));
        board.append(group);
      }

      function appendAnswer(board) {
        if (!state.target) return;
        const x = state.target.x;
        const y = state.target.y;
        board.append(svg('circle', { class: 'target-halo', cx: x, cy: y, r: 8 }));
        board.append(svg('circle', { class: 'target-core', cx: x, cy: y, r: 5.5 }));
        board.append(svg('line', { class: 'result-cross', x1: x - 3.5, y1: y, x2: x + 3.5, y2: y }));
        board.append(svg('line', { class: 'result-cross', x1: x, y1: y - 3.5, x2: x, y2: y + 3.5 }));
      }

      function renderBoard(board, side, animationDelay) {
        board.replaceChildren();
        const title = svg('title');
        title.textContent = side === 0
          ? 'Field one. Compare it with field two to find the unmatched dot.'
          : 'Field two. The same capture location works on either field.';
        board.append(title);
        addStaticField(board);

        if (state.phase === 'search' || state.phase === 'won' || state.phase === 'lost') {
          appendDots(board, side);
          if (state.phase === 'search') appendSweep(board, animationDelay);
          if (state.phase === 'won' || state.phase === 'lost') {
            if (state.selection) appendSelection(board);
            appendAnswer(board);
          }
        } else if (state.phase === 'select') {
          appendLockedCover(board);
          appendSweep(board, animationDelay);
          appendSelection(board);
        } else {
          const label = svg('text', { class: 'svg-label', x: CENTER, y: CENTER });
          label.textContent = 'READY';
          board.append(label);
        }
      }

      function renderBoards() {
        const animationDelay = '-' + ((performance.now() - state.sweepStartedAt) / 1000) + 's';
        renderBoard(boards[0], 0, animationDelay);
        renderBoard(boards[1], 1, animationDelay);
      }

      function updateControls() {
        const active = state.phase === 'search' || state.phase === 'select';
        const finished = state.phase === 'won' || state.phase === 'lost';
        app.dataset.phase = state.phase;
        app.classList.toggle('is-searching', state.phase === 'search');
        app.classList.toggle('is-selecting', state.phase === 'select');
        levelPicker.hidden = active;
        streakDisplay.textContent = String(state.streak);
        precisionChip.textContent = 'Capture radius · ' + radiusPercent(state.roundRadius) + '%';

        secondaryAction.hidden = state.phase !== 'select';
        mainAction.disabled = state.phase === 'search' || (state.phase === 'select' && !state.selection);

        if (state.phase === 'ready') {
          mainAction.textContent = 'Start game';
        } else if (state.phase === 'search') {
          mainAction.textContent = 'Tap a field';
        } else if (state.phase === 'select') {
          mainAction.textContent = 'Submit guess';
        } else if (finished) {
          mainAction.textContent = 'New game';
        }
      }

      function render() {
        renderBoards();
        updateControls();
      }

      function startRound() {
        state.dots = makeDots(LEVELS[state.level].dots);
        state.target = state.dots[state.dots.length - 1];
        state.missingSide = Math.random() < 0.5 ? 0 : 1;
        state.attempts = 0;
        state.selection = null;
        state.roundRadius = radiusFor(state.level, state.streak);
        state.sweepStartedAt = performance.now();
        state.phase = 'search';
        setStatus('Tap either field where you saw the unmatched dot.');
        render();
      }

      function showDotsAgain() {
        state.selection = null;
        state.phase = 'search';
        setStatus('Pattern back. Tap either field to place your guess.');
        render();
      }

      function submitGuess() {
        if (state.phase !== 'select' || !state.selection) return;
        state.attempts++;
        const distance = Math.hypot(
          state.selection.x - state.target.x,
          state.selection.y - state.target.y
        );
        if (distance <= state.roundRadius) {
          state.phase = 'won';
          state.streak++;
          setStatus('You found it! Streak ' + state.streak + '. The capture circle shrinks as your streak grows.', 'success');
        } else if (state.attempts >= MAX_TRIES) {
          state.phase = 'lost';
          state.streak = 0;
          setStatus('Three misses. The unmatched dot is marked in both fields. Your streak starts over.', 'error');
        } else {
          const remaining = MAX_TRIES - state.attempts;
          state.selection = null;
          state.phase = 'search';
          setStatus('Not quite — the dots are back. ' + remaining + (remaining === 1 ? ' try' : ' tries') + ' left.', 'error');
        }
        render();
      }

      function pickLocation(event, board) {
        if (state.phase !== 'search' && state.phase !== 'select') return;
        event.preventDefault();
        const matrix = board.getScreenCTM();
        if (!matrix) return;
        const point = board.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const local = point.matrixTransform(matrix.inverse());
        const distance = Math.hypot(local.x - CENTER, local.y - CENTER);
        if (distance > RADIUS) {
          setStatus('Tap inside either field to place your circle.');
          return;
        }
        state.selection = { x: local.x, y: local.y };
        state.phase = 'select';
        render();
        setStatus('Circle placed on both fields. Submit your guess or show the dots again.');
      }

      boards.forEach((board) => {
        board.addEventListener('pointerdown', (event) => pickLocation(event, board));
      });

      document.querySelectorAll('[data-level]').forEach((button) => {
        button.addEventListener('click', () => {
          state.level = button.dataset.level;
          document.querySelectorAll('[data-level]').forEach((choice) => {
            choice.setAttribute('aria-pressed', String(choice === button));
          });
          state.roundRadius = radiusFor(state.level, state.streak);
          precisionChip.textContent = 'Capture radius · ' + radiusPercent(state.roundRadius) + '%';
        });
      });

      mainAction.addEventListener('click', () => {
        if (state.phase === 'ready' || state.phase === 'won' || state.phase === 'lost') startRound();
        else if (state.phase === 'select') submitGuess();
      });
      secondaryAction.addEventListener('click', showDotsAgain);

      function openHelp() {
        helpBackdrop.hidden = false;
        closeHelp.focus();
      }
      function dismissHelp() {
        helpBackdrop.hidden = true;
        helpButton.focus();
      }
      helpButton.addEventListener('click', openHelp);
      closeHelp.addEventListener('click', dismissHelp);
      helpBackdrop.addEventListener('click', (event) => {
        if (event.target === helpBackdrop) dismissHelp();
      });
      document.addEventListener('keydown', (event) => {
        if (event.code === 'Space' && state.phase === 'select' && state.selection) {
          event.preventDefault();
          if (!event.repeat) submitGuess();
          return;
        }
        if (event.key === 'Escape' && !helpBackdrop.hidden) dismissHelp();
      });

      setStatus(status.textContent);
      render();
    })();
