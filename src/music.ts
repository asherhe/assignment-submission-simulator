const activationEvents = ['keydown', 'pointerdown', 'click'] as const;
const capture = { capture: true };

export function startBackgroundMusic(music: HTMLAudioElement, input: EventTarget) {
  music.loop = true;
  music.volume = 0.25;

  const removeFallback = () => {
    for (const event of activationEvents) input.removeEventListener(event, play, capture);
  };
  const play = () => {
    // If startup playback is blocked, retry directly in the next input event.
    if (music.paused) void music.play().then(removeFallback, () => {});
  };

  for (const event of activationEvents) input.addEventListener(event, play, capture);
  play();

  return () => {
    removeFallback();
    music.pause();
  };
}
