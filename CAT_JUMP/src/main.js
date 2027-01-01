import { createPawController } from './Player/controller.js';

const SETTINGS_KEY = 'sneaky_cat_punch_settings_v1';

const state = {
  sound: true,
  vibration: true,
  countdownTimerId: null,
  countdownToken: 0,
  isPlaying: false
};

let pawController = null;

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (typeof saved.sound === 'boolean') state.sound = saved.sound;
    if (typeof saved.vibration === 'boolean') state.vibration = saved.vibration;
  } catch (_) {}
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      sound: state.sound,
      vibration: state.vibration
    }));
  } catch (_) {}
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((el) => {
    el.classList.toggle('screen--active', el.id === id);
  });
}

function syncSettingsButtons() {
  const soundBtn = document.getElementById('toggle-sound');
  const vibBtn = document.getElementById('toggle-vibration');
  if (soundBtn) soundBtn.textContent = `사운드: ${state.sound ? 'ON' : 'OFF'}`;
  if (vibBtn) vibBtn.textContent = `진동: ${state.vibration ? 'ON' : 'OFF'}`;
}

function stopCountdown() {
  state.countdownToken += 1;
  if (state.countdownTimerId !== null) {
    clearTimeout(state.countdownTimerId);
    state.countdownTimerId = null;
  }
  const overlay = document.getElementById('countdown-overlay');
  if (overlay) overlay.hidden = true;
}

function emitGameStart() {
  state.isPlaying = true;
  pawController?.setEnabled(true);
  window.dispatchEvent(new CustomEvent('game:start', {
    detail: {
      sound: state.sound,
      vibration: state.vibration
    }
  }));
}

function runCountdown(onComplete) {
  stopCountdown();
  const token = state.countdownToken;

  const overlay = document.getElementById('countdown-overlay');
  const textEl = document.getElementById('countdown-text');
  if (!overlay || !textEl) {
    onComplete();
    return;
  }

  const steps = ['3', '2', '1', 'Start'];
  let index = 0;

  overlay.hidden = false;

  function showNext() {
    if (token !== state.countdownToken) return;

    if (index >= steps.length) {
      overlay.hidden = true;
      state.countdownTimerId = null;
      onComplete();
      return;
    }

    const label = steps[index];
    textEl.textContent = label;
    textEl.className = 'countdown-text';
    void textEl.offsetWidth;

    if (label === 'Start') {
      textEl.classList.add('countdown-text--start');
    }

    const delay = label === 'Start' ? 650 : 700;
    index += 1;
    state.countdownTimerId = setTimeout(showNext, delay);
  }

  showNext();
}

function startGame() {
  state.isPlaying = false;
  pawController?.setEnabled(false);
  showScreen('game-screen');
  runCountdown(() => {
    emitGameStart();
  });
}

function init() {
  loadSettings();
  syncSettingsButtons();

  pawController = createPawController({
    getSettings: () => ({
      sound: state.sound,
      vibration: state.vibration
    })
  });

  const modal = document.getElementById('settings-modal');

  document.getElementById('btn-play')?.addEventListener('click', () => {
    startGame();
  });

  document.getElementById('countdown-overlay')?.addEventListener('click', () => {
    stopCountdown();
    emitGameStart();
  });

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    if (modal) modal.hidden = false;
  });

  document.getElementById('btn-close-settings')?.addEventListener('click', () => {
    if (modal) modal.hidden = true;
  });

  document.getElementById('toggle-sound')?.addEventListener('click', () => {
    state.sound = !state.sound;
    saveSettings();
    syncSettingsButtons();
  });

  document.getElementById('toggle-vibration')?.addEventListener('click', () => {
    state.vibration = !state.vibration;
    saveSettings();
    syncSettingsButtons();
  });

  document.getElementById('btn-exit')?.addEventListener('click', () => {
    stopCountdown();
    state.isPlaying = false;
    pawController?.setEnabled(false);
    window.close();
    showScreen('exit-screen');
  });

  document.getElementById('btn-back-menu')?.addEventListener('click', () => {
    stopCountdown();
    state.isPlaying = false;
    pawController?.setEnabled(false);
    showScreen('main-menu');
  });

  document.getElementById('btn-reenter')?.addEventListener('click', () => {
    showScreen('main-menu');
  });

  window.addEventListener('game:end', () => {
    stopCountdown();
    state.isPlaying = false;
    pawController?.setEnabled(false);
  });
}

init();