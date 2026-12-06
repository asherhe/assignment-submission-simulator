import { titleArt } from './art-map.ts';
import { size, titleStartDriftX, titleStartDriftY, titleStartOffset } from './layout.ts';
import type { UI } from './ui.ts';

const slideEase = { ease: 'Back.Out', easeParams: [0.85] };
const wordSlideMs = 700;
const assignmentDelay = 180;
const submissionDelay = assignmentDelay + 180;
const simulatorDelay = submissionDelay + wordSlideMs + 80;
const simulatorDuration = 760;
const promptDelay = simulatorDelay + simulatorDuration + 300;
const entranceDelays = { assignment: assignmentDelay, submission: submissionDelay, simulator: simulatorDelay, prompt: promptDelay };
type Entrance = keyof typeof entranceDelays;
type TweenConfig = Parameters<UI['tween']>[0];

// Measured against the bundled MP3, including its opening silence.
const firstBeatMs = 265;
const beatMs = 60_000 / 127;
const cueAdvance = (cue: Entrance) => cue === 'simulator' || cue === 'prompt' ? beatMs : 0;
const fallbackDelay = (cue: Entrance) => entranceDelays[cue] - cueAdvance(cue);

function titleBeatTimes(trackStart: number, musicTime: number) {
  const snap = (cue: Entrance, earliest: number) => {
    const nearestBeat = Math.round((trackStart + entranceDelays[cue] - firstBeatMs) / beatMs);
    const firstAvailable = Math.ceil((earliest - firstBeatMs) / beatMs);
    return firstBeatMs + Math.max(0, nearestBeat, firstAvailable) * beatMs;
  };
  // Choose the nearest beat that preserves the stagger and the gaps before the later entrances.
  const assignment = snap('assignment', musicTime);
  const submission = snap('submission', assignment + beatMs / 2);
  const simulator = snap('simulator', submission + wordSlideMs);
  const prompt = snap('prompt', simulator + simulatorDuration + 100);
  // Advance the last two cues by a beat without changing the gap between them.
  return { assignment, submission, simulator: simulator - cueAdvance('simulator'), prompt: prompt - cueAdvance('prompt') };
}

const turn = 2 * Math.PI;
const wordDriftPhaseStep = turn / 5;
const wordDriftScale = 0.5;
const wordDriftX = titleStartDriftX * wordDriftScale;

type TitleImage = NonNullable<ReturnType<UI['image']>>;

export function drawTitle(ui: UI, reducedMotion: boolean, readMusicTime?: () => number | undefined) {
  ui.image(titleArt.base);
  const assignment = ui.image(titleArt.assignment);
  const submission = ui.image(titleArt.submission);
  const simulator = ui.image(titleArt.simulator);
  const start = ui.image(titleArt.start);
  if (reducedMotion) return;

  const pending: { cue: Entrance; config: TweenConfig }[] = [];
  function entrance(cue: Entrance, config: TweenConfig) {
    if (readMusicTime) pending.push({ cue, config });
    else ui.tween({ ...config, delay: fallbackDelay(cue) });
  }

  const clock = { phase: 0 };
  const placements: (() => void)[] = [];
  function drift(image: TitleImage, x: number, y: number, phaseOffset: number, strength: number) {
    // Entrance tweens move the anchor; the shared drift runs without restarting.
    const anchor = { x, y };
    const place = () => {
      const { x, y } = titleStartOffset(clock.phase + phaseOffset);
      image.setPosition(anchor.x + strength * x, anchor.y + strength * y);
    };
    place();
    placements.push(place);
    return { anchor, place };
  }

  if (assignment) {
    const [left, , width] = titleArt.assignment.inkBounds;
    const { x, y } = assignment;
    const { anchor, place } = drift(assignment, -(left + width) - wordDriftX, y, wordDriftPhaseStep, wordDriftScale);
    entrance('assignment', { targets: anchor, x, duration: wordSlideMs, ...slideEase, onUpdate: place });
  }
  if (submission) {
    const [left] = titleArt.submission.inkBounds;
    const { x, y } = submission;
    const { anchor, place } = drift(submission, size.width - left + wordDriftX, y, 2 * wordDriftPhaseStep, wordDriftScale);
    entrance('submission', { targets: anchor, x, duration: wordSlideMs, ...slideEase, onUpdate: place });
  }
  if (simulator) {
    const [left, top, width, height] = titleArt.simulator.inkBounds;
    const pivotX = left + width / 2;
    const pivotY = top + height / 2;
    simulator.setDisplayOrigin(pivotX, pivotY).setScale(1.65).setAngle(-32).setAlpha(0);
    drift(simulator, simulator.x + pivotX, simulator.y + pivotY, 3 * wordDriftPhaseStep, wordDriftScale);
    entrance('simulator', {
      targets: simulator, scaleX: 1, scaleY: 1, angle: 0, alpha: 1,
      duration: simulatorDuration, ease: 'Cubic.Out',
    });
  }
  if (start) {
    const [left, top] = titleArt.start.bounds;
    // Leave room for the drift so the painted text stays below the canvas during the delay.
    const offscreenY = size.height - titleArt.start.inkBounds[1] + titleStartDriftY;
    const { anchor, place } = drift(start, left, offscreenY, 0, 1);
    entrance('prompt', {
      targets: anchor, y: top, duration: 560, ...slideEase, onUpdate: place,
    });
  }
  if (placements.length) {
    ui.tween({
      targets: clock, phase: turn, duration: 6000, repeat: -1, ease: 'Linear',
      onUpdate: () => { for (const place of placements) place(); },
    });
  }

  if (!readMusicTime || !pending.length) return;
  let titleStart: number | undefined;
  let previousMusicTime: number | undefined;
  let beatTimes: ReturnType<typeof titleBeatTimes> | undefined;
  return (now: number) => {
    if (!pending.length) return;
    titleStart ??= now;
    const elapsed = now - titleStart;
    const musicTime = readMusicTime();
    if (musicTime === undefined || (previousMusicTime !== undefined && musicTime < previousMusicTime)) {
      // Give playback the original lead-in to start, but don't hang on silent autoplay.
      if (!beatTimes && elapsed < assignmentDelay) return;
      for (const { cue, config } of pending.splice(0)) {
        ui.tween({ ...config, delay: Math.max(0, fallbackDelay(cue) - elapsed) });
      }
      return;
    }
    previousMusicTime = musicTime;
    beatTimes ??= titleBeatTimes(musicTime - elapsed, musicTime);
    for (let next = pending[0]; next && musicTime >= beatTimes[next.cue]; next = pending[0]) {
      pending.shift();
      ui.tween(next.config);
    }
  };
}
