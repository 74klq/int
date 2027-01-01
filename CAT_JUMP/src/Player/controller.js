const PUNCH_DURATION_MS = 140;
const PUNCH_COOLDOWN_MS = 95;

function detectTouchDevice() {
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const touchPoints =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return coarsePointer || touchPoints;
}

export function createPawController(options = {}) {
  const {
    onPunch = null,
    getSettings = () => ({ sound: true, vibration: true }),
    padMode = 'auto'
  } = options;

  const pawsRoot = document.querySelector('#game-screen .game-paws');
  const buttons = {
    left: document.getElementById('btn-paw-left'),
    right: document.getElementById('btn-paw-right')
  };

  const timers = {
    left: null,
    right: null
  };

  const lastPunchAt = {
    left: 0,
    right: 0
  };

  let enabled = false;
  let currentPadMode = padMode;

  const coarseMediaQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)')
      : null;

  function applyPadVisibility() {
    if (!pawsRoot) return;

    if (currentPadMode === 'show' || currentPadMode === 'hide') {
      pawsRoot.dataset.pad = currentPadMode;
      return;
    }

    pawsRoot.dataset.pad = detectTouchDevice() ? 'show' : 'hide';
  }

  function setPadMode(nextMode = 'auto') {
    currentPadMode = nextMode;
    applyPadVisibility();
  }

  function triggerHaptic() {
    const settings = getSettings();
    if (!settings?.vibration) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(22);
    }
  }

  function punch(side) {
    if (!enabled) return;
    if (side !== 'left' && side !== 'right') return;

    const now = performance.now();
    if (now - lastPunchAt[side] < PUNCH_COOLDOWN_MS) return;
    lastPunchAt[side] = now;

    const btn = buttons[side];
    if (!btn) return;

    if (timers[side] !== null) {
      clearTimeout(timers[side]);
    }

    btn.classList.remove('is-punching');
    void btn.offsetWidth;
    btn.classList.add('is-punching');

    triggerHaptic();

    const detail = { side, timestamp: now };
    window.dispatchEvent(new CustomEvent('player:punch', { detail }));
    if (typeof onPunch === 'function') {
      onPunch(detail);
    }

    timers[side] = setTimeout(() => {
      btn.classList.remove('is-punching');
      timers[side] = null;
    }, PUNCH_DURATION_MS);
  }

  function handlePointerDown(side) {
    return (event) => {
      event.preventDefault();
      punch(side);
    };
  }

  function handleKeyDown(event) {
    if (!enabled || event.repeat) return;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      punch('left');
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      punch('right');
    }
  }

  const leftHandler = handlePointerDown('left');
  const rightHandler = handlePointerDown('right');

  buttons.left?.addEventListener('pointerdown', leftHandler, { passive: false });
  buttons.right?.addEventListener('pointerdown', rightHandler, { passive: false });
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('resize', applyPadVisibility);
  coarseMediaQuery?.addEventListener('change', applyPadVisibility);

  applyPadVisibility();

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (!enabled) {
      (['left', 'right']).forEach((side) => {
        if (timers[side] !== null) {
          clearTimeout(timers[side]);
          timers[side] = null;
        }
        buttons[side]?.classList.remove('is-punching');
      });
    }
  }

  function setSkin(skinName) {
    if (pawsRoot && skinName) {
      pawsRoot.dataset.skin = skinName;
    }
  }

  function destroy() {
    setEnabled(false);
    buttons.left?.removeEventListener('pointerdown', leftHandler);
    buttons.right?.removeEventListener('pointerdown', rightHandler);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('resize', applyPadVisibility);
    coarseMediaQuery?.removeEventListener('change', applyPadVisibility);
  }

  return {
    punch,
    setEnabled,
    setSkin,
    setPadMode,
    destroy
  };
}