# Changelog

All notable changes to `kasaneru` are documented in this file.

## [0.1.7] - 2026-12-28

### Fixed

- `sheet` could fail when selecting many frames because the selection expression exceeded ffmpeg's nesting limit. It now groups the frame checks into a balanced expression so long lists work.

## [0.1.6] - 2026-12-23

### Added

- Audio tracks accept a fixed or keyframed `pan` to place and move sounds across the stereo field.

### Fixed

- A mix could lose timestamps after the first audio track ended. Later cues could drift and trailing silence could disappear. Full renders and frame ranges now use the number of mixed samples to keep time.
- With `master.loudnorm`, a duration between 100 ms boundaries could cause a gap near the end of the soundtrack. Normalized audio now gets continuous timestamps before range selection.

## [0.1.5] - 2026-12-19

### Fixed

- Under heavy load, ffmpeg could store tens of seconds of audio far from the matching video in an mp4 or mov, so network playback stalled. `render` now measures the order after writing and, if audio and video are more than 2 s apart, stores them in step again without re-encoding.

## [0.1.4] - 2026-12-19

### Fixed

- Long sequences of one-frame PNG clips could exhaust decoder threads. A video layer with `sequence: true` now reads consecutive, matching PNGs through one decoder in clip order.
- On macOS, rendering could pause for minutes after Chrome exited if a helper kept its output pipes open. Composition now proceeds without waiting for the helper to exit.

## [0.1.3] - 2026-12-11

### Fixed

- `loop: true` repeated the last frame at every wrap with ffmpeg 9.1 when the video has an audio track slightly longer than the picture (AAC padding).
- Slow zooms (keyframed `scale`) and pans (keyframed `crop`) no longer judder. They moved in whole pixels, so a slow zoom wobbled back and forth from frame to frame and a slow pan alternated between 0 px and 2 px steps. They are now drawn with sub-pixel precision.

## [0.1.1] - 2026-11-27

### Added

- `inspect` now includes `audio.durationSeconds` and warns when the audio stream duration differs from the video duration by 0.5 seconds or more.

### Fixed

- Audio tracks with `trimBefore` and `from > 0` no longer make ffmpeg's `amix` cut off the mixed audio at the delayed track's start time (rebuilds sample-accurate timestamps from 0 right after `adelay`).

## [0.1.0] - 2026-11-26

### Changed

- **Breaking:** mono assets (audio tracks, and clips with `volume`) now go to left and right at 0.707x (−3 dB) each instead of 1x, the same as ffmpeg's default conversion (`-ac 2`). Their audio comes out 3 dB lower than up to 0.0.5, and the same sound now mixes at the same level whether the file is mono or stereo. Multiply the track's `volume` by 1.414 for the old level.
- **Breaking:** `check` (and so `render` / `still`) now rejects values it used to accept: unknown fields in `composition`, a `master`, `master.loudnorm`, `scenes` or `props` that is not an object, unknown or non-numeric fields in `master.loudnorm`, non-numeric fields in `shake`, `chromaKey` and `duck`, and a non-integer `seed` on an `adjust` layer.
- The working folder now carries a marker file. A working folder left by 0.0.5 or earlier (`--keep-work`, or a failed render) has none and is refused until it is removed.

### Fixed

- `render` and `still` no longer delete an existing folder given to `--work` (or an existing `<output name>.work`) that has files in it and was not made by kasaneru. They stop without deleting anything.
- An output placed inside the working folder is refused instead of being deleted together with the folder after the render.
- `check` reports `null` entries (in `layers`, `clips`, `audio`, `fonts` and option objects such as `shake`), a `fonts` that is not an array, and an `audio[].src` that is not a media file with their locations instead of ending in a stack trace.
- `--crf`, `--concurrency`, `--cols`, `--every` and `sheet --frames` are checked before anything runs; a wrong value is named and exits with code 2.
- A missing `ffmpeg`, `ffprobe` or `flutter` is reported in words (exit code 1) instead of a `spawn ENOENT` stack trace, and an ffmpeg failure during a render no longer ends in a stack trace.

## [0.0.5] - 2026-11-25

### Fixed

- A `scene` layer whose pictures change between opaque and transparent (an opaque scene next to the transparent blank used outside a `--frames` range or in a gap) no longer makes ffmpeg rebuild the filter graph mid-render. This fixes a black `still`, a black last frame in `render --frames A-B` (and a black `--frames N-N`), an opaque scene with gaps not being drawn at all, and `render --frames` hanging when the manifest has many audio tracks.

## [0.0.4] - 2026-11-23

### Added

- `audio[].duck.threshold` (dB, default `-35`; or `false` to duck across the entire track span).

### Changed

- Automatic ducking (`duck`) now detects audible spans from the audio waveform of grouped tracks and restores volume during silent stretches instead of ducking across the entire track duration.
- Clarified in README (`README.md` / `README.ja.md`) that `duck.to` is a multiplier applied to `volume`.

## [0.0.3] - 2026-11-21

### Fixed

- `--help` / `-h` and `--version` / `-v` work; an unknown option prints the usage instead of a stack trace.

## [0.0.2] - 2026-11-21

### Changed

- Published by the release workflow through npm trusted publishing, so the package carries provenance. No functional changes from 0.0.1.

## [0.0.1] - 2026-11-21

First public release.

### Added

- CLI: `render`, `still`, `check`, `inspect`, `sheet`, `srt`, `captions`, `probe`, `envelope`.
- Manifest layers: `video`, `scene`, `adjust`, `captions`, plus `audio` and `master`.
- Rendering backends: `browser` (HTML strings, React, in-page scripts such as three.js) and `flutter`.
- Helper modules for scripts that build manifests: `kasaneru/anim`, `kasaneru/media`, `kasaneru/subtitles`, `kasaneru/srt`.

### Security

- The local file server used by `scenes.page` scenes serves only files under the manifest's `assets` folder, and only to requests addressed to its own `127.0.0.1` address.
