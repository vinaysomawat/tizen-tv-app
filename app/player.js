(function () {
  'use strict';

  const library = document.querySelector('nav');
  const grid = document.getElementById('list');
  const tile = document.getElementById('tile').content.firstElementChild;
  const video = document.querySelector('video');
  const panel = document.querySelector('main');
  const status = document.getElementById('status');
  const action = document.getElementById('action');
  const columns = 3;
  let selected = 0;
  let timer;
  let resume = false;

  clips.forEach((clip, index) => {
    const button = tile.cloneNode(true);
    button.querySelector('img').src = clip.thumbnail;
    button.querySelector('strong').textContent = clip.title;
    button.querySelector('small').textContent = clip.source;
    button.querySelector('.duration').textContent = clip.duration;
    button.onfocus = () => { selected = index; };
    button.onclick = () => openClip(index);
    grid.appendChild(button);
  });

  function move(offset) {
    const next = grid.children[selected + offset];
    if (next) next.focus();
  }

  function openClip(index) {
    selected = index;
    const clip = clips[index];
    library.hidden = true;
    panel.hidden = video.hidden = false;
    panel.classList.remove('hidden');
    panel.querySelector('h1').textContent = clip.title;
    status.textContent = 'Loading';
    action.textContent = 'Pause';
    timeline(0, 0);
    video.setAttribute('aria-label', clip.title);
    video.src = clip.url;
    play();
  }

  function showLibrary() {
    clearTimeout(timer);
    resume = false;
    panel.hidden = video.hidden = true;
    video.pause();
    video.removeAttribute('src');
    video.load();
    library.hidden = false;
    grid.children[selected].focus();
  }

  function reveal() {
    clearTimeout(timer);
    panel.classList.remove('hidden');
    if (!video.paused && !video.error) {
      timer = setTimeout(() => panel.classList.add('hidden'), 4000);
    }
  }

  function update() {
    if (video.hidden) return;
    status.textContent = video.error ? 'Video unavailable' : video.paused ? 'Paused' : 'Now playing';
    action.textContent = video.error ? 'Retry' : video.paused ? 'Play' : 'Pause';
    reveal();
  }

  function time(seconds) {
    return Math.floor(seconds / 60) + ':' + ('0' + Math.floor(seconds % 60)).slice(-2);
  }

  function timeline(elapsed, duration) {
    document.getElementById('elapsed').textContent = time(elapsed);
    document.getElementById('duration').textContent = time(duration);
    document.getElementById('progress').style.width = (duration ? 100 * elapsed / duration : 0) + '%';
  }

  function play() {
    if (video.error) {
      status.textContent = 'Loading';
      video.load();
    }
    const result = video.play();
    if (result) result.catch(update);
  }

  function toggle() {
    if (video.paused || video.error) play();
    else video.pause();
  }

  function seek(offset) {
    if (Number.isFinite(video.duration)) {
      video.currentTime = Math.max(0, Math.min(video.duration - 0.05, video.currentTime + offset));
    }
    reveal();
  }

  const libraryKeys = {
    left: () => selected % columns > 0 && move(-1),
    right: () => selected % columns < columns - 1 && move(1),
    up: () => move(-columns),
    down: () => move(columns),
    toggle: () => openClip(selected),
    play: () => openClip(selected),
    back: () => {
      if (window.tizen) window.tizen.application.getCurrentApplication().exit();
    }
  };
  const playerKeys = {
    back: showLibrary, toggle, play, pause: () => video.pause(),
    left: () => seek(-5), right: () => seek(5), up: reveal, down: reveal
  };
  bindRemote(() => library.hidden ? playerKeys : libraryKeys);

  document.addEventListener('visibilitychange', () => {
    if (video.hidden) return;
    if (document.hidden) {
      resume = !video.paused;
      video.pause();
    } else if (resume) play();
  });
  panel.onclick = event => event.target.id === 'back' ? showLibrary() : toggle();
  video.onplaying = video.onpause = video.onerror = update;
  video.onloadedmetadata = video.ontimeupdate = () => {
    if (Number.isFinite(video.duration)) timeline(video.currentTime, video.duration);
  };
  grid.children[0].focus();
})();
