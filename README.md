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

Static HTML, CSS, Canvas 2D and MapLibre GL JS 6.16.0; no build step or account credentials required.

### Map engine and geographic scale

The map uses **MapLibre GL JS**, loaded at a pinned version from unpkg, with **OpenFreeMap vector tiles based on OpenStreetMap**. The local night image remains the globe's opening view and fades out as country, city and street cartography comes into view. `map-style.json` holds the FOG palette and layer rules; `atlas-map.js` handles projection, geographic scale and navigation. The existing editorial graph and recording data stay separate in `atlas-model.js` and `atlas-data.json`.

Drag, wheel/pinch, keyboard navigation and +/− use MapLibre. **Explore the local scene** sets a country-specific zoom; **Explore the city** opens the reported city. Back restores the previous selection and camera. Playback remains in its independent dock. The map includes a metric scale and linked attribution.

Country references disappear at city scale; approximate city points and their routes disappear at street scale. A city coordinate never becomes a purported artist address. Entries marked `provided_unverified` use hollow dashed markers and a “to verify” label; entries without coordinates stay in the searchable archive. This engine update does not verify or change any editorial data.

The vector basemap, fonts and icons need OpenFreeMap connectivity; the MapLibre module needs its CDN. No map account, API key, geolocation permission, Ghost database connection or artist-data upload is involved. If the engine cannot load, the searchable archive and episode panels remain usable.

The style adapts OpenFreeMap Dark / OpenMapTiles Dark Matter. [Credits and licences](assets/LICENSE-map-style.md) describe the sources and FOG modifications. The local Mercator night tile can be rebuilt with `python3 scripts/build-night-map.py` (Pillow and NumPy); it is derived from the existing licensed Earth image.

### Visual design

The night atlas opens with the globe occupying most of the first screen, a restrained blue atmospheric rim, warm city lights and a thin-bordered detail panel. Organisation markers are amber; artist markers are pale white. Country episodes use rings. Labels remain keyboard-accessible and avoid the caption and navigation controls where space permits.

Faint routes from the Bologna hub to the published country episodes provide an initial overview. Selecting or hovering an entry reveals its existing documented network with fine blue trajectories. The city-light texture is background cartography; it does not represent additional artists or connections. About the research and Practice remain accessible from the compact atlas caption. The atlas is an early coding prototype.

## Local preview

Run `python3 -m http.server 8080 --bind 127.0.0.1` and open http://127.0.0.1:8080/#atlas. Practice is at `#practice`.

The earlier Practice and episode-led atlas work was merged in PR #1 on 19 September 2026.

## Explore the atlas

- **World:** clickable `FOG_JAP`, `FOG_MEX`, `FOG_KOR` , `FOG_FRA` `FOG_CHN`, `FOG_UKR` and `FOG_NOR` labels represent the countries covered by the recordings. Country labels remain visible while rotating.
- **Country:** as a country fills more of the view, labels and collectives appear. Their visibility depends on apparent country size and centering, not just a universal zoom threshold.
- **Local scene:** the country label gives way to the main focus (bright gold), guest (medium brightness) and located producers (lower brightness). A small episode return button keeps the recording accessible. Producers are grouped by their actual home base, across all FOG episodes.
- **Connections:** hovering or keyboard-focusing a label previews its network; clicking keeps that network lit. Located producers in the selected network display readable names; the local detail view also labels resident producers across all episodes. A new click replaces the selection; closing details clears it. Great-circle trajectories stop at the horizon. Unlocated endpoints do not generate invented map positions.
- **Listening:** country cards offer their published recordings. Norway opens its dedicated 16-track listening page; the other episodes provide main and guest SoundCloud recordings. Play opens the official embedded player inside the page. The player stays mounted when selecting another node or changing zoom, and can be minimized or closed. Only an explicit play action changes its recording. Producer cards offer the specific recordings where they are credited.

The searchable list includes episodes, producers, labels and festivals, including entries without confirmed coordinates. Mouse drag, wheel, zoom buttons and touch pinch are supported.

<a id="stato-dei-dati"></a>

## Data status

12 December 2026: Ukraine adds its published selection (13 tracks) and Shjva guest mix (14 tracks), published on SoundCloud on 16 November. Norway links the existing 16-track Ghost Collective listening page. There is one Norway recording, with no assumed guest mix. Shjva’s Warsaw base is taken from the guest recording description. Unknown artist bases remain unlocated. Norway reuses existing artist identities and preserves named co-credits, Zuma Studio members and the Marco Shuttle remix credit; Ghost profile links describe profiles, not inferred representation or residence.

3 November 2026: China adds 17 selection tracks and 15 guest tracks. Per-track credits preserve aliases, co-credits and the named remix role. A guest performance is not authorship of the guest tracklist. New unresolved locations remain searchable without coordinates.

`atlas-data.json` separates country episodes, recordings, producer appearances, entity relationships and actual locations. `fog-data.json` is the preserved V0 archive; it is no longer used directly by the renderer.

- Seven country episodes and thirteen recordings: twelve in the [public FOG SoundCloud playlist](https://soundcloud.com/gilles_barberis/sets/fog), plus the [Norway × Ghost Collective selection](https://gillesbarberis.github.io/FOG-map/norway/).
- Every recording has its public URL, identifier, description and retrieval date. Appearance links are mapped from these tracklists. Main and guest recordings remain distinct; the absence of a guest tracklist is not filled with the main recording’s producers.
- Cross-episode appearances include Piante Vive and Saphileaum (Mexico / Korea), ena b. (Mexico / Korea / Norway), Biocym (France / Korea), and Susumu Yokota (both Japan recordings).
- In the pre-China archive, 95 entities had map coordinates: 87 sourced, reported or editorially set positions and 8 inherited atlas positions. Country and regional precision is retained where a city is not established. Cards now link the available evidence; the [geography research register](research/artist-geography.md) retains evidence and editorial reasoning. WAV uses a Tokyo anchor with a Tokyo / Paris display and connections to both members; Asuna & Opitope uses Tokyo as an editorial inference.
- A country episode anchor is representative cartography, not an artist address. V0 illustrative artist coordinates are not imported into the live geography. An artist’s appearance in an episode never establishes residence or nationality.
- Each previously unlocated producer was researched through public profiles, releases, interviews and related sources. Unresolved cases retain explicit notes and source links in panels and search; no episode location is substituted for an artist base.
- Connected producers are brighter and labelled when an episode is selected or hovered. At close zoom, local producer names are available even in countries without their own episode. Routes follow great circles, with native globe clipping, dateline handling, soft glow and a fine luminous core.
- Legacy label/festival relationships retain their original verification status. Newly sourced relationships carry the relevant recording URL.

To locate an artist, update their `location` with `city`, `country`, `lat`, `lon`, `precision`, `status`, `sources` and `checked_at`. Keep country-level estimates explicitly marked; do not silently turn a country estimate into a city address. Each node’s `appearances` references recording IDs, so it can occur in multiple countries’ tracklists without duplication.

## SoundCloud access

Playback uses SoundCloud’s official widget. No login, secret, API key or custom audio proxy is included in the website. Public metadata can be reviewed with:

```
python3 scripts/sync-soundcloud.py
python3 scripts/sync-soundcloud.py --write
```

The first command only reports changes. The Norway recording is kept separate and is not submitted to the SoundCloud synchronisation. The second updates existing public recording metadata locally after identity checks. It does not change SoundCloud, infer new tracklist relationships, or assign locations. New recordings require an editorial episode mapping. Public page metadata is a best-effort source and may change; the script fails without modifying the file if its required records cannot be resolved.

A stable authenticated account integration is a separate application: SoundCloud currently requires app registration and OAuth authorization. It is not connected by this preview. See the [official API guide](https://developers.soundcloud.com/docs/api/guide).

## Validation

12 December 2026: all 24 automated checks pass. Both Ukraine SoundCloud widgets played in the browser. The Norway episode and producer cards open the published 16-track player. Desktop and mobile viewport checks at 390px and 320px found no horizontal overflow; unknown locations remain labelled and unpinned. These are viewport simulations, not physical-device tests. The public metadata check resolves all twelve SoundCloud recordings with no changes or unmapped playlist entries.

Run `node --test tests/*.test.js` (Node 18+) and `node --check app.js`. The tests cover referential integrity, distinct main/guest appearances, cross-country memberships, missing locations, country-specific semantic zoom and great-circle endpoints.

MapLibre verification (2026-11-04): globe and country navigation; Berlin and Bologna street detail; city/country markers hidden before they could imply addresses; search for an unlocated artist without camera reassignment; back-navigation; and SoundCloud widget playback preserved during selection changes. The in-app browser loaded and played the China recording on localhost. Layouts were checked at the desktop viewport, 390px and 320px without horizontal overflow. These are desktop viewport simulations, not physical-device touch tests. Eighteen automated tests cover editorial integrity and the geographic rules, including dateline routes and globe occlusion.

## GitHub Pages

### FOG Norway × Ghost Collective

[Open the Norway listening page](https://gillesbarberis.github.io/FOG-map/norway/). The page follows the atlas design and links back to it. Sixteen clickable dots below the audio waveform use cue points extracted from the original Ableton arrangement, including tempo changes. Each dot opens the corresponding live Ghost profile inside an embedded window. Collaborative tracks offer a choice of producer profiles. A separate button plays from that cue point. See [the player notes](norway/README.md) for audio hosting and timing provenance.

The [original MP3](https://github.com/gillesbarberis/FOG-map/releases/download/fog-norway-audio/fog_norway.mp3) is retained as a GitHub release asset. The Pages workflow includes its verified bytes in the published site, so playback streams directly from the same origin as the player without a release-download redirect. The published asset matches the source file byte for byte (SHA-256 recorded in `norway/mix.json`).

Settings → Pages → Source → GitHub Actions. The Pages workflow assembles the site and includes the verified Norway audio. Relative paths support https://gillesbarberis.github.io/FOG-map/.

The local Earth texture is from [three-globe](https://github.com/vasturiano/three-globe/blob/master/example/img/earth-night.jpg), under the MIT licence in `assets/LICENSE-three-globe.txt`. City lights are background cartography, not FOG network points. Practice preserves the future/non-operational status of the Atmos/d&b room and keeps TENS documentation high-level.
