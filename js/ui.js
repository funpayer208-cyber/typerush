'use strict';

/* ============================================================
   ТайпРаш — интерфейс: клавиатура, подсказки, прогресс
   ============================================================ */

const $ = (id) => document.getElementById(id);

const game = {
  screen: 'setup',
  phase: 'idle',          // idle | armed | running | finished
  test: null,
  pos: 0,
  correct: 0,
  errors: 0,
  combo: 0,
  maxCombo: 0,
  errorPairs: new Map(),
  startTime: 0,
  elapsed: 0,
  botProgress: 0,
  samples: [],
  nextSampleAt: 1,
  raf: 0,
  result: null
};

let resultOpen = false;
let charEls = [];
let wordEls = [];
let kbLang = null;
const keyEls = {};
const keyFlashTimers = {};

/* ---------- Виртуальная клавиатура ---------- */

function buildKeyboard() {
  const kb = $('keyboard');
  kb.textContent = '';
  for (const row of KEY_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    for (const def of row) {
      const k = document.createElement('div');
      k.className = 'key';
      if (def.special) k.classList.add('key-special');
      if (def.special === 'space') k.classList.add('key-space');
      if (def.w) k.style.setProperty('--w', def.w);
      if (def.finger) k.style.setProperty('--finger', FINGER_COLORS[def.finger]);
      const main = document.createElement('span');
      main.className = 'key-main';
      const sub = document.createElement('span');
      sub.className = 'key-sub';
      k.append(main, sub);
      k.dataset.code = def.code;
      rowEl.appendChild(k);
      keyEls[def.code] = { el: k, main, sub, def };
    }
    kb.appendChild(rowEl);
  }
}

function labelKeyboard(lang) {
  for (const code of Object.keys(keyEls)) {
    const k = keyEls[code];
    const def = k.def;
    if (def.special) {
      k.main.textContent = specialLabel(def, lang);
      k.sub.textContent = '';
      continue;
    }
    const normal = def[lang][0];
    const shifted = def[lang][1];
    k.main.textContent = normal;
    const isLetter = /^[a-zа-яё]$/i.test(normal);
    k.sub.textContent = (!isLetter && shifted && shifted !== normal) ? shifted : '';
  }
}

function clearKeyHighlights() {
  for (const code of Object.keys(keyEls)) keyEls[code].el.classList.remove('next');
}

/* Язык раскладки для позиции: смотрим на ближайшую букву впереди */
function expectedLangAt(pos) {
  const test = game.test;
  if (!test) return settings.lang === 'en' ? 'en' : 'ru';
  for (let i = pos; i < test.full.length; i++) {
    const ch = test.full[i];
    if (isCyrillic(ch)) return 'ru';
    if (isLatin(ch)) return 'en';
  }
  return test.langByPos[pos] || 'ru';
}

function updateKeyHighlight() {
  clearKeyHighlights();
  const hint = $('keyHint');
  const test = game.test;
  if (!test || game.pos >= test.full.length) {
    hint.textContent = '';
    return;
  }
  const expected = test.full[game.pos];
  const lang = expectedLangAt(game.pos);
  if (lang !== kbLang) {
    kbLang = lang;
    labelKeyboard(lang);
  }
  const info = LAYOUTS[lang].byChar[expected];
  if (!info) {
    hint.textContent = '';
    return;
  }
  const k = keyEls[info.code];
  if (!k) return;

  k.el.classList.add('next');
  if (info.shift) {
    keyEls.ShiftLeft.el.classList.add('next');
    keyEls.ShiftRight.el.classList.add('next');
  }

  let desc;
  if (info.code === 'Space') {
    desc = lang === 'ru' ? 'Пробел' : 'Space';
  } else {
    const base = k.def[lang][0];
    const shown = k.def[lang][info.shift ? 1 : 0];
    desc = info.shift ? 'Shift + ' + base + ' → ' + shown : shown;
  }

  hint.textContent = '';
  const lead = document.createElement('span');
  lead.textContent = 'Сейчас:';
  const kb = document.createElement('kbd');
  kb.textContent = desc;
  const dot = document.createElement('span');
  dot.className = 'finger-dot';
  dot.style.background = FINGER_COLORS[info.finger];
  const finger = document.createElement('span');
  finger.textContent = FINGER_NAMES[info.finger];
  hint.append(lead, kb, dot, finger);
}

function flashKey(code) {
  const k = keyEls[code];
  if (!k) return;
  k.el.classList.remove('wrong', 'next');
  void k.el.offsetWidth;
  k.el.classList.add('wrong');
  clearTimeout(keyFlashTimers[code]);
  keyFlashTimers[code] = setTimeout(() => {
    k.el.classList.remove('wrong');
    if (!resultOpen && (game.phase === 'armed' || game.phase === 'running')) updateKeyHighlight();
  }, 190);
}

/* ---------- Предупреждение о раскладке ---------- */

let alertTimer = null;

function showLayoutAlert(lang) {
  const box = $('layoutAlert');
  const other = lang === 'ru' ? 'английская' : 'русская';
  const need = lang === 'ru' ? 'русскую' : 'английскую';
  box.textContent = '';
  const icon = document.createElement('span');
  icon.textContent = '⚠️';
  const text = document.createElement('span');
  const strong = document.createElement('strong');
  strong.textContent = need;
  text.append('Похоже, включена ' + other + ' раскладка. Переключи на ', strong, ': Shift + Alt или Win + Space');
  box.append(icon, text);
  box.classList.remove('hidden');
  clearTimeout(alertTimer);
  alertTimer = setTimeout(hideLayoutAlert, 4500);
}

function hideLayoutAlert() {
  clearTimeout(alertTimer);
  $('layoutAlert').classList.add('hidden');
}

/* ---------- Экран настроек: синхронизация и прогресс ---------- */

function syncSettingsUI() {
  document.querySelectorAll('.seg').forEach((seg) => {
    const key = seg.dataset.setting;
    seg.querySelectorAll('button').forEach((btn) => {
      const active = String(settings[key]) === btn.dataset.value;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  });
  $('botField').classList.toggle('hidden', settings.challenge !== 'race');
  $('keyboardToggle').checked = settings.keyboard;
  $('startBtnText').textContent = settings.challenge === 'race' ? 'Начать гонку' : 'Начать тренировку';

  const soundBtn = $('soundBtn');
  soundBtn.classList.toggle('muted', !settings.sound);
  soundBtn.setAttribute('aria-label', settings.sound ? 'Выключить звук' : 'Включить звук');
  soundBtn.title = settings.sound ? 'Звук включён' : 'Звук выключен';
}

function historySub(item) {
  const parts = [LANG_LABELS[item.lang] || item.lang, TEXT_MODE_LABELS[item.textMode] || item.textMode];
  if (item.challenge === 'race') parts.push(item.won ? 'Гонка · победа' : 'Гонка');
  else parts.push(item.challenge + ' сек');
  return parts.join(' · ');
}

function renderHistory() {
  const box = $('historyList');
  box.textContent = '';
  if (!profile.history.length) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.textContent = 'Пока пусто — самое время начать!';
    box.appendChild(empty);
    return;
  }
  for (const item of profile.history.slice(0, 5)) {
    const row = document.createElement('div');
    row.className = 'history-item';

    const flag = document.createElement('span');
    flag.className = 'h-flag';
    flag.dataset.lang = item.lang;
    flag.textContent = LANG_SHORT[item.lang] || '—';

    const main = document.createElement('div');
    main.className = 'h-main';
    const title = document.createElement('strong');
    title.textContent = item.cpm + ' зн/мин';
    const sub = document.createElement('small');
    sub.textContent = historySub(item);
    main.append(title, sub);

    const acc = document.createElement('span');
    acc.className = 'h-acc';
    acc.textContent = item.acc + '%';

    row.append(flag, main, acc);
    box.appendChild(row);
  }
}

function renderProgress() {
  const info = levelInfo(profile.xp);
  const rank = rankFor(info.level);
  $('levelBadge').textContent = String(info.level);
  $('levelRank').textContent = rank.icon + ' ' + rank.name;
  $('levelXp').textContent = info.rem + ' / ' + info.need + ' XP';
  $('xpFill').style.width = Math.min(100, (info.rem / info.need) * 100).toFixed(1) + '%';

  for (const lang of ['ru', 'en', 'mix']) {
    const best = profile.bests[lang];
    const valEl = $('best-' + lang);
    const subEl = $('best-' + lang + '-sub');
    if (best && Number.isFinite(best.cpm)) {
      valEl.textContent = String(best.cpm);
      valEl.classList.remove('empty');
      subEl.textContent = 'точность ' + Math.round(best.acc) + '%';
    } else {
      valEl.textContent = '—';
      valEl.classList.add('empty');
      subEl.textContent = 'нет результата';
    }
  }
  renderHistory();
}

function showScreen(name) {
  game.screen = name;
  $('setupScreen').classList.toggle('hidden', name !== 'setup');
  $('gameScreen').classList.toggle('hidden', name !== 'game');
  document.body.classList.toggle('in-game', name === 'game');
}

function challengeText(challenge, botKey) {
  if (challenge === 'race') {
    const bot = BOTS[botKey] || BOTS.medium;
    return 'Гонка · ' + bot.icon + ' ' + bot.name + ' (' + bot.cpm + ' зн/мин)';
  }
  return challenge + ' сек';
}
