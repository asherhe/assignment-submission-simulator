import Phaser from 'phaser';
import './style.css';

// This scene only verifies that Phaser starts. Replace it when gameplay begins.
class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.add.text(480, 270, 'Phaser is ready', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '32px',
      color: '#f1f5f9',
    }).setOrigin(0.5);
  }
}

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#172033',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: BootScene,
});
