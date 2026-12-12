# FOG Norway × Ghost Collective

Static listening page at `/FOG-map/norway/`, using the atlas stylesheet, palette and existing Earth image. No build step, external JavaScript dependencies or account credentials.

The original 320 kbps MP3 is stored as a [GitHub release asset](https://github.com/gillesbarberis/FOG-map/releases/download/fog-norway-audio/fog_norway.mp3) because it exceeds the repository’s per-file limit. `mix.json` holds its public playback URL and SHA-256 digest; the uploaded file matches the 207,583,680-byte source exactly. The audio is never committed to Git. If `audioUrl` is null, the public page displays a coming-soon message. Local preview can fall back to the ignored `norway/audio/fog_norway.mp3` file.

The waveform uses a compact amplitude envelope generated from the source WAV. It does not decode or duplicate the full audio in the browser. The player uses standard HTML audio streaming and seeking. Clicking a timecode seeks and plays; clicking a producer opens their Ghost profile in another tab without interrupting playback. Both artists stay highlighted during overlaps. Zuma Studio links to coauthor Gilles Barberis, whose Ghost profile lists the project; no standalone Zuma profile was found.

Cue points come from the original Ableton arrangement `fog_ghost.als`, not a linear estimate from screenshot pixels. Quarter-note beat positions are integrated over the tempo automation, including linear tempo ramps. The two consecutive Unity SQ clips are combined into one credit. `timing-notes.json` preserves the tempo points and derivation. Arrangement end is 5189.551 seconds; MP3 duration is 5189.592 seconds, a 41 ms difference. Timecodes display whole minutes and seconds, while seeking retains the fractional positions. The original source session and audio files are unchanged.

`ena b. — ID` is intentionally anonymised, as confirmed by Gilles. The original filename is excluded from the published metadata. All status and label corrections in the final tracklist are preserved, including Melifera, Thama Series, DE RIO and E2E8.

Validation: `node --test tests/norway.test.mjs`; preview with `node scripts/preview-audio.mjs` and open `http://127.0.0.1:8088/norway/`. This server supports byte ranges so long audio seeks work before the entire MP3 has downloaded.

Verified on 12 December 2026: 21 automated checks passed; desktop playback and seeks at 21:24 and 78:49; overlapping producer highlights; mobile layouts at 390px and 320px with no page overflow. The full timeline scrolls horizontally on narrow screens.
