'use strict';

/* ============================================================
   ТайпРаш — игровой процесс: рендер текста, таймер, гонка
   ============================================================ */

function cancelTimers() {
  cancelAnimationFrame(game.raf);
  clearTimeout(alertTimer);
  for (const code of Object.keys(keyFlashTimers)) clearTimeout(keyFlashTimers[code]);
}

function setRunner(elm, progress) {
  const p = Math.max(0, Math.min(1, progress));
  elm.style.left = (p * 100).toFixed(2) + '%';
  elm.style.transform = 'translate(' + (-p * 100).toFixed(2) + '%, -50%)';
}

function renderText(test) {
  const inner = $('textInner');
  inner.textContent = '';
  charEls = [];
  wordEls = [];
  const frag = document.createDocumentFragment();

  test.tokens.forEach((tok, i) => {
    const wordEl = document.createElement('span');
    wordEl.className = 'word';
    for (let p = tok.start; p <= tok.end; p++) {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = test.full[p];
      wordEl.appendChild(s);
      charEls[p] = s;
    }
    frag.appendChild(wordEl);
    wordEls.push({ el: wordEl, start: tok.start, end: tok.end });

    if (i < test.tokens.length - 1) {
      const sp = document.createElement('span');
      sp.className = 'char space';
      sp.textContent = ' ';
      charEls[tok.end + 1] = sp;
      frag.appendChild(sp);
    }
  });

  inner.appendChild(frag);
  inner.style.transition = 'none';
  inner.style.transform = 'translateY(0)';
  void inner.offsetWidth;
  inner.style.transition = '';
}

function updateScroll() {
  const inner = $('textInner');
  if (!wordEls.length) return;
  const lineH = parseFloat(getComputedStyle(inner).lineHeight);
  if (!lineH) return;

  let k = wordEls.findIndex((w) => game.pos >= w.start && game.pos <= w.end + 1);
  if (k < 0) k = wordEls.length - 1;
  const base = wordEls[0].el.offsetTop;
  const idx = Math.max(0, Math.round((wordEls[k].el.offsetTop - base) / lineH));
  inner.style.transform = 'translateY(' + (-idx * lineH) + 'px)';
}

function updateHUD() {
  const test = game.test;
  if (!test) return;
  const elapsed = game.startTime ? Math.max(0, (performance.now() - game.startTime) / 1000) : 0;

  if (test.race) {
    const s = Math.floor(elapsed);
    $('hudTime').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('hudTimeLabel').textContent = 'время';
    $('hudTime').classList.remove('warn');
  } else {
    const remaining = Math.max(0, test.duration - elapsed);
    $('hudTime').textContent = formatClock(remaining);
    $('hudTimeLabel').textContent = 'осталось';
    $('hudTime').classList.toggle('warn', game.phase === 'running' && remaining <= 5.05 && remaining > 0);
  }

  const cpm = elapsed > 0.15 ? Math.round(game.correct / elapsed * 60) : 0;
  $('hudSpeed').textContent = String(cpm);

  const attempts = game.correct + game.errors;
  $('hudAcc').textContent = (attempts ? Math.round(game.correct / attempts * 100) : 100) + '%';
  $('hudCombo').textContent = String(game.combo);
  const hot = game.combo >= 10;
  $('comboItem').classList.toggle('hot', hot);
  $('hudComboLabel').textContent = hot ? 'комбо 🔥' : 'комбо';
}

function updateRaceLanes() {
  const test = game.test;
  if (!test || !test.race) return;
  const p = test.totalChars ? game.correct / test.totalChars : 0;
  const b = game.botProgress || 0;
  setRunner($('playerRunner'), p);
  setRunner($('botRunner'), b);
  $('playerPct').textContent = Math.round(Math.min(1, p) * 100) + '%';
  $('botPct').textContent = Math.round(Math.min(1, b) * 100) + '%';
}

function startTest() {
  cancelTimers();
  hideResult();

  const test = generateTest();
  game.test = test;
  game.pos = 0;
  game.correct = 0;
  game.errors = 0;
  game.combo = 0;
  game.maxCombo = 0;
  game.errorPairs = new Map();
  game.startTime = 0;
  game.elapsed = 0;
  game.botProgress = 0;
  game.samples = [];
  game.nextSampleAt = 1;
  game.raf = 0;
  game.result = null;
  game.phase = 'armed';
  kbLang = null;

  hideLayoutAlert();
  clearKeyHighlights();
  if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();

  showScreen('game');
  window.scrollTo(0, 0);

  $('gameMeta').textContent = challengeText(settings.challenge, settings.bot) + ' · ' +
    TEXT_MODE_LABELS[settings.textMode] + ' · ' + LANG_LABELS[settings.lang];
  $('hudTime').classList.remove('warn');
  $('comboItem').classList.remove('hot');
  $('hudComboLabel').textContent = 'комбо';

  $('raceLanes').classList.toggle('hidden', !test.race);
  if (test.race) {
    $('botName').textContent = test.bot.name + ' · ' + test.bot.cpm + ' зн/мин';
    $('botRunner').textContent = test.bot.icon;
    $('playerPct').textContent = '0%';
    $('botPct').textContent = '0%';
    setRunner($('playerRunner'), 0);
    setRunner($('botRunner'), 0);
  }

  renderText(test);
  if (charEls[0]) charEls[0].classList.add('current');
  updateScroll();
  updateHUD();

  $('keyboardWrap').classList.toggle('hidden', !settings.keyboard);
  const hint = $('startHint');
  hint.textContent = test.race
    ? 'Начни печатать — гонка стартует с первой клавиши'
    : 'Начни печатать — отсчёт стартует с первой клавиши';
  hint.classList.remove('invisible');

  updateKeyHighlight();
}

function startTimer() {
  game.phase = 'running';
  game.startTime = performance.now();
  game.nextSampleAt = 1;
  game.samples = [];
  $('startHint').classList.add('invisible');
  game.raf = requestAnimationFrame(tick);
}

function tick(now) {
  if (game.phase !== 'running') return;
  const test = game.test;
  const elapsed = Math.max(0, (now - game.startTime) / 1000);
  game.elapsed = elapsed;

  while (elapsed >= game.nextSampleAt) {
    game.samples.push(Math.round(game.correct / game.nextSampleAt * 60 * 10) / 10);
    game.nextSampleAt++;
  }

  if (test.race) {
    const botChars = test.bot.cpm / 60 * elapsed;
    game.botProgress = Math.min(1, botChars / test.totalChars);
    if (botChars >= test.totalChars) {
      updateHUD();
      updateRaceLanes();
      finishTest('lost', elapsed);
      return;
    }
  } else if (elapsed >= test.duration) {
    updateHUD();
    finishTest('time', test.duration);
    return;
  }

  updateHUD();
  if (test.race) updateRaceLanes();
  game.raf = requestAnimationFrame(tick);
}

function handleChar(e) {
  const ch = e.key;
  const test = game.test;
  if (!test) return;
  if (game.phase === 'armed') startTimer();
  const expected = test.full[game.pos];
  if (ch === expected) onCorrect(ch);
  else onWrong(ch, expected, e);
}

function onCorrect(ch) {
  const test = game.test;
  const elc = charEls[game.pos];
  if (elc) {
    elc.classList.remove('current', 'missed', 'error-flash');
    elc.classList.add('typed');
  }
  game.pos++;
  game.correct++;
  game.combo++;
  if (game.combo > game.maxCombo) game.maxCombo = game.combo;

  playKeySound(ch === ' ' ? 'space' : 'correct');
  hideLayoutAlert();

  if (game.pos >= test.full.length) {
    const elapsed = (performance.now() - game.startTime) / 1000;
    finishTest(test.race ? 'win' : 'complete', elapsed);
    return;
  }
  if (charEls[game.pos]) charEls[game.pos].classList.add('current');
  updateScroll();
  updateKeyHighlight();
  updateHUD();
}

function onWrong(ch, expected, e) {
  game.errors++;
  game.combo = 0;

  const pairKey = expected + '\u0000' + ch;
  game.errorPairs.set(pairKey, (game.errorPairs.get(pairKey) || 0) + 1);

  const elc = charEls[game.pos];
  if (elc) {
    elc.classList.add('missed');
    elc.classList.remove('error-flash');
    void elc.offsetWidth;
    elc.classList.add('error-flash');
  }
  flashKey(e.code);

  // Похоже, просто забыли переключить раскладку?
  const wantLang = expectedLangAt(game.pos);
  const alt = LAYOUTS[wantLang].byCode[e.code];
  if (alt && alt[e.shiftKey ? 1 : 0] === expected) showLayoutAlert(wantLang);

  playKeySound('error');
  updateHUD();
}

function finishTest(reason, elapsed) {
  if (game.phase === 'finished') return;
  cancelAnimationFrame(game.raf);
  game.phase = 'finished';
  const test = game.test;

  elapsed = Math.max(0.5, elapsed || 0);
  game.elapsed = elapsed;

  const cpm = game.correct / (elapsed / 60);
  const samples = game.samples.slice();
  if (!samples.length || elapsed - samples.length > 0.25) {
    samples.push(Math.round(cpm * 10) / 10);
  }

  const attempts = game.correct + game.errors;
  const acc = attempts ? game.correct / attempts : 1;
  const accuracy = acc * 100;

  let consistency = null;
  if (samples.length >= 2) {
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const variance = samples.reduce((a, b) => a + (b - mean) * (b - mean), 0) / samples.length;
    consistency = mean > 0 ? Math.max(0, 100 * (1 - Math.sqrt(variance) / mean)) : 0;
  }

  const won = reason === 'win';
  const xpBase = game.correct * (0.6 + 0.8 * acc);
  const bonus = (won ? 60 : 0) + (reason === 'complete' ? 20 : 0);
  const xpGain = Math.max(5, Math.round(xpBase + bonus));

  const prevLevel = levelInfo(profile.xp).level;
  profile.xp += xpGain;
  const newInfo = levelInfo(profile.xp);
  const leveledUp = newInfo.level > prevLevel;

  const bestKey = settings.lang;
  const prevBest = profile.bests[bestKey];
  const isRecord = game.correct >= 20 && cpm > 0.5 && (!prevBest || cpm > prevBest.cpm);
  if (isRecord) {
    profile.bests[bestKey] = { cpm: Math.round(cpm), acc: accuracy, date: Date.now() };
  }

  profile.history.unshift({
    ts: Date.now(),
    lang: settings.lang,
    textMode: settings.textMode,
    challenge: settings.challenge,
    cpm: Math.round(cpm),
    acc: Math.round(accuracy),
    won
  });
  profile.history = profile.history.slice(0, 30);
  saveStore();
  renderProgress();

  const bot = test.bot;
  const result = {
    reason,
    cpm,
    accuracy,
    elapsed,
    errors: game.errors,
    correct: game.correct,
    maxCombo: game.maxCombo,
    xpGain,
    isRecord,
    leveledUp,
    levelInfo: newInfo,
    consistency,
    samples,
    errorPairs: new Map(game.errorPairs),
    progressPct: test.race ? Math.round(Math.min(1, game.correct / test.totalChars) * 100) : 100,
    meta: {
      lang: settings.lang,
      textMode: settings.textMode,
      challenge: settings.challenge,
      botKey: settings.bot,
      botName: bot ? bot.name : '',
      botIcon: bot ? bot.icon : '',
      botCpm: bot ? bot.cpm : 0
    }
  };
  game.result = result;

  playFinishSound(won ? 'win' : reason === 'lost' ? 'lost' : 'done');
  showResult(result);
}

function goSetup() {
  cancelTimers();
  game.phase = 'idle';
  game.test = null;
  game.result = null;
  clearKeyHighlights();
  hideLayoutAlert();
  hideResult();
  showScreen('setup');
  window.scrollTo(0, 0);
  renderProgress();
}
