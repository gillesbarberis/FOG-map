import { formatTime, clampTime, activeTracks } from './model.mjs';

const $ = id => document.getElementById(id);
const audio = $('audio');
const play = $('play');
const seek = $('seek');
const status = $('player-status');
const canvas = $('waveform');
let mix;
let sourceUrl = null;
let peaks = [];
let pendingSeek = null;
let bufferingTimer = null;
let scrubbing = false;
let lastActive = '';
let selectedTrack = null;

function externalLink(name, url, className = '') {
  const link = document.createElement('a');
  link.textContent = name;
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = className;
  return link;
}
function layoutMarkers() {
  if (!mix) return;
  const rail = $('track-markers');
  const width = rail.getBoundingClientRect().width;
  if (!width) return;
  const ends = [];
  rail.querySelectorAll('.track-dot').forEach(button => {
    const track = mix.tracks.find(track => track.id === Number(button.dataset.trackId));
    const x = track.start / mix.duration * width;
    let lane = ends.findIndex(end => x - end >= 32);
    if (lane < 0) lane = ends.length;
    ends[lane] = x;
    button.style.setProperty('--marker-lane', lane);
  });
  rail.style.height = `${Math.max(1, ends.length) * 32}px`;
  if (selectedTrack) positionPopup(selectedTrack);
}
function positionPopup(track) {
  const area = $('marker-area');
  const panel = $('track-popup');
  const width = area.getBoundingClientRect().width;
  const panelWidth = panel.getBoundingClientRect().width;
  const anchor = track.start / mix.duration * width;
  const left = Math.max(0, Math.min(anchor - panelWidth / 2, width - panelWidth));
  panel.style.marginLeft = `${left}px`;
  panel.style.setProperty('--pointer-x', `${Math.max(14, Math.min(anchor - left, panelWidth - 14))}px`);
}
function closeTrackInfo(returnFocus = false) {
  const selected = document.querySelector('.track-dot[aria-expanded="true"]');
  if (selected) selected.setAttribute('aria-expanded', 'false');
  $('track-popup').hidden = true;
  $('ghost-profile').removeAttribute('src');
  selectedTrack = null;
  if (returnFocus && selected) selected.focus();
}
function showGhostProfile(track, index) {
  const producer = track.producers[index];
  const name = track.id === 16 ? 'Gilles Barberis' : producer.name;
  $('ghost-profile').title = `${name} on Ghost Collective`;
  $('ghost-profile').src = producer.url;
  $('open-ghost-profile').href = producer.url;
  $('open-ghost-profile').setAttribute('aria-label', `Open ${name} on Ghost Collective in a new tab`);
  $('profile-name').textContent = name;
  $('profile-choices').querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
}
function openTrackInfo(track, button) {
  if (selectedTrack?.id === track.id) { closeTrackInfo(); return; }
  document.querySelectorAll('.track-dot').forEach(dot => dot.setAttribute('aria-expanded', String(dot === button)));
  selectedTrack = track;
  $('track-info-time').textContent = formatTime(track.start);
  const artistCredit = track.credits ? `${track.artist} (${track.credits})` : track.artist;
  $('track-info-title').textContent = `${artistCredit} – ${track.title}${track.releaseNote ? ` [${track.releaseNote}]` : ''}`;
  $('profile-choices').replaceChildren();
  $('profile-choices').hidden = track.producers.length < 2;
  track.producers.forEach((producer, index) => {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.textContent = producer.name;
    choice.setAttribute('aria-pressed', String(index === 0));
    choice.addEventListener('click', () => showGhostProfile(track, index));
    $('profile-choices').append(choice);
  });
  $('play-track').textContent = `Play from ${formatTime(track.start)}`;
  $('play-track').disabled = !sourceUrl;
  $('track-popup').hidden = false;
  showGhostProfile(track, 0);
  positionPopup(track);
}
function bindMarkers() {
  document.querySelectorAll('.track-dot').forEach(button => {
    const track = mix.tracks.find(track => track.id === Number(button.dataset.trackId));
    button.addEventListener('click', () => openTrackInfo(track, button));
  });
  $('close-track-popup').addEventListener('click', () => closeTrackInfo(true));
  $('play-track').addEventListener('click', () => { if (selectedTrack) seekTo(selectedTrack.start, true); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && selectedTrack) closeTrackInfo(true); });
  document.addEventListener('click', event => { if (selectedTrack && !$('marker-area').contains(event.target)) closeTrackInfo(); });
  layoutMarkers();
}
function drawWaveform(seconds) {
  if (!mix) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(rect.width * dpr);
  const height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  if (!context || !width) return;
  context.clearRect(0, 0, width, height);
  const progress = seconds / mix.duration;
  const columns = Math.max(1, Math.floor(rect.width / 3));
  if (peaks.length) {
    for (let i = 0; i < columns; i++) {
      const from = Math.floor(i / columns * peaks.length);
      const to = Math.max(from + 1, Math.floor((i + 1) / columns * peaks.length));
      let level = 0;
      for (let j = from; j < to; j++) level = Math.max(level, peaks[j]);
      const bar = Math.max(2 * dpr, level * height * .88);
      context.fillStyle = i / columns <= progress ? '#e2bd7c' : '#68859b';
      context.fillRect(i / columns * width, (height - bar) / 2, Math.max(dpr, width / columns - dpr), bar);
    }
  } else {
    context.fillStyle = '#344b5c';
    context.fillRect(0, height / 2, width, dpr);
  }
  context.fillStyle = '#ffd17e';
  context.fillRect(Math.min(width - dpr, progress * width), 0, dpr, height);
}
function update(seconds = audio.currentTime) {
  if (!mix) return;
  const time = clampTime(seconds, mix.duration);
  $('clock').replaceChildren(document.createTextNode(`${formatTime(time)} `));
  const total = document.createElement('span');
  total.textContent = `/ ${formatTime(mix.duration)}`;
  $('clock').append(total);
  seek.value = time;
  seek.setAttribute('aria-valuetext', `${formatTime(time)} of ${formatTime(mix.duration)}`);
  const active = activeTracks(mix.tracks, time);
  const key = active.map(track => track.id).join(',');
  if (lastActive !== key) {
    lastActive = key;
    document.querySelectorAll('[data-track-id]').forEach(element => {
      element.toggleAttribute('data-current', active.some(track => track.id === Number(element.dataset.trackId)));
    });
    const current = active[active.length - 1] || mix.tracks.slice().reverse().find(track => track.start <= time) || mix.tracks[0];
    $('now-playing').replaceChildren(document.createTextNode(current.artist));
    const title = document.createElement('span');
    title.textContent = ` — ${current.title}`;
    $('now-playing').append(title);
  }
  drawWaveform(time);
}
function stopBufferingTimer() {
  clearTimeout(bufferingTimer);
  bufferingTimer = null;
}
function showPlaybackNotice(message) {
  status.replaceChildren(document.createTextNode(message));
  if (sourceUrl) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'play-track';
    retry.textContent = audio.currentSrc === new URL(sourceUrl, document.baseURI).href ? 'Retry MP3' : 'Play original MP3';
    retry.addEventListener('click', () => {
      pendingSeek = pendingSeek ?? audio.currentTime;
      audio.src = sourceUrl;
      playAudio();
    });
    status.append(' ', retry);
    if (mix.audioDownloadUrl) status.append(' ', externalLink('Download MP3', mix.audioDownloadUrl));
  }
  status.hidden = false;
}
function watchBuffering() {
  if (bufferingTimer !== null) return;
  bufferingTimer = setTimeout(() => {
    bufferingTimer = null;
    if (!audio.paused && (audio.seeking || audio.readyState < 3)) {
      showPlaybackNotice('Audio is taking longer than expected.');
    }
  }, 10000);
}
function playAudio() {
  status.hidden = true;
  if (audio.error) {
    pendingSeek = pendingSeek ?? audio.currentTime;
    audio.load();
  }
  watchBuffering();
  audio.play().catch(error => {
    if (error.name === 'AbortError') return;
    stopBufferingTimer();
    updateTransport();
    const message = error.name === 'NotAllowedError' ? 'Press play to start listening.' : 'The audio could not load.';
    showPlaybackNotice(message);
  });
}
function seekTo(seconds, shouldPlay = false) {
  const time = clampTime(seconds, mix.duration);
  pendingSeek = time;
  if (audio.readyState >= 1) {
    audio.currentTime = time;
    pendingSeek = null;
  }
  update(time);
  if (shouldPlay) playAudio();
}
function updateTransport() {
  const playing = !audio.error && !audio.paused && !audio.ended;
  play.setAttribute('aria-pressed', String(playing));
  play.setAttribute('aria-label', playing ? 'Pause mix' : 'Play mix');
  $('play-icon').setAttribute('d', playing ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z');
  const playState = $('play-state');
  if (audio.error) playState.textContent = 'AUDIO UNAVAILABLE';
  else if (audio.ended) playState.textContent = 'END OF MIX';
  else if (playing) playState.textContent = audio.readyState >= 3 ? 'NOW LISTENING' : 'LOADING AUDIO';
  else playState.textContent = audio.currentTime > 0 ? 'PAUSED' : 'READY TO LISTEN';
}
play.addEventListener('click', () => {
  if (!audio.paused && !audio.error) audio.pause();
  else { if (audio.ended) seekTo(0); playAudio(); }
});
audio.addEventListener('loadedmetadata', () => {
  if (pendingSeek !== null) { audio.currentTime = pendingSeek; pendingSeek = null; }
  update();
});
audio.addEventListener('timeupdate', () => { if (!scrubbing) update(); });
audio.addEventListener('seeking', () => { if (!scrubbing) update(); });
audio.addEventListener('play', updateTransport);
['pause', 'ended'].forEach(event => audio.addEventListener(event, () => {
  if (audio.paused || audio.ended) stopBufferingTimer();
  updateTransport();
}));
audio.addEventListener('error', () => {
  stopBufferingTimer();
  updateTransport();
  showPlaybackNotice('The audio could not load.');
});
audio.addEventListener('waiting', () => {
  if (!audio.paused && !audio.error) {
    $('play-state').textContent = 'BUFFERING';
    watchBuffering();
  }
});
audio.addEventListener('playing', () => {
  stopBufferingTimer();
  status.hidden = true;
  updateTransport();
});
seek.addEventListener('input', () => { scrubbing = true; update(Number(seek.value)); });
seek.addEventListener('change', () => { scrubbing = false; seekTo(Number(seek.value), true); });
$('volume').addEventListener('input', event => { audio.volume = Number(event.target.value); });
audio.addEventListener('volumechange', () => { $('volume').value = audio.volume; });
function resizePlayer() { drawWaveform(Number(seek.value)); layoutMarkers(); }
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizePlayer).observe(canvas);
else window.addEventListener('resize', resizePlayer);

async function initialize() {
  try {
    mix = JSON.parse($('mix-data').textContent);
    sourceUrl = mix.audioUrl || (['127.0.0.1', 'localhost'].includes(location.hostname) ? './audio/fog_norway.mp3' : null);
    audio.removeAttribute('controls');
    audio.hidden = true;
    seek.max = mix.duration;
    seek.step = '1';
    bindMarkers();
    $('custom-player').hidden = false;
    play.disabled = !sourceUrl;
    seek.disabled = !sourceUrl;
    update(0);
    if (!sourceUrl) {
      audio.replaceChildren();
      audio.load();
      $('play-state').textContent = 'AUDIO COMING SOON';
      status.textContent = 'The full mix will be available here soon. Click a dot to explore the producers.';
      status.hidden = false;
    }
  } catch (error) {
    audio.hidden = false; audio.controls = true; $('custom-player').hidden = true;
    console.warn('Using the native audio player.', error);
    return;
  }
  try {
    const waveResponse = await fetch('./waveform.json');
    if (waveResponse.ok) peaks = (await waveResponse.json()).peaks;
    drawWaveform(Number(seek.value));
  } catch (error) { console.warn('Waveform unavailable; playback and track markers remain available.', error); }
}
initialize();
