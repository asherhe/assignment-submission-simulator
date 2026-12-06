import type Phaser from 'phaser';
import notificationUrl from '../assets/sfx/discord-notification.mp3?url';
import reactionUrl from '../assets/sfx/vine-boom.mp3?url';
import keyUrl from '../assets/sfx/keyboard-clacking.ogg?url';
import clickUrl from '../assets/sfx/mouse-click.ogg?url';
import uploadCompleteUrl from '../assets/sfx/upload-finish-ding.wav?url';

const effects = {
  notification: { url: notificationUrl, volume: 0.45, start: 0.12, duration: 0.30 },
  reaction: { url: reactionUrl, volume: 0.55, start: 0.075, duration: 1.1 },
  key: { url: keyUrl, volume: 0.35, start: 0.12, duration: 0.13 },
  click: { url: clickUrl, volume: 0.4, start: 0.18, duration: 0.34 },
  'upload-complete': { url: uploadCompleteUrl, volume: 0.55, start: 0, duration: 0.61 },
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
    let clip = this.clips.get(key);
    if (!clip) {
      const { volume, start, duration } = effects[key];
      clip = this.scene.sound.add(key);
      clip.addMarker({ name: key, start, duration, config: { volume } });
      this.clips.set(key, clip);
    }
    clip.play(key);
  }

  destroy() {
    for (const clip of this.clips.values()) clip.destroy();
    this.clips.clear();
  }
}
