function registerMediaKeys() {
  if (!window.tizen || !window.tizen.tvinputdevice) return;
  for (const name of ['MediaPlay', 'MediaPause', 'MediaPlayPause']) {
    try {
      window.tizen.tvinputdevice.registerKey(name);
    } catch (error) {
      console.warn(name, error.message);
    }
  }
}

const keys = {
  8: 'back', 27: 'back', 10009: 'back',
  13: 'toggle', 32: 'toggle', 10252: 'toggle',
  415: 'play', 19: 'pause',
  37: 'left', 38: 'up', 39: 'right', 40: 'down'
};

function bindRemote(getActions) {
  registerMediaKeys();
  document.addEventListener('keydown', event => {
    const key = keys[event.keyCode];
    const action = getActions()[key];
    if (!action) return;
    event.preventDefault();
    if (event.repeat && (key === 'toggle' || key === 'back')) return;
    action();
  });
}
