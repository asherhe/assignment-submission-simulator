import Phaser from 'phaser';
import { artSlot, passwordDots } from './art-map.ts';
import { passwordDotAdvance, passwordPainter } from './field-display.ts';
import {
  replayButtonOffset, size, submissionGlyphOffset,
  type Rect, type Slot, type SubmissionTextField,
} from './layout.ts';

export const interfaceTextStyle = {
  fontFamily: '"Comic Neue", system-ui, sans-serif',
  fontStyle: 'bold',
} as const;

export type Control = {
  enabled: () => boolean;
  focus: (value: boolean) => void;
  activate?: () => void;
  field?: HTMLInputElement;
};

export class Focus {
  current?: Control;

  constructor(private canvas: HTMLCanvasElement, private controls: () => Control[]) {}

  clear() {
    this.current?.focus(false);
    this.current = undefined;
  }

  private select(control: Control) {
    this.clear();
    this.current = control;
    control.focus(true);
    (control.field ?? this.canvas).focus({ preventScroll: true });
  }

  pointer() {
    this.clear();
    this.canvas.focus({ preventScroll: true });
  }

  key(event: KeyboardEvent): boolean {
    const controls = this.controls().filter(control => control.enabled());
    if (event.key === 'Tab' && controls.length) {
      event.preventDefault();
      const active = controls.findIndex(control => control.field ? control.field === document.activeElement : control === this.current);
      const next = active < 0 ? (event.shiftKey ? controls.length - 1 : 0) : (active + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
      this.select(controls[next]);
      return true;
    }
    if (document.activeElement === this.canvas && this.current?.enabled() && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (!event.repeat) this.current.activate?.();
      return true;
    }
    return false;
  }
}

export class UI {
  readonly controls: Control[] = [];
  readonly fields: HTMLInputElement[] = [];
  private readonly cleanups: (() => void)[] = [];
  private alive = true;

  constructor(
    readonly scene: Phaser.Scene,
    readonly root: Phaser.GameObjects.Container,
    private readonly canInteract: () => boolean,
    private readonly pointerFocus: () => void,
  ) {}

  private add<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.root.add(object);
    return object;
  }

  image({ asset, bounds: [x, y, w, h] }: { asset: string; bounds: Rect }, fit: 'native' | 'cover' = 'native') {
    if (!this.scene.textures.exists(asset)) return undefined;
    const image = this.scene.add.image(x, y, asset).setOrigin(0);
    if (fit === 'cover') {
      const scale = Math.max(w / image.width, h / image.height);
      image.setOrigin(0.5).setPosition(x + w / 2, y + h / 2).setScale(scale);
    }
    return this.add(image);
  }

  playAnimationOnce(asset: string, [x, y, w, h]: Rect, duration: number, onComplete: () => void) {
    if (!this.scene.textures.exists(asset)) { onComplete(); return; }
    this.add(this.scene.add.rectangle(x, y, w, h, 0xffffff).setOrigin(0));
    const sprite = this.add(this.scene.add.sprite(x + w / 2, y + h / 2, asset, 0));
    sprite.anims.create({ key: asset, frames: asset, duration, repeat: 0 });
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, onComplete);
    sprite.play(asset);
  }

  private greyButtonTexture(source: string, bounds?: Rect) {
    const textures = this.scene.textures;
    const key = `${source}:grey:${bounds?.join(',') ?? 'full'}`;
    if (textures.exists(key)) return key;
    const art = textures.get(source).getSourceImage();
    if (!(art instanceof HTMLImageElement)) return source;
    const texture = textures.createCanvas(key, art.naturalWidth, art.naturalHeight);
    if (!texture) return source;
    const context = texture.context;
    // Replace the painted pixels rather than drawing over them; keep their original alpha and lettering.
    context.drawImage(art, 0, 0);
    const [left, top, w, h] = bounds ?? [0, 0, art.naturalWidth, art.naturalHeight];
    const patch = context.getImageData(left, top, w, h);
    for (let i = 0; i < patch.data.length; i += 4) {
      const grey = 0.2126 * patch.data[i] + 0.7152 * patch.data[i + 1] + 0.0722 * patch.data[i + 2];
      patch.data[i] = patch.data[i + 1] = patch.data[i + 2] = grey;
    }
    context.putImageData(patch, left, top);
    texture.refresh();
    return key;
  }

  hit(bounds: Rect, action: () => void, options: {
    enabled?: () => boolean;
    paintedOn?: Phaser.GameObjects.Image; // Grayscale only the button area of the page.
    buttonImage?: Phaser.GameObjects.Image; // Grayscale the entire standalone sprite.
    parent?: Phaser.GameObjects.Container;
    hover?: (over: boolean) => void;
    clip?: (x: number, y: number) => boolean;
  } = {}): Control & { refresh: () => void } {
    const [x, y, w, h] = bounds;
    const interactive = () => this.alive && this.canInteract() && (options.enabled?.() ?? true);
    const activate = () => { if (interactive()) action(); };
    const zone = this.scene.add.zone(x, y, w, h).setOrigin(0);
    const clip = options.clip;
    if (clip) {
      zone.setInteractive({
        useHandCursor: true,
        hitArea: new Phaser.Geom.Rectangle(0, 0, w, h),
        hitAreaCallback: (area: Phaser.Geom.Rectangle, localX: number, localY: number) =>
          Phaser.Geom.Rectangle.Contains(area, localX, localY) && clip(x + localX, y + localY),
      });
    } else zone.setInteractive({ useHandCursor: true });
    (options.parent ?? this.root).add(zone);
    let pressed: number | null = null;
    let wasEnabled = true;
    const button = options.buttonImage ?? options.paintedOn;
    const source = button?.texture.key;
    const refresh = () => {
      const enabled = interactive();
      if (enabled === wasEnabled) return;
      wasEnabled = enabled;
      if (enabled) zone.setInteractive();
      else {
        pressed = null;
        zone.disableInteractive(true);
      }
      if (button && source) {
        const region: Rect | undefined = options.buttonImage ? undefined : [x - button.x, y - button.y, w, h];
        button.setTexture(enabled ? source : this.greyButtonTexture(source, region));
      }
    };
    const control = { enabled: interactive, focus: (_value: boolean) => {}, activate, refresh };
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (interactive()) pressed = pointer.id; });
    zone.on('pointerover', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch && interactive()) options.hover?.(true);
    });
    zone.on('pointerout', (pointer: Phaser.Input.Pointer) => {
      pressed = null;
      if (!pointer.wasTouch) options.hover?.(false);
    });
    zone.on('pointerupoutside', () => { pressed = null; });
    zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const wasPressed = pointer.id === pressed;
      pressed = null;
      if (wasPressed && interactive()) { this.pointerFocus(); activate(); }
    });
    this.controls.push(control);
    return control;
  }

  dismissOutside({ asset, bounds: [left, top] }: Slot, dismiss: () => void,
    insideCutout?: (x: number, y: number) => boolean) {
    // Catch clicks across the canvas without adding a Tab stop or letting them
    // reach the page beneath the panel. A filled cutout counts as inside.
    const backdrop = this.add(this.scene.add.zone(0, 0, size.width, size.height).setOrigin(0).setInteractive());
    const isOutside = (x: number, y: number) =>
      !insideCutout?.(x, y) && !this.scene.textures.getPixelAlpha(Math.floor(x - left), Math.floor(y - top), asset);
    let pressed: number | null = null;
    backdrop.on('pointerdown', (pointer: Phaser.Input.Pointer, x: number, y: number) => {
      pressed = isOutside(x, y) ? pointer.id : null;
    });
    backdrop.on('pointerout', () => { pressed = null; });
    backdrop.on('pointerup', (pointer: Phaser.Input.Pointer, x: number, y: number) => {
      const wasPressed = pressed === pointer.id;
      pressed = null;
      if (this.alive && this.canInteract() && wasPressed && isOutside(x, y)) dismiss();
    });
  }

  photoChoice(slot: { asset: string; bounds: Rect }, toggle: () => void) {
    const photo = this.image(slot, 'cover');
    const scale = photo?.scaleX ?? 1;
    const frame = photo && this.image(artSlot('recaptcha-selection-frame'));
    // The frame is authored in the same pixel scale as the photo, not fitted to the hit box.
    if (photo && frame) frame.setOrigin(0.5).setPosition(photo.x, photo.y).setScale(scale).setVisible(false);
    const [x, y, w, h] = slot.bounds;
    const focusOutline = this.add(this.scene.add.rectangle(x + 2, y + 2, w - 4, h - 4)
      .setOrigin(0).setStrokeStyle(3, 0x101014).setVisible(false));
    this.hit(slot.bounds, toggle).focus = value => { focusOutline.setVisible(value); };
    return (selected: boolean, onComplete?: () => void) => {
      frame?.setVisible(selected);
      if (!photo) { onComplete?.(); return; }
      this.scene.tweens.killTweensOf(photo);
      this.tween({
        targets: photo,
        scale: scale * (selected ? 0.9 : 1),
        alpha: selected ? 0.6 : 1,
        duration: 160,
        ease: 'Quad.Out',
        onComplete,
      });
    };
  }

  passwordField(bounds: Rect, options: { label: string; maxLength: number; enter: () => void; input?: () => void }) {
    const node = document.createElement('input');
    node.className = 'game-input';
    node.style.fontFamily = interfaceTextStyle.fontFamily;
    node.style.fontWeight = interfaceTextStyle.fontStyle;
    node.type = 'password';
    node.maxLength = options.maxLength;
    node.autocomplete = 'off';
    node.setAttribute('aria-label', options.label);
    node.setAttribute('autocapitalize', 'off');
    node.spellcheck = false;
    const canvas = this.scene.game.canvas;
    const [x, y, w, h] = bounds;
    const fontSize = 36;
    const inset = 14;
    const dotSource = this.scene.textures.exists(passwordDots.key)
      ? this.scene.textures.get(passwordDots.key).getSourceImage() : null;
    const dotSheet = dotSource instanceof HTMLImageElement ? dotSource : null;
    let sx = 1;
    const place = () => {
      const viewport = canvas.getBoundingClientRect();
      sx = viewport.width / size.width;
      const sy = viewport.height / size.height;
      Object.assign(node.style, {
        left: `${viewport.left + x * sx}px`, top: `${viewport.top + y * sy}px`,
        width: `${w * sx}px`, height: `${h * sy}px`,
        fontSize: `${fontSize * sy}px`, paddingInline: `${inset * sx}px`,
        letterSpacing: node.classList.contains('game-input--mirrored') ? `calc(${passwordDotAdvance * sx}px - 1ch)` : '',
      });
    };
    const interactive = () => this.alive && this.canInteract() && node.isConnected && !node.hidden && !node.disabled;
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.isComposing || event.repeat) return;
      event.preventDefault();
      if (interactive()) options.enter();
    };
    const edited = () => {
      node.removeAttribute('aria-invalid');
      options.input?.();
    };
    node.addEventListener('keydown', key);
    node.addEventListener('input', edited);
    document.body.append(node);
    this.fields.push(node);
    this.controls.push({ field: node, enabled: interactive, focus: () => {} });
    // Keep native editing and focus, but paint the visible field in scene order.
    const texture = dotSheet && this.scene.textures.createCanvas(`field:${Phaser.Utils.String.UUID()}`, w, h);
    if (dotSheet && texture) {
      const rendered = this.add(this.scene.add.image(x, y, texture).setOrigin(0));
      const paint = passwordPainter(texture.context, dotSheet, inset);
      const redraw = () => {
        const value = node.value;
        const countBefore = (offset: number) => [...value.slice(0, offset)].length;
        if (paint({
          count: countBefore(value.length),
          focused: document.activeElement === node,
          start: countBefore(node.selectionStart ?? value.length),
          end: countBefore(node.selectionEnd ?? value.length),
          scroll: sx > 0 ? node.scrollLeft / sx : 0,
        }, performance.now())) texture.refresh();
      };
      // Match the native mask's spacing to the painted dots for pointer and keyboard editing.
      node.style.fontFamily = 'monospace';
      node.classList.add('game-input--mirrored');
      this.scene.events.on(Phaser.Scenes.Events.UPDATE, redraw);
      this.cleanups.push(() => {
        this.scene.events.off(Phaser.Scenes.Events.UPDATE, redraw);
        rendered.destroy();
        this.scene.textures.remove(texture);
      });
    }
    const observer = new ResizeObserver(place);
    observer.observe(canvas);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    this.scene.scale.on('resize', place);
    place();
    this.cleanups.push(() => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      this.scene.scale.off('resize', place);
      node.removeEventListener('keydown', key);
      node.removeEventListener('input', edited);
      node.remove();
    });
    return node;
  }

  private submissionText(field: SubmissionTextField, x: number, y: number, text: string, style: {
    fontSize: string; strokeThickness: number; color: string; stroke: string;
  }) {
    const line = this.add(this.scene.add.container(x, y));
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = `${interfaceTextStyle.fontStyle} ${style.fontSize} ${interfaceTextStyle.fontFamily}`;
    const lineWidth = Math.ceil(context.measureText(text).width + style.strokeThickness);
    let prefix = '';
    const glyphs: { glyph: Phaser.GameObjects.Text; center: number }[] = [];
    const padding = 8; // Leave room for the glyph's ink to overhang its advance.
    for (const character of text) {
      prefix += character;
      if (character === ' ') continue;
      // Measure the prefix so spaces and kerning still affect each glyph's horizontal position.
      const advance = context.measureText(character).width;
      const left = context.measureText(prefix).width - advance - lineWidth / 2;
      const center = left + (advance + style.strokeThickness) / 2;
      const glyph = this.scene.add.text(left - padding, 0, character, {
        ...interfaceTextStyle, ...style, padding: { left: padding, right: padding },
      }).setOrigin(0, 0.5);
      line.add(glyph);
      glyphs.push({ glyph, center });
    }

    return (elapsedMs: number) => {
      // Move each already-rasterized glyph up/down; never rescale or redraw it.
      for (const { glyph, center } of glyphs) glyph.y = submissionGlyphOffset(field, center, elapsedMs);
    };
  }

  submission(message: string, late: boolean, replay: () => void) {
    const theme = late
      ? { tint: 0xb5262e, stroke: '#501319', headline: 'aw man :(' }
      : { tint: 0x198c3f, stroke: '#10351d', headline: 'yippee!' };
    this.add(this.scene.add.rectangle(0, 0, size.width, size.height, theme.tint, 0.48).setOrigin(0));
    const centerX = size.width / 2;
    const centerY = size.height / 2;
    const style = { color: '#ffffff', stroke: theme.stroke };
    const title = this.submissionText('title', centerX, centerY - 84, theme.headline, {
      ...style, fontSize: '144px', strokeThickness: 9,
    });
    const time = this.submissionText('time', centerX, centerY + 62, message, {
      ...style, fontSize: '48px', strokeThickness: 5,
    });
    let elapsedMs = 0;
    const animateText = (_time: number, delta: number) => {
      elapsedMs += delta;
      title(elapsedMs);
      time(elapsedMs);
    };
    const update = Phaser.Scenes.Events.UPDATE;
    animateText(0, 0);
    this.scene.events.on(update, animateText);
    this.cleanups.push(() => this.scene.events.off(update, animateText));

    const button = this.add(this.scene.add.container());
    const label = this.scene.add.text(0, 0, 'again?', {
      ...interfaceTextStyle, ...style, fontSize: '58px', strokeThickness: 6,
    }).setOrigin(0.5);
    button.add(label);
    let hovered = false;
    let focused = false;
    const updateLabel = () => label.setText(hovered || focused ? '>again?<' : 'again?');
    const control = this.hit([-160, -44, 320, 88], replay, {
      parent: button,
      hover: over => { hovered = over; updateLabel(); },
    });
    control.focus = value => { focused = value; updateLabel(); };

    // Poll while the button moves so hover also works with a stationary mouse.
    const input = this.scene.input;
    const pollRate = input.pollRate;
    input.setPollAlways();
    this.cleanups.push(() => input.setPollRate(pollRate));
    const motion = { phase: 0 };
    const place = () => {
      const { x, y } = replayButtonOffset(motion.phase);
      button.setPosition(centerX + x, centerY + 185 + y);
    };
    place();
    this.tween({ targets: motion, phase: Math.PI * 2, duration: 7600, repeat: -1, ease: 'Linear', onUpdate: place });
  }

  progress([x, y, w, h]: Rect) {
    // Keep the live progress graphics inside the already-painted bar.
    // There is no generated trough, border, label, or feedback outside it.
    const fill = this.add(this.scene.add.rectangle(x, y, w, h, 0x9bc53d).setOrigin(0).setVisible(false));
    const status = this.add(this.scene.add.text(x, y, '', {
      ...interfaceTextStyle, fontSize: '24px', color: '#000000',
      align: 'center', fixedWidth: w, fixedHeight: h, padding: { top: 3 },
    }).setOrigin(0).setCrop(0, 0, w, h).setVisible(false));
    return {
      set: (value: number, message?: string) => {
        if (!this.alive) return;
        const fraction = Math.max(0, Math.min(1, value || 0));
        fill.setScale(fraction, 1).setVisible(fraction > 0);
        status.setText(message ?? '').setVisible(!!message);
      },
    };
  }

  after(ms: number, action: () => void) {
    const timer = this.scene.time.delayedCall(ms, () => { if (this.alive) action(); });
    this.cleanups.push(() => timer.remove(false));
    return timer;
  }

  tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    const tween = this.scene.tweens.add(config);
    this.cleanups.push(() => { if (!tween.isDestroyed()) tween.remove(); });
  }

  destroy() {
    if (!this.alive) return;
    this.alive = false;
    this.cleanups.forEach(cleanup => cleanup());
    this.root.destroy();
  }
}
