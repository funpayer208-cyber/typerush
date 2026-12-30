'use strict';

/* ============================================================
   ТайпРаш — события и запуск приложения
   ============================================================ */

function onKeyDown(e) {
  if (e.isComposing || e.keyCode === 229) return;

  if (resultOpen) {
    if (e.key === 'Enter') {
      const active = document.activeElement;
      if (active && active.id === 'settingsBtn') return; // пусть кнопка сработает сама
      e.preventDefault();
      startTest();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      goSetup();
    }
    return;
  }

  if (game.screen === 'setup') {
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      startTest();
    }
    return;
  }

  if (game.phase === 'armed' || game.phase === 'running') {
    if (e.key === 'Escape') {
      e.preventDefault();
      goSetup();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace' || e.key === 'Tab') {
      e.preventDefault();
      return;
    }
    if (e.key.length !== 1) return;
    e.preventDefault();
    if (e.repeat) return;
    handleChar(e);
  }
}

function bindEvents() {
  window.addEventListener('keydown', onKeyDown);

  $('startBtn').addEventListener('click', startTest);
  $('againBtn').addEventListener('click', startTest);
  $('settingsBtn').addEventListener('click', goSetup);
  $('quitBtn').addEventListener('click', goSetup);

  $('soundBtn').addEventListener('click', () => {
    settings.sound = !settings.sound;
    saveStore();
    syncSettingsUI();
    if (settings.sound) {
      ensureAudio();
      tone(660, 0.09, 'triangle', 0.05);
    }
  });

  document.querySelectorAll('.seg').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || !seg.contains(btn)) return;
      const key = seg.dataset.setting;
      if (!key || settings[key] === btn.dataset.value) return;
      settings[key] = btn.dataset.value;
      saveStore();
      syncSettingsUI();
    });
  });

  $('keyboardToggle').addEventListener('change', (e) => {
    settings.keyboard = e.target.checked;
    saveStore();
  });

  window.addEventListener('resize', () => {
    if (game.screen === 'game' && (game.phase === 'armed' || game.phase === 'running')) {
      updateScroll();
    }
    if (resultOpen && game.result && game.result.samples.length >= 2) {
      drawSpeedChart($('speedChart'), game.result.samples);
    }
  });
}

function init() {
  loadSaved();
  buildKeyboard();
  labelKeyboard('ru');
  syncSettingsUI();
  renderProgress();
  bindEvents();
}

init();
