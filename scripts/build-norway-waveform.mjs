// Generate a compact peak envelope from the original 48 kHz, stereo, 24-bit PCM WAV.
// Usage: node scripts/build-norway-waveform.mjs /path/to/fog_norway.wav
import fs from 'node:fs';
const source = process.argv[2];
if (!source) throw new Error('Pass the original WAV path.');
const fd = fs.openSync(source, 'r');
const header = Buffer.alloc(12);
fs.readSync(fd, header, 0, 12, 0);
if (header.toString('ascii', 0, 4) !== 'RIFF' || header.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Expected a RIFF WAV.');
let position = 12;
let format;
let dataOffset;
let dataLength;
while (true) {
  const chunk = Buffer.alloc(8);
  if (fs.readSync(fd, chunk, 0, 8, position) !== 8) break;
  const type = chunk.toString('ascii', 0, 4);
  const length = chunk.readUInt32LE(4);
  position += 8;
  if (type === 'fmt ') {
    format = Buffer.alloc(length);
    fs.readSync(fd, format, 0, length, position);
  }
  if (type === 'data') { dataOffset = position; dataLength = length; break; }
  position += length + length % 2;
}
if (!format || format.readUInt16LE(0) !== 1 || format.readUInt16LE(2) !== 2 || format.readUInt16LE(14) !== 24) throw new Error('Expected stereo 24-bit PCM.');
const sampleRate = format.readUInt32LE(4);
const frames = dataLength / 6;
const peaks = new Array(1800).fill(0);
const block = Buffer.alloc(8192 * 6);
for (let frame = 0; frame < frames; frame += 8192) {
  const length = Math.min(block.length, (frames - frame) * 6);
  fs.readSync(fd, block, 0, length, dataOffset + frame * 6);
  for (let offset = 0; offset + 5 < length; offset += 48 * 6) {
    const level = Math.max(Math.abs(block.readIntLE(offset, 3)), Math.abs(block.readIntLE(offset + 3, 3))) / 8388608;
    const bin = Math.min(peaks.length - 1, Math.floor((frame + offset / 6) / frames * peaks.length));
    peaks[bin] = Math.max(peaks[bin], level);
  }
}
fs.closeSync(fd);
const maximum = Math.max(...peaks) || 1;
fs.writeFileSync(new URL('../norway/waveform.json', import.meta.url), JSON.stringify({duration:frames/sampleRate,peaks:peaks.map(n=>Number((n/maximum).toFixed(4)))})+'\n');
console.log(`Built ${peaks.length} peaks from ${frames/sampleRate} seconds of original audio.`);
