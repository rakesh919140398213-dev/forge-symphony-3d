<div align="center">

<img src="docs/banner.svg" alt="Forge Symphony 3D Banner" width="100%" />

<br />

[![Play Live](https://img.shields.io/badge/PLAY%20LIVE-GitHub%20Pages-ff8c2e?style=for-the-badge&logo=githubpages&logoColor=white)](https://rakesh919140398213-dev.github.io/forge-symphony-3d/)
[![YouTube Playables SDK](https://img.shields.io/badge/YouTube%20Playables-SDK%20v1-ff0033?style=for-the-badge&logo=youtube&logoColor=white)](https://developers.google.com/youtube/gaming/playables)
[![Three.js](https://img.shields.io/badge/Three.js-0.186.1-ffd166?style=for-the-badge&logo=threedotjs&logoColor=140e0a)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Bundle Size](https://img.shields.io/badge/Payload-3.76%20MiB-2ea44f?style=for-the-badge)](#-performance--size-optimization)
[![CSP Ready](https://img.shields.io/badge/Playables%20CSP-0%20Violations-0ea5e9?style=for-the-badge)](#-testing--csp-verification)

<p>
  <strong>A 3D rhythm blacksmithing game powered by Three.js, procedural Web Audio convolution reverb, and full YouTube Playables SDK v1 integration.</strong>
</p>

<p>
  <a href="https://rakesh919140398213-dev.github.io/forge-symphony-3d/"><strong>Launch Game</strong></a> ·
  <a href="#-features">Features</a> ·
  <a href="#-controls">Controls</a> ·
  <a href="#-youtube-playables-sdk-v1">Playables SDK</a> ·
  <a href="#-performance--size-optimization">Optimization</a> ·
  <a href="#-build--local-development">Build</a>
</p>

</div>

---

## Live Preview

<div align="center">
  <img src="docs/preview.jpg" alt="Forge Symphony 3D live gameplay workshop screenshot" width="100%" />
</div>

> **Play directly in your browser:** [https://rakesh919140398213-dev.github.io/forge-symphony-3d/](https://rakesh919140398213-dev.github.io/forge-symphony-3d/)

---

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⚒ Rhythm Blacksmithing</h3>
      <ul>
        <li><strong>55-level campaign</strong> across progressive metal tiers & BPM curves</li>
        <li><strong>7 distinct metals</strong>: Iron, Steel, Damascus, Meteoric, Celestial, Dragonsteel &amp; Mythic</li>
        <li><strong>7 blade silhouettes</strong>: Dirk, Arming Sword, Sabre, Falchion, Odachi, Claymore &amp; Greatsword</li>
        <li>Dynamic <strong>Forge Surge</strong> combo multiplier, heat management &amp; shatter mechanics</li>
        <li>Precision <strong>thermal sweet-spot quench gauge</strong> for gleaming durability bonuses</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🏰 Living 3D Workshop</h3>
      <ul>
        <li><strong>Weapon Wall &amp; 3D Blade Inspection</strong> — tilt finished blades under forge lighting</li>
        <li><strong>Rune Engraving Station</strong> — etch glowing freehand or preset runes directly on blades</li>
        <li><strong>Mythic Rune Enchanting</strong> — spend harvested Meteor Essences for elemental auras &amp; perks</li>
        <li><strong>Heirloom Gallery</strong> — mount legendary weapons on velvet-lined illuminated pillars</li>
        <li><strong>Dynamic lighting presets</strong> (Midnight, Midday, Twilight) &amp; <strong>Midnight Meteor Showers</strong></li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>👥 Guild, Rivals &amp; Tournaments</h3>
      <ul>
        <li>Hire <strong>apprentices</strong> &amp; assign automated tasks (Bellows, Ore Sorting, Quench)</li>
        <li>Branching <strong>Guild Upgrade Tree</strong> funded by forged gold rewards</li>
        <li><strong>Challenge Contracts</strong> &amp; timed <strong>Rivalry Contests</strong> for prestigious titles</li>
        <li><strong>Traveling Master Artisans</strong> with rare blueprints, custom forging tools &amp; guestbook plaques</li>
        <li><strong>Annual Grand Master Smith Tournament</strong> — 3-stage bracket showdown with crowd cheers</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎧 Procedural Web Audio Engine</h3>
      <ul>
        <li><strong>7 original synthesized musical tracks</strong> locked tightly to session BPM</li>
        <li>Material- &amp; weapon-size-specific hammer resonance (crisp dirk ping → deep claymore boom)</li>
        <li>Stereo <strong>convolution reverb</strong> + early-reflection network adapting to workshop hall size</li>
        <li>Cross-coupled stereo hammer echo, bubbling quench loops, bellows whooshes &amp; rune etching SFX</li>
        <li>Ambient hearth audio with unified mute &amp; YouTube Playables platform audio control</li>
      </ul>
    </td>
  </tr>
</table>

---

## Controls

| Action | Mouse / Touch | Keyboard | Gamepad |
| :--- | :--- | :--- | :--- |
| **Hammer Strike (Tap)** | Click / Tap | `Space` / `J` / `K` / `Enter` | `A` / `B` / `RT` |
| **Draw Steel (Swipe)** | Press &amp; drag horizontally | `A` / `D` or `←` / `→` | Left Stick X + `A` |
| **Quench &amp; Temper (Hold)** | Hold click / touch, release in sweet spot | Hold `Space` / `J` / `K` / `Enter` | Hold `A` / `B` / `RT` |
| **Channel Forge / Celestial Spirit** | Click sigil or 3D spirit | `E` | — |
| **Inspect Wall / Gallery Blade** | Drag to rotate, click to select | `←` / `→` (`A` / `D`) to cycle | — |
| **Engrave Runes** | Drag across the blade fuller | `Esc` to cancel | — |

---

## YouTube Playables SDK v1

Fully wired to `https://www.youtube.com/game_api/v1` (loaded before all game code) with official types in [`src/ytgame.d.ts`](src/ytgame.d.ts), centralized wrapper in [`src/ytPlayables.ts`](src/ytPlayables.ts), and zero external CDN requests.

| API | Category | Integration | File(s) |
| :--- | :--- | :--- | :--- |
| `ytgame.IN_PLAYABLES_ENV` / `SDK_VERSION` | Core | Safe environment gating without overriding global `ytgame` | `src/ytPlayables.ts` |
| `ytgame.game.firstFrameReady()` | Required | Called on first rendered loading-screen frame, strictly before `gameReady()` | `src/main.ts` |
| `ytgame.game.gameReady()` | Required | Called only after cloud save, locale &amp; 3D models finish and loading overlay hides | `src/main.ts` |
| `ytgame.system.isAudioEnabled()` | Required | Initializes audio state on boot inside Playables (defaults enabled standalone) | `src/ytPlayables.ts`, `src/audio.ts` |
| `ytgame.system.onAudioEnabledChange()` | Required | Live-syncs mute state without overwriting user save preferences | `src/main.ts`, `src/audio.ts`, `src/ui.ts` |
| `ytgame.system.onPause()` / `onResume()` | Required | Halts/resumes simulation, `rAF` loop, audio, inputs, pause overlay &amp; flushes save | `src/main.ts`, `src/audio.ts` |
| `ytgame.game.loadData()` / `saveData()` | Required | Awaits load before allowing saves; well-formed UTF-16 &amp; `&lt; 3 MiB` compaction; `localStorage` fallback standalone | `src/platform.ts`, `src/ytPlayables.ts` |
| `ytgame.system.getLanguage()` | Recommended | BCP-47 locale detection (11 languages); never uses `navigator.language` or saves locale | `src/i18n.ts`, `src/main.ts` |
| `ytgame.engagement.sendScore()` | Recommended | Single consistent integer score (`totalAccuracyScore`) aligned with Leaderboard UI | `src/main.ts`, `src/ytPlayables.ts` |
| `ytgame.engagement.openYTContent()` | Recommended | Typed helper using runtime-safe `ContentType` (`VIDEO = 0`, `PLAYABLE = 1`) | `src/ytPlayables.ts` |
| `ytgame.health.logError()` / `logWarning()` | Recommended | Rate-limited telemetry for runtime errors, rejections, WebGL loss &amp; SDK errors | `src/ytPlayables.ts`, `src/forgeScene.ts` |
| `ytgame.ads.requestInterstitialAd()` | Monetization | Cooldown-gated natural breakpoints when leaving the track summary screen | `src/ytPlayables.ts`, `src/main.ts` |
| `ytgame.ads.requestRewardedAd(rewardId)` | Monetization | Opt-in rewards with hard-coded non-PII IDs (`forge-gold-bonus-200`, `forge-celestial-ore-2`, `forge-summary-double-gold`) | `src/ytPlayables.ts`, `src/main.ts`, `src/ui.ts` |

> **Note:** Outside YouTube Playables (such as GitHub Pages or a local browser tab), `ytgame.IN_PLAYABLES_ENV` evaluates to `false`: audio stays unlocked with user toggle, progress persists in `localStorage`, and Playables-only rewarded ad buttons remain hidden.

---

## Performance &amp; Size Optimization

YouTube Playables enforces a **30 MiB** initial load hard limit (**15 MiB** recommended target) and **3 MiB** UTF-16 `saveData()` cap:

| Asset Category | Before | After | Reduction |
| :--- | ---: | ---: | ---: |
| 15 PBR Textures (opaque) | 25.90 MB (`1024×1024` PNG) | **1.24 MiB** (`768×768` albedo JPEG `q=82`, `512×512` normal `q=86` `subsampling=0` / rough `q=80`) | **-95.2%** |
| JS Bundle (`dist/bundle.js`) | 1.98 MB (CDN + sourcemap) | **1.02 MiB** (self-contained minified + Three.js `0.186.1`) | **-48.5%** |
| **Total Production Payload** | **30.05 MiB** | **3.76 MiB** | **-87.5%** |
| **Upload Zip (`DEFLATE` level 9)** | 30.05 MiB | **2.32 MiB** | **-92.3%** |

---

## Project Structure

```text
forge-symphony-3d/
├── index.html                  # Root entry point (YouTube Playables SDK v1 loaded first)
├── dist/
│   └── bundle.js               # Self-contained minified bundle (Three.js 0.186.1 included)
├── assets/
│   ├── audio/                  # Hearth ambience loop (.mp3)
│   ├── fonts/                  # Self-hosted Spectral & SpaceMono fonts (.ttf + OFL)
│   ├── models/                 # 7 GLB 3D assets (anvil, hammer, blades, hearth, bellows, trough, apprentice)
│   └── textures/               # 15 optimized PBR JPEG maps (768×768 albedo, 512×512 normal/roughness)
├── src/
│   ├── main.ts                 # Game loop, lifecycle, Playables hooks, state machine & ads
│   ├── ytPlayables.ts          # Safe YouTube Playables SDK v1 wrapper
│   ├── ytgame.d.ts             # Official YouTube Playables TypeScript declarations
│   ├── i18n.ts                 # Lightweight BCP-47 localization (11 languages)
│   ├── platform.ts             # Cloud save (loadData/saveData) + localStorage fallback
│   ├── audio.ts                # Procedural Web Audio synthesizer & convolution reverb
│   ├── forgeScene.ts           # Three.js renderer, post-processing, lighting, models & VFX
│   ├── ui.ts                   # Overlays, modals, HUD, toasts & rewarded ad controls
│   └── ...                     # achievements, apprentices, enchanting, particles, runeSystem, tournament, tracks, types, visitors
├── docs/
│   ├── banner.svg              # README hero banner
│   └── preview.jpg             # Live workshop preview screenshot
├── package.json                # Build & typecheck scripts
├── tsconfig.json               # Strict TypeScript config
├── .nojekyll                   # Clean GitHub Pages static serving
└── LICENSES.txt                # Third-party & asset licenses
```

---

## Build &amp; Local Development

Requires **Node.js 18+**:

```bash
git clone https://github.com/rakesh919140398213-dev/forge-symphony-3d.git
cd forge-symphony-3d
npm install
npm run typecheck
npm run build
```

Serve the root folder over HTTP (for example with `npx serve .` or Python's `http.server` with proper `.js` MIME type) and open it in a modern WebGL-enabled browser.

---

## Testing &amp; CSP Verification

Validate your build in the [YouTube Playables Test Suite](https://developers.google.com/youtube/gaming/playables/test_suite) using the official Playables `Content-Security-Policy` header:

```http
default-src 'none'; script-src 'report-sample' 'self' 'unsafe-eval' 'unsafe-inline' blob: https://www.youtube.com/game_api/v0 https://www.youtube.com/game_api/v0/ https://www.youtube.com/game_api/v1 https://www.youtube.com/game_api/v1/; object-src 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self' data: https://fonts.googleapis.com https://fonts.gstatic.com; connect-src 'self' blob: data:; sandbox allow-pointer-lock allow-same-origin allow-scripts; base-uri 'self'; manifest-src 'self'; worker-src 'self' blob:
```

- Verified **0 console errors** and **0 CSP violations** under this exact header.
- Verified boot sequence: `isAudioEnabled` → `onAudioEnabledChange` → `onPause` → `onResume` → `firstFrameReady` → `loadData` → `getLanguage` → `gameReady`.
- Verified rewarded ads, audio mute synchronization, pause/resume overlay, cloud save flush, and BCP-47 localization (`es-419`).

---

## Licenses

See [`LICENSES.txt`](LICENSES.txt) and [`assets/fonts/OFL.txt`](assets/fonts/OFL.txt) for font, library, and asset attribution details.

<div align="center">
  <br />
  <sub>Forged with Three.js, Web Audio API &amp; YouTube Playables SDK v1 · <a href="https://rakesh919140398213-dev.github.io/forge-symphony-3d/">Play Live</a></sub>
</div>
