import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatTime, clampTime, activeTracks } from '../norway/model.mjs';
const mix = JSON.parse(readFileSync(new URL('../norway/mix.json', import.meta.url)));
test('all sixteen confirmed credits keep their order and cue points', () => {
  assert.equal(mix.tracks.length, 16);
  assert.deepEqual(mix.tracks.map(t => t.id), Array.from({length:16},(_,i)=>i+1));
  assert.deepEqual(mix.tracks.map(t => formatTime(t.start)), ['00:00','06:30','10:52','15:44','21:24','27:10','33:15','38:55','44:57','51:19','56:27','60:00','64:46','68:22','74:42','78:49']);
  for (const [i, track] of mix.tracks.entries()) {
    assert.ok(track.start < track.end && track.end <= mix.duration);
    if (i) assert.ok(track.start > mix.tracks[i-1].start);
    for (const p of track.producers) assert.equal(new URL(p.url).origin, 'https://ghost-collective.com');
  }
  assert.equal(mix.tracks[8].title, 'ID');
  assert.equal(mix.tracks[4].status, 'Forthcoming on Melifera');
  assert.equal(mix.tracks[14].status, 'Forthcoming on DE RIO · 2027');
});
test('crossfades keep both producers active and Unity SQ stays one continuous credit', () => {
  assert.deepEqual(activeTracks(mix.tracks, 400).map(t=>t.id), [1,2]);
  assert.deepEqual(activeTracks(mix.tracks, 4735).map(t=>t.id), [15,16]);
  assert.deepEqual(activeTracks(mix.tracks, 4800).map(t=>t.id), [16]);
  assert.equal(mix.tracks.filter(t=>t.title==='Unity SQ').length,1);
  for (let lane=0;lane<3;lane++) {
    const laneTracks=mix.tracks.filter(t=>t.lane===lane);
    for(let i=1;i<laneTracks.length;i++) assert.ok(laneTracks[i].start>=laneTracks[i-1].end);
  }
});
test('seek boundaries and total duration are safe',()=>{
  assert.equal(clampTime(-10,mix.duration),0);
  assert.equal(clampTime(10000,mix.duration),mix.duration);
  assert.equal(clampTime(NaN,mix.duration),0);
  assert.equal(formatTime(mix.duration),'86:29');
});
