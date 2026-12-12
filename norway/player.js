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
let scrubbing = false;
let lastActive = '';

function externalLink(name, url, className = '') {
  const link = document.createElement('a');
  link.textContent = name;
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = className;
  return link;
}
function producerNames(track) {
  const names = document.createElement('div');
  names.className = 'producer-names';
  track.producers.forEach((producer, index) => {
    if (index) {
      const join = document.createElement('span');
      join.className = 'join';
      join.textContent = ' & ';
      names.append(join);
    }
    const link = externalLink(producer.name, producer.url, 'producer-link');
    link.setAttribute('aria-label', `${producer.name} on Ghost Collective (opens in a new tab)`);
    if (track.id === 16) link.setAttribute('aria-label', 'Zuma Studio — Gilles Barberis on Ghost Collective (opens in a new tab)');
    names.append(link);
  });
  return names;
}
function cueButton(track) {
  const button = document.createElement('button');
  button.type = 'button';
  button.disabled = !sourceUrl;
  button.className = 'cue';
  button.textContent = formatTime(track.start);
  button.setAttribute('aria-label', `Play ${track.artist} — ${track.title} at ${formatTime(track.start)}`);
  button.addEventListener('click', () => seekTo(track.start, true));
  return button;
}
function renderTracks() {
  const list = $('tracklist');
  const bands = $('timeline-tracks');
  mix.tracks.forEach(track => {
    const row = document.createElement('li');
    row.className = 'track-row';
    row.id = `track-${track.id}`;
    row.dataset.trackId = track.id;
    const number = document.createElement('span');
    number.className = 'track-number';
    number.textContent = String(track.id).padStart(2, '0');
    number.setAttribute('aria-hidden', 'true');
    const info = document.createElement('div');
    info.className = 'track-info';
    info.append(producerNames(track));
    const title = document.createElement('p');
    title.className = 'track-title';
    title.textContent = track.title;
    info.append(title);
    if (track.credits) {
      const credits = document.createElement('p');
      credits.className = 'track-credits';
      credits.textContent = track.credits;
      info.append(credits);
    }
    const release = document.createElement('p');
    release.className = 'track-release';
    if (track.releaseUrl) release.append(externalLink(track.status, track.releaseUrl));
    else release.textContent = track.status;
    row.append(number, cueButton(track), info, release);
    list.append(row);

    const band = document.createElement('div');
    band.className = 'timeline-track';
    band.dataset.trackId = track.id;
    band.style.setProperty('--lane', track.lane);
    band.style.setProperty('--left', `${track.start / mix.duration * 100}%`);
    band.style.setProperty('--width', `${(track.end - track.start) / mix.duration * 100}%`);
    band.title = `${formatTime(track.start)} · ${track.artist} — ${track.title}`;
    band.append(cueButton(track), producerNames(track));
    bands.append(band);
  });
  const ticks = [];
  for (let time = 0; time < mix.duration - 180; time += 600) ticks.push(time);
  ticks.push(mix.duration);
  ticks.forEach(time => {
    const line = document.createElement('div');
    line.className = 'time-gridline';
    line.style.left = `${time / mix.duration * 100}%`;
    const label = document.createElement('span');
    label.textContent = formatTime(time);
    line.append(label);
    $('timeline-grid').append(line);
  });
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
  $('playhead').style.left = `${time / mix.duration * 100}%`;
  $('playhead-time').textContent = formatTime(time);
  const active = activeTracks(mix.tracks, time);
  const key = active.map(track => track.id).join(',');
  if (lastActive !== key) {
    lastActive = key;
    document.querySelectorAll('[data-track-id]').forEach(element => {
      element.toggleAttribute('data-current', active.some(track => track.id === Number(element.dataset.trackId)));
    });
    const current = active.at(-1) || mix.tracks.findLast(track => track.start <= time) || mix.tracks[0];
    $('now-playing').replaceChildren(document.createTextNode(current.artist));
    const title = document.createElement('span');
    title.textContent = ` — ${current.title}`;
    $('now-playing').append(title);
  }
  drawWaveform(time);
}
function showError(message) {
  status.replaceChildren(document.createTextNode(`${message} `));
  if (sourceUrl) status.append(externalLink('Open the MP3', sourceUrl));
  status.hidden = false;
}
function playAudio() {
  status.hidden = true;
  audio.play().catch(error => {
    if (error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') showError('Press play to start listening.');
    else showError('The audio could not load. Check your connection and try again.');
  });
}
function seekTo(seconds, shouldPlay = false) {
  const time = clampTime(seconds, mix.duration);
  pendingSeek = time;
  if (audio.readyState >= 1) {
    audio.currentTime = time;
    pendingSeek = null;
  } else audio.load();
  update(time);
  if (shouldPlay) playAudio();
}
function updateTransport() {
  const playing = !audio.paused && !audio.ended;
  play.setAttribute('aria-pressed', String(playing));
  play.setAttribute('aria-label', playing ? 'Pause mix' : 'Play mix');
  $('play-icon').setAttribute('d', playing ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z');
  $('play-state').textContent = audio.ended ? 'END OF MIX' : playing ? 'NOW LISTENING' : audio.currentTime > 0 ? 'PAUSED' : 'READY TO LISTEN';
}
play.addEventListener('click', () => {
  if (!audio.paused) audio.pause();
  else { if (audio.ended) seekTo(0); playAudio(); }
});
audio.addEventListener('loadedmetadata', () => {
  if (pendingSeek !== null) { audio.currentTime = pendingSeek; pendingSeek = null; }
  update();
});
audio.addEventListener('timeupdate', () => { if (!scrubbing) update(); });
audio.addEventListener('seeking', () => { if (!scrubbing) update(); });
['play', 'pause', 'ended'].forEach(event => audio.addEventListener(event, updateTransport));
audio.addEventListener('error', () => showError('The audio could not load. Check your connection and try again.'));
audio.addEventListener('waiting', () => { $('play-state').textContent = 'BUFFERING'; });
audio.addEventListener('playing', updateTransport);
seek.addEventListener('input', () => { scrubbing = true; update(Number(seek.value)); });
seek.addEventListener('change', () => { scrubbing = false; seekTo(Number(seek.value), true); });
$('volume').addEventListener('input', event => { audio.volume = Number(event.target.value); });
audio.addEventListener('volumechange', () => { $('volume').value = audio.volume; });
new ResizeObserver(() => drawWaveform(Number(seek.value))).observe(canvas);

async function initialize() {
  try {
    const response = await fetch('./mix.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Mix metadata unavailable');
    mix = await response.json();
    sourceUrl = mix.audioUrl || (['127.0.0.1', 'localhost'].includes(location.hostname) ? './audio/fog_norway.mp3' : null);
    if (sourceUrl) audio.src = sourceUrl;
    else audio.removeAttribute('src');
    audio.removeAttribute('controls');
    audio.hidden = true;
    seek.max = mix.duration;
    seek.step = '1';
    renderTracks();
    $('custom-player').hidden = false;
    play.disabled = !sourceUrl;
    seek.disabled = !sourceUrl;
    update(0);
    if (!sourceUrl) {
      $('play-state').textContent = 'AUDIO COMING SOON';
      status.textContent = 'The full mix will be available here soon. Explore the producers below.';
      status.hidden = false;
    }
    const waveResponse = await fetch('./waveform.json');
    if (waveResponse.ok) peaks = (await waveResponse.json()).peaks;
    drawWaveform(Number(seek.value));
  } catch (error) {
    if (!mix) { audio.hidden = false; audio.controls = true; showError('The interactive tracklist could not load. Reload the page to try again.'); }
    else console.warn('Waveform unavailable; playback and timeline remain available.');
  }
}
initialize();
