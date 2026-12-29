(function () {
  'use strict';

  const library = document.querySelector('nav');
  const grid = document.getElementById('list');
  const libraryTiles = document.getElementById('library-tiles');
  const topTiles = document.getElementById('top-tiles');
  const tile = document.getElementById('tile').content.firstElementChild;
  const video = document.querySelector('video');
  const panel = document.querySelector('main');
  const status = document.getElementById('status');
  const action = document.getElementById('action');
  const elapsed = document.getElementById('elapsed');
  const duration = document.getElementById('duration');
  const progress = document.getElementById('progress');
  const columns = 3;
  let selected = 0;
  let timer;
  let suspended = false;
  let resumePlaying = false;
  let restoreAt = 0;
  let session = 0;
  let lastSecond = -1;
  let lastDuration = -1;

  const buttons = clips.map((clip, index) => {
    const button = tile.cloneNode(true);
    button.querySelector('img').src = clip.thumbnail;
    button.querySelector('strong').textContent = clip.title;
    button.querySelector('small').textContent = clip.source;
    button.querySelector('.duration').textContent = clip.duration;
    button.value = index;
    const section = topVideos.includes(clip) ? topTiles : libraryTiles;
    section.appendChild(button);
    return button;
  });
  document.getElementById('top-videos').hidden = !topTiles.childElementCount;

  // Each flex container starts a new row, even after a partial row.
  const rows = [];
  [libraryTiles, topTiles].forEach(section => {
    const tiles = Array.from(section.children);
    for (let i = 0; i < tiles.length; i += columns) {
      rows.push(tiles.slice(i, i + columns));
    }
  });

  // Two listeners cover the grid regardless of the number of clips.
  grid.addEventListener('focus', event => {
    if (event.target.tagName === 'BUTTON') selected = Number(event.target.value);
  }, true);
  grid.onclick = event => {
    const button = event.target.closest('button');
    if (button) openClip(Number(button.value));
  };

  function move(dx, dy) {
    const current = buttons[selected];
    if (!current) return;
    const row = rows.findIndex(items => items.includes(current));
    const target = rows[row + dy];
    if (!target) return;
    const column = rows[row].indexOf(current);
    const next = target[dy ? Math.min(column, target.length - 1) : column + dx];
    if (next) next.focus();
  }

  function openClip(index) {
    if (!clips[index]) return;
    selected = index;
    const clip = clips[index];
    library.hidden = true;
    panel.hidden = video.hidden = false;
    panel.classList.remove('hidden');
    panel.querySelector('h1').textContent = clip.title;
    video.setAttribute('aria-label', clip.title);
    timeline(0, 0);
    play();
  }

  function loadClip(shouldPlay) {
    status.textContent = 'Loading';
    action.textContent = shouldPlay ? 'Pause' : 'Play';
    video.preload = shouldPlay ? 'auto' : 'metadata';
    video.src = clips[selected].url;
  }

  function releaseVideo() {
    // Ignore promises from an interrupted play, even if a new clip is already open.
    session++;
    clearTimeout(timer);
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  function showLibrary() {
    panel.hidden = video.hidden = true;
    suspended = false;
    restoreAt = 0;
    releaseVideo();
    library.hidden = false;
    buttons[selected].focus();
  }

  function reveal() {
    clearTimeout(timer);
    panel.classList.remove('hidden');
    refreshTimeline();
    if (!video.paused && !video.error) {
      timer = setTimeout(() => panel.classList.add('hidden'), 4000);
    }
  }

  function update() {
    if (video.hidden || suspended || !video.hasAttribute('src')) return;
    if (video.error) {
      releaseVideo();
      status.textContent = 'Video unavailable';
      action.textContent = 'Retry';
    } else {
      status.textContent = video.paused ? 'Paused' : 'Now playing';
      action.textContent = video.paused ? 'Play' : 'Pause';
    }
    reveal();
  }

  function time(seconds) {
    return Math.floor(seconds / 60) + ':' + ('0' + Math.floor(seconds % 60)).slice(-2);
  }

  function timeline(position, length) {
    const second = Math.floor(position);
    if (second !== lastSecond) elapsed.textContent = time(second);
    if (length !== lastDuration) duration.textContent = time(length);
    lastSecond = second;
    lastDuration = length;
    progress.style.transform = 'scaleX(' + (length ? position / length : 0) + ')';
  }

  function refreshTimeline() {
    if (video.hidden || suspended || panel.classList.contains('hidden')) return;
    if (Number.isFinite(video.duration)) timeline(video.currentTime, video.duration);
  }

  function play() {
    if (suspended) return;
    if (!video.hasAttribute('src')) loadClip(true);
    const current = session;
    const result = video.play();
    if (result) result.catch(() => {
      if (current === session) update();
    });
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
    left: () => move(-1, 0),
    right: () => move(1, 0),
    up: () => move(0, -1),
    down: () => move(0, 1),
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
    if (document.hidden && !suspended && video.hasAttribute('src')) {
      suspended = true;
      resumePlaying = !video.paused && !video.error;
      // Keep a pending seek if another interruption precedes loadedmetadata.
      if (!restoreAt) restoreAt = video.currentTime;
      releaseVideo();
    } else if (!document.hidden && suspended) {
      suspended = false;
      panel.classList.remove('hidden');
      if (resumePlaying) play();
      else loadClip(false);
    }
  });
  panel.onclick = event => event.target.id === 'back' ? showLibrary() : toggle();
  video.onplaying = video.onpause = video.onerror = update;
  video.onloadedmetadata = () => {
    if (video.hidden || suspended || !video.hasAttribute('src')) return;
    if (restoreAt && Number.isFinite(video.duration)) {
      try {
        video.currentTime = Math.min(restoreAt, video.duration);
      } catch (error) {
        console.warn('Cannot restore playback position', error.message);
      }
    }
    restoreAt = 0;
    if (video.paused) update();
    else refreshTimeline();
  };
  video.ontimeupdate = refreshTimeline;
  if (rows.length) rows[0][0].focus();
})();
