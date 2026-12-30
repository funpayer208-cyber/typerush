'use strict';

/* ============================================================
   ТайпРаш — окно результатов
   ============================================================ */

function showResult(res) {
  resultOpen = true;
  clearKeyHighlights();
  $('keyHint').textContent = '';
  const meta = res.meta;

  let emoji, title, sub;
  if (res.reason === 'win') {
    emoji = '🏁';
    title = 'Победа в гонке!';
    sub = 'Ты обогнал ' + meta.botIcon + ' ' + meta.botName + ' · ' + TEXT_MODE_LABELS[meta.textMode] + ' · ' + LANG_LABELS[meta.lang];
  } else if (res.reason === 'lost') {
    emoji = '😅';
    title = 'Соперник оказался быстрее';
    sub = 'Пройдено ' + res.progressPct + '% дистанции · ' + meta.botName + ' бежит со скоростью ' + meta.botCpm + ' зн/мин';
  } else if (res.reason === 'complete') {
    emoji = '🎉';
    title = 'Текст пройден!';
    sub = challengeText(meta.challenge, meta.botKey) + ' · ' + TEXT_MODE_LABELS[meta.textMode] + ' · ' + LANG_LABELS[meta.lang];
  } else {
    emoji = '⏱️';
    title = 'Время вышло!';
    sub = challengeText(meta.challenge, meta.botKey) + ' · ' + TEXT_MODE_LABELS[meta.textMode] + ' · ' + LANG_LABELS[meta.lang];
  }

  $('resultEmoji').textContent = emoji;
  $('resultTitle').textContent = title;
  $('resultSub').textContent = sub;
  $('recordBadge').classList.toggle('hidden', !res.isRecord);
  $('levelUpBadge').classList.toggle('hidden', !res.leveledUp);

  $('resSpeed').textContent = String(Math.round(res.cpm));
  $('resWpm').textContent = '≈ ' + Math.round(res.cpm / 5) + ' WPM';
  $('resAcc').textContent = formatAccuracy(res.accuracy);
  $('resTimeLabel').textContent = 'Время';
  $('resTime').textContent = formatRoundedClock(res.elapsed);
  $('resErrors').textContent = String(res.errors);
  $('resCombo').textContent = String(res.maxCombo);
  $('resConsistency').textContent = res.consistency === null ? '—' : Math.round(res.consistency) + '%';
  $('resChars').textContent = String(res.correct);
  $('resXp').textContent = '+' + res.xpGain + ' XP';

  const info = res.levelInfo;
  const rank = rankFor(info.level);
  $('xpLevelText').textContent = 'Ур. ' + info.level + ' · ' + rank.icon + ' ' + rank.name + (res.leveledUp ? ' · новый уровень!' : '');
  $('xpProgressText').textContent = info.rem + ' / ' + info.need + ' XP';

  // Частые ошибки
  const list = $('mistakesList');
  list.textContent = '';
  const pairs = Array.from(res.errorPairs.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  if (pairs.length) {
    $('mistakesWrap').classList.remove('hidden');
    for (const entry of pairs) {
      const parts = String(entry[0]).split('\u0000');
      const chip = document.createElement('span');
      chip.className = 'mistake';
      const exp = document.createElement('kbd');
      exp.textContent = charLabel(parts[0] || ' ');
      const arrow = document.createElement('span');
      arrow.textContent = '→';
      const typed = document.createElement('kbd');
      typed.textContent = charLabel(parts[1] || ' ');
      const count = document.createElement('em');
      count.textContent = '×' + entry[1];
      chip.append(exp, arrow, typed, count);
      list.appendChild(chip);
    }
  } else {
    $('mistakesWrap').classList.add('hidden');
  }

  // Показываем окно, затем рисуем график (нужны реальные размеры canvas)
  $('resultOverlay').classList.remove('hidden');
  document.body.classList.add('no-scroll');

  if (res.samples.length >= 2) {
    $('chartWrap').classList.remove('hidden');
    drawSpeedChart($('speedChart'), res.samples);
  } else {
    $('chartWrap').classList.add('hidden');
  }

  // Плавно заполняем полосу опыта
  const fill = $('resXpFill');
  const pct = Math.min(100, (info.rem / info.need) * 100).toFixed(1) + '%';
  fill.style.transition = 'none';
  fill.style.width = '0%';
  void fill.offsetWidth;
  fill.style.transition = '';
  fill.style.width = pct;

  setTimeout(() => {
    if (resultOpen) $('againBtn').focus({ preventScroll: true });
  }, 60);
}

function hideResult() {
  resultOpen = false;
  $('resultOverlay').classList.add('hidden');
  document.body.classList.remove('no-scroll');
}
