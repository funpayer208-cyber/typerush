'use strict';

/* ============================================================
   ТайпРаш — ядро: раскладки, профиль, генерация текста, звук
   ============================================================ */

/* ---------- Раскладки: символ -> клавиша и Shift ---------- */

const LAYOUTS = {
  ru: { byChar: Object.create(null), byCode: Object.create(null) },
  en: { byChar: Object.create(null), byCode: Object.create(null) }
};

(function buildLayouts() {
  for (const lang of ['ru', 'en']) {
    for (const row of KEY_ROWS) {
      for (const key of row) {
        if (key.special) continue;
        const normal = key[lang][0];
        const shifted = key[lang][1];
        LAYOUTS[lang].byCode[key.code] = [normal, shifted];
        LAYOUTS[lang].byChar[normal] = { code: key.code, shift: false, finger: key.finger };
        if (shifted && shifted !== normal) {
          LAYOUTS[lang].byChar[shifted] = { code: key.code, shift: true, finger: key.finger };
        }
      }
    }
    LAYOUTS[lang].byChar[' '] = { code: 'Space', shift: false, finger: 'thumb' };
    LAYOUTS[lang].byCode['Space'] = [' ', ' '];
  }
})();

const SPECIAL_LABELS = { backspace: '⌫', tab: 'Tab', caps: 'Caps', enter: 'Enter', shift: 'Shift' };

function specialLabel(def, lang) {
  if (def.special === 'space') return lang === 'ru' ? 'пробел' : 'space';
  return SPECIAL_LABELS[def.special] || '';
}

function isCyrillic(ch) { return /[А-Яа-яЁё]/.test(ch); }
function isLatin(ch) { return /[A-Za-z]/.test(ch); }

/* ---------- Настройки и профиль (localStorage) ---------- */

const STORAGE_KEY = 'typerush.v1';

const DEFAULT_SETTINGS = {
  lang: 'ru',
  textMode: 'words',
  challenge: '30',
  bot: 'medium',
  keyboard: true,
  sound: true
};

const ALLOWED_VALUES = {
  lang: ['ru', 'en', 'mix'],
  textMode: ['words', 'phrases'],
  challenge: ['15', '30', '60', 'race'],
  bot: ['easy', 'medium', 'hard']
};

const settings = { ...DEFAULT_SETTINGS };
const profile = { xp: 0, bests: {}, history: [] };

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return;
    if (data.settings && typeof data.settings === 'object') {
      for (const key of Object.keys(DEFAULT_SETTINGS)) {
        const value = data.settings[key];
        if (key === 'keyboard' || key === 'sound') {
          if (typeof value === 'boolean') settings[key] = value;
        } else if (ALLOWED_VALUES[key] && ALLOWED_VALUES[key].includes(String(value))) {
          settings[key] = String(value);
        }
      }
    }
    if (data.profile && typeof data.profile === 'object') {
      const xp = Number(data.profile.xp);
      profile.xp = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
      profile.bests = data.profile.bests && typeof data.profile.bests === 'object' ? data.profile.bests : {};
      profile.history = Array.isArray(data.profile.history) ? data.profile.history.slice(0, 30) : [];
    }
  } catch (err) { /* localStorage недоступен — просто играем без сохранения */ }
}

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, profile }));
  } catch (err) { /* игнорируем */ }
}

/* ---------- Уровень и звания ---------- */

function levelInfo(xp) {
  let level = 1;
  let rem = Math.max(0, Math.floor(xp));
  let need = 200;
  while (rem >= need) {
    rem -= need;
    level++;
    need = 200 + (level - 1) * 150;
  }
  return { level, rem, need };
}

function rankFor(level) {
  for (const rank of RANKS) {
    if (level >= rank.level) return rank;
  }
  return RANKS[RANKS.length - 1];
}

/* ---------- Генерация текста для тренировки ---------- */

function randInt(n) { return Math.floor(Math.random() * n); }

function generateTest() {
  const lang = settings.lang;
  const textMode = settings.textMode;
  const race = settings.challenge === 'race';
  const duration = race ? 0 : Number(settings.challenge);
  const tokens = [];
  let totalChars = 0;

  const add = (text, l) => {
    totalChars += text.length + (tokens.length ? 1 : 0);
    tokens.push({ text, lang: l });
  };

  if (textMode === 'words') {
    const wantChars = race ? 0 : Math.ceil((duration / 60) * 750 + 150);
    const maxWords = race ? 15 : 600;
    const prev = { ru: '', en: '' };
    while (tokens.length < maxWords && (race || totalChars < wantChars)) {
      const l = lang === 'mix' ? (Math.random() < 0.5 ? 'ru' : 'en') : lang;
      const list = l === 'ru' ? WORDS_RU : WORDS_EN;
      let word = list[randInt(list.length)];
      for (let i = 0; i < 6 && word === prev[l]; i++) word = list[randInt(list.length)];
      prev[l] = word;
      add(word, l);
    }
  } else {
    const wantChars = race ? 90 : Math.ceil((duration / 60) * 700 + 150);
    const prevIdx = { ru: -1, en: -1 };
    let lastLang = null;
    while (totalChars < wantChars) {
      let l = lang === 'mix' ? (Math.random() < 0.5 ? 'ru' : 'en') : lang;
      if (lang === 'mix' && l === lastLang) l = l === 'ru' ? 'en' : 'ru';
      const list = l === 'ru' ? PHRASES_RU : PHRASES_EN;
      let idx = randInt(list.length);
      for (let i = 0; i < 8 && idx === prevIdx[l]; i++) idx = randInt(list.length);
      prevIdx[l] = idx;
      lastLang = l;
      add(list[idx], l);
      if (race && tokens.length >= 5) break;
    }
  }

  let full = '';
  const langByPos = [];
  const wordRanges = [];

  tokens.forEach((tok, i) => {
    if (i > 0) {
      full += ' ';
      langByPos.push(tokens[i - 1].lang);
    }
    const start = full.length;
    for (const ch of tok.text) {
      full += ch;
      langByPos.push(tok.lang);
    }
    tok.start = start;
    tok.end = full.length - 1;
    wordRanges.push({ start, end: tok.end, lang: tok.lang });
  });

  return {
    tokens,
    full,
    langByPos,
    wordRanges,
    totalChars: full.length,
    race,
    duration,
    bot: race ? BOTS[settings.bot] : null
  };
}

/* ---------- Форматирование ---------- */

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function formatRoundedClock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function formatAccuracy(acc) {
  const r = Math.round(acc);
  return (Math.abs(acc - r) < 0.05 ? String(r) : acc.toFixed(1)) + '%';
}

function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function charLabel(ch) {
  if (ch === ' ') return 'пробел';
  if (ch === '\n') return '↵';
  return ch;
}

/* ---------- Звук (Web Audio, без внешних файлов) ---------- */

let audioCtx = null;

function ensureAudio() {
  if (!settings.sound) return null;
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (err) {
    return null;
  }
}

function tone(freq, dur, type, gain, delay, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function playKeySound(kind) {
  if (!settings.sound) return;
  const jitter = 0.94 + Math.random() * 0.12;
  if (kind === 'space') tone(520 * jitter, 0.05, 'sine', 0.055);
  else if (kind === 'correct') tone(740 * jitter, 0.035, 'triangle', 0.04);
  else tone(150, 0.14, 'sawtooth', 0.06, 0, 90);
}

function playFinishSound(kind) {
  if (!settings.sound) return;
  if (kind === 'lost') {
    tone(320, 0.18, 'triangle', 0.06, 0, 230);
    tone(220, 0.3, 'triangle', 0.06, 0.14, 150);
    return;
  }
  const notes = kind === 'win'
    ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
    : [523.25, 659.25, 783.99];
  notes.forEach((freq, i) => {
    tone(freq, i === notes.length - 1 ? 0.32 : 0.14, 'triangle', 0.07, i * 0.09);
  });
}

/* ---------- График скорости ---------- */

function drawSpeedChart(canvas, samples) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.round(rect.width || 560));
  const h = 132;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const n = samples.length;
  if (!n) return;

  const padL = 40;
  const padR = 14;
  const padT = 12;
  const padB = 24;
  const peak = Math.max(60, Math.max.apply(null, samples));
  const maxV = Math.ceil(peak / 20) * 20;
  const x = (i) => padL + (w - padL - padR) * (n === 1 ? 0.5 : i / (n - 1));
  const y = (v) => padT + (h - padT - padB) * (1 - v / maxV);

  ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  for (const frac of [0, 0.5, 1]) {
    const v = Math.round(maxV * frac);
    const yy = Math.round(y(v)) + 0.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, .14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, yy);
    ctx.lineTo(w - padR, yy);
    ctx.stroke();
    ctx.fillStyle = 'rgba(148, 163, 184, .7)';
    ctx.textAlign = 'right';
    ctx.fillText(String(v), padL - 7, yy);
  }

  const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
  grad.addColorStop(0, 'rgba(56, 189, 248, .34)');
  grad.addColorStop(1, 'rgba(129, 140, 248, 0)');

  ctx.beginPath();
  ctx.moveTo(x(0), y(samples[0]));
  for (let i = 1; i < n; i++) ctx.lineTo(x(i), y(samples[i]));
  ctx.lineTo(x(n - 1), h - padB);
  ctx.lineTo(x(0), h - padB);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x(0), y(samples[0]));
  for (let i = 1; i < n; i++) ctx.lineTo(x(i), y(samples[i]));
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(56, 189, 248, .6)';
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.shadowBlur = 0;

  if (n <= 40) {
    ctx.fillStyle = 'rgba(224, 242, 254, .85)';
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(x(i), y(samples[i]), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x(n - 1), y(samples[n - 1]), 4, 0, Math.PI * 2);
  ctx.fillStyle = '#e0f2fe';
  ctx.fill();

  ctx.fillStyle = 'rgba(148, 163, 184, .7)';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('1 с', padL, h - padB + 7);
  ctx.textAlign = 'right';
  ctx.fillText(n + ' с', w - padR, h - padB + 7);
}
