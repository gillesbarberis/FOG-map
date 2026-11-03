# FOG Atlas — Effe or Gilles

**Electronic music culture & editorial research.**

An ongoing radio and research project by Effe and Gilles, mapping electronic music through places, scenes, labels and artists.

[Explore the interactive atlas](https://gillesbarberis.github.io/FOG-map/) · [Current practice](https://gillesbarberis.github.io/FOG-map/#practice)

## About the research

FOG follows local scenes, independent labels and the artists who shape them. Musical selections, field material and guest contributions become radio episodes; the atlas makes their relationships explorable. Recording credits and documented label connections remain distinct from artist geography. Sources, approximate locations and editorial decisions are retained in the research register.

## Three areas of practice

| Area | Focus |
| --- | --- |
| [FOG](https://gillesbarberis.github.io/FOG-map/) | Electronic music culture & editorial research |
| [TENS](https://github.com/gillesbarberis/TENS-electroacoustic-instruments) | Experimental instruments & music technology; ongoing independent R&D |
| [Professional Audio](https://gillesbarberis.github.io/FOG-map/#professional-audio) | Post-production, restoration, Pro Tools & immersive audio |

From 2020 to 2022, Gilles assembled and sold hundreds of DIY Eurorack modules, connecting hands-on hardware experience with his instrument research.

**In development:** Gilles is contributing to an upcoming Antinational Noise various-artists remix release and has proposed mixing the record in SPAT to Giacomo Giunchedi (Sacrobosco). A launch/listening session at Serra Madre, Bologna, is a possibility, not a confirmed event. A collaborative album/EP with Rogi (AEDI) is also in progress, with a label still to be found and a possible spatial presentation as a second case study.

## Website

Static HTML, CSS, Canvas 2D and WebGL; no build step or account credentials required.

### Visual design

The night atlas opens with the globe occupying most of the first screen, a restrained blue atmospheric rim, warm city lights and a thin-bordered detail panel. Organisation markers are amber; artist markers are pale white. Country episodes use rings. Labels remain keyboard-accessible and avoid the caption and navigation controls where space permits.

Faint routes from the Bologna hub to the published country episodes provide an initial overview. Selecting or hovering an entry reveals its existing documented network with fine blue trajectories. The city-light texture is background cartography; it does not represent additional artists or connections. About the research and Practice remain accessible from the compact atlas caption. The atlas is an early coding prototype.

## Local preview

Run `python3 -m http.server 8080 --bind 127.0.0.1` and open http://127.0.0.1:8080/#atlas. Practice is at `#practice`.

The earlier Practice and episode-led atlas work was merged in PR #1 on 19 September 2026.

## Explore the atlas

- **World:** clickable `FOG_JAP`, `FOG_MEX`, `FOG_KOR` , `FOG_FRA` and `FOG_CHN` labels represent the countries covered by the recordings. Country labels remain visible while rotating.
- **Country:** as a country fills more of the view, labels and collectives appear. Their visibility depends on apparent country size and centering, not just a universal zoom threshold.
- **Local scene:** the country label gives way to the main focus (bright gold), guest (medium brightness) and located producers (lower brightness). A small episode return button keeps the recording accessible. Producers are grouped by their actual home base, across all FOG episodes.
- **Connections:** hovering or keyboard-focusing a label previews its network; clicking keeps that network lit. Located producers in the selected network display readable names; the local detail view also labels resident producers across all episodes. A new click replaces the selection; closing details clears it. Great-circle trajectories stop at the horizon. Unlocated endpoints do not generate invented map positions.
- **Listening:** each country offers its two SoundCloud recordings. Play opens the official embedded player inside the page. The player stays mounted when selecting another node or changing zoom, and can be minimized or closed. Only an explicit play action changes its recording. Producer cards offer the specific recordings where they are credited.

The searchable list includes episodes, producers, labels and festivals, including entries without confirmed coordinates. Mouse drag, wheel, zoom buttons and touch pinch are supported.

<a id="stato-dei-dati"></a>

## Data status

3 November 2026: China adds 17 selection tracks and 15 guest tracks. Per-track credits preserve aliases, co-credits and the named remix role. A guest performance is not authorship of the guest tracklist. New unresolved locations remain searchable without coordinates.

`atlas-data.json` separates country episodes, recordings, producer appearances, entity relationships and actual locations. `fog-data.json` is the preserved V0 archive; it is no longer used directly by the renderer.

- Five country episodes and ten recordings, resolved from the [public FOG SoundCloud playlist](https://soundcloud.com/gilles_barberis/sets/fog).
- Every recording has its public URL, identifier, description and retrieval date. Appearance links are mapped from these tracklists. Main and guest recordings remain distinct; the absence of a guest tracklist is not filled with the main recording’s producers.
- Cross-episode appearances include Piante Vive and Saphileaum (Mexico / Korea), ena b. (Mexico / Korea), Biocym (France / Korea), and Susumu Yokota (both Japan recordings).
- In the pre-China archive, 95 entities had map coordinates: 87 sourced, reported or editorially set positions and 8 inherited atlas positions. Country and regional precision is retained where a city is not established. Cards now link the available evidence; the [geography research register](research/artist-geography.md) retains evidence and editorial reasoning. WAV uses a Tokyo anchor with a Tokyo / Paris display and connections to both members; Asuna & Opitope uses Tokyo as an editorial inference.
- A country episode anchor is representative cartography, not an artist address. V0 illustrative artist coordinates are not imported into the live geography. An artist’s appearance in an episode never establishes residence or nationality.
- Each previously unlocated producer was researched through public profiles, releases, interviews and related sources. Unresolved cases retain explicit notes and source links in panels and search; no episode location is substituted for an artist base.
- Connected producers are brighter and labelled when an episode is selected or hovered. At close zoom, local producer names are available even in countries without their own episode. Routes use a subtle flight-path curve, soft glow and a fine luminous core.
- Legacy label/festival relationships retain their original verification status. Newly sourced relationships carry the relevant recording URL.

To locate an artist, update their `location` with `city`, `country`, `lat`, `lon`, `precision`, `status`, `sources` and `checked_at`. Keep country-level estimates explicitly marked; do not silently turn a country estimate into a city address. Each node’s `appearances` references recording IDs, so it can occur in multiple countries’ tracklists without duplication.

## SoundCloud access

Playback uses SoundCloud’s official widget. No login, secret, API key or custom audio proxy is included in the website. Public metadata can be reviewed with:

```
python3 scripts/sync-soundcloud.py
python3 scripts/sync-soundcloud.py --write
```

The first command only reports changes. The second updates existing public recording metadata locally after identity checks. It does not change SoundCloud, infer new tracklist relationships, or assign locations. New recordings require an editorial episode mapping. Public page metadata is a best-effort source and may change; the script fails without modifying the file if its required records cannot be resolved.

A stable authenticated account integration is a separate application: SoundCloud currently requires app registration and OAuth authorization. It is not connected by this preview. See the [official API guide](https://developers.soundcloud.com/docs/api/guide).

## Validation

Run `node --test tests/atlas-model.test.js` (Node 18+) and `node --check app.js`. The tests cover referential integrity, distinct main/guest appearances, cross-country memberships, missing locations, country-specific semantic zoom and great-circle endpoints.

Browser checks cover clickable country labels, persistent selection, episode and producer cards, semantic zoom, embedded playback, and narrow layouts. Chrome playback was verified, including continued playback during scene navigation and a minimized player at 320px. Layouts were checked at 390px and 320px without horizontal overflow. These are desktop viewport simulations, not physical-device tests. The Codex in-app browser left the SoundCloud iframe blank on localhost; use Chrome for audio review of this local preview.

## GitHub Pages

Settings → Pages → Deploy from a branch → main → / (root). Relative paths support https://gillesbarberis.github.io/FOG-map/.

The local Earth texture is from [three-globe](https://github.com/vasturiano/three-globe/blob/master/example/img/earth-night.jpg), under the MIT licence in `assets/LICENSE-three-globe.txt`. City lights are background cartography, not FOG network points. Practice preserves the future/non-operational status of the Atmos/d&b room and keeps TENS documentation high-level.
