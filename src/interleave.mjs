import {execFileSync} from 'node:child_process';
import {renameSync, rmSync} from 'node:fs';
import path from 'node:path';

// How far apart in time the audio and the video are where they sit next to each other in the file.
// A player streaming the file over the network reads it front to back. If, say, 40 seconds of audio are stored
// together near the start, it has to jump back and forth between two distant places, and playback stalls.
// ffmpeg usually writes the two in step, but under heavy load it can let one run far ahead.

// The skew in seconds, from packets as [type, byte position, time] in any order.
export function skewSeconds(packets) {
  const sorted = packets.filter(([, pos, t]) => Number.isFinite(pos) && Number.isFinite(t)).sort((a, b) => a[1] - b[1]);
  const reached = {};
  let worst = 0;
  for (const [type, , t] of sorted) {
    reached[type] = Math.max(reached[type] ?? -Infinity, t);
    if (reached.audio !== undefined && reached.video !== undefined) worst = Math.max(worst, Math.abs(reached.audio - reached.video));
  }
  return worst;
}

export function measureSkew(file) {
  const csv = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'packet=codec_type,pos,pts_time', '-of', 'csv=p=0', file], {encoding: 'utf8', maxBuffer: 1 << 30});
  const packets = csv.split('\n').filter(Boolean).map((line) => {
    const [type, t, pos] = line.split(',');
    return [type, Number(pos), Number(t)];
  });
  return skewSeconds(packets);
}

// Audio and video further apart than this are written again in step.
export const MAX_SKEW_SECONDS = 2;

// Measure the file, and if the audio and video are out of step, write them again in order (without re-encoding).
// Returns the skew before and after, in seconds.
export function fixInterleave(file) {
  const before = measureSkew(file);
  if (before <= MAX_SKEW_SECONDS) return {before, after: before, rewritten: false};
  const tmp = path.join(path.dirname(file), `.${path.basename(file, path.extname(file))}.interleave${path.extname(file)}`);
  try {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-map', '0', '-c', 'copy', '-map_metadata', '0', '-movflags', '+faststart', tmp]);
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, {force: true});
  }
  return {before, after: measureSkew(file), rewritten: true};
}
