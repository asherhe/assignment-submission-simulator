import type Phaser from 'phaser';
import notificationUrl from '../assets/sfx/discord-notification.mp3?url';
import reactionUrl from '../assets/sfx/vine-boom.mp3?url';
import lockInUrl from '../assets/sfx/squish.mp3?url';
import keyUrl from '../assets/sfx/keyboard-clacking.ogg?url';
import clickUrl from '../assets/sfx/mouse-click.ogg?url';
import uploadCompleteUrl from '../assets/sfx/upload-finish-ding.mp3?url';
import yippeeUrl from '../assets/yippee/yippee.mp3?url';
import groanUrl from '../assets/sfx/aaauuuughh.mp3?url';
import heartbeatUrl from '../assets/sfx/heartbeat.mp3?url';
import warningBuzzUrl from '../assets/sfx/ui-warning-buzz.mp3?url';

const effects = {
  notification: { url: notificationUrl, volume: 0.45, start: 0.12, duration: 0.30 },
  reaction: { url: reactionUrl, volume: 0.55, start: 0.075, duration: 1.1 },
  'lock-in': { url: lockInUrl, volume: 0.55, start: 0, duration: null },
  key: { url: keyUrl, volume: 0.35, start: 0, duration: null },
  click: { url: clickUrl, volume: 0.4, start: 0, duration: null },
  'upload-complete': { url: uploadCompleteUrl, volume: 0.55, start: 0, duration: null },
  yippee: { url: yippeeUrl, volume: 0.55, start: 0, duration: null },
  aaauuuughh: { url: groanUrl, volume: 0.55, start: 0, duration: null },
  heartbeat: { url: heartbeatUrl, volume: 1.2, start: 0, duration: null },
  'warning-buzz': { url: warningBuzzUrl, volume: 0.65, start: 0, duration: null },
};

export type Effect = keyof typeof effects;

export function loadEffects(scene: Phaser.Scene) {
  for (const [key, effect] of Object.entries(effects)) scene.load.audio(key, effect.url);
}

export class Effects {
  private clips = new Map<Effect, Phaser.Sound.BaseSound>();

  constructor(private scene: Phaser.Scene) {}

  play(key: Effect) {
    // If the browser could not decode a clip, keep the game playable without it.
    if (!this.scene.cache.audio.exists(key)) return;
    const { volume, start, duration } = effects[key];
    let clip = this.clips.get(key);
    if (!clip) {
      clip = this.scene.sound.add(key);
      if (duration !== null) clip.addMarker({ name: key, start, duration, config: { volume } });
      this.clips.set(key, clip);
    }
    if (duration === null) clip.play({ volume });
    else clip.play(key);
  }

  stop(key: Effect) {
    this.clips.get(key)?.stop();
  }

  destroy() {
    for (const clip of this.clips.values()) clip.destroy();
    this.clips.clear();
  }
}
