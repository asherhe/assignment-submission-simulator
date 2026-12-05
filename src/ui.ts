import Phaser from 'phaser';
import { screen, size, type Rect, type Slot } from './layout.ts';

export const colors = {
  text: '#f6f7ff', muted: '#b7c6df', warning: '#ffd279', success: '#9af0c8',
  panel: 0x16223b, surface: 0x263955, edge: 0x5e7599, accent: 0x334a80,
  border: 0xc5defe, gold: 0xffda87, screen: 0x101a2d,
};
const font = 'system-ui, sans-serif';
const mono = 'Consolas, monospace';

type TextOptions = { size?: number; color?: string; bold?: boolean; mono?: boolean; wrap?: number; align?: 'left' | 'center' | 'right' };
export type Control = { enabled: () => boolean; focus: (value: boolean) => void; activate?: () => void; field?: HTMLInputElement };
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
    const controls = this.controls().filter((control) => control.enabled());
    if (event.key === 'Tab' && controls.length) {
      event.preventDefault();
      const active = controls.findIndex((c) => c.field ? c.field === document.activeElement : c === this.current);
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

  add<T extends Phaser.GameObjects.GameObject>(object: T, group = this.root): T {
    group.add(object);
    return object;
  }

  group(x = 0, y = 0) {
    return this.add(this.scene.add.container(x, y));
  }

  box([x, y, w, h]: Rect, color: number, alpha = 1, group = this.root) {
    return this.add(this.scene.add.rectangle(x, y, w, h, color, alpha).setOrigin(0), group);
  }

  text(x: number, y: number, value: string, options: TextOptions = {}, group = this.root) {
    const text = this.scene.add.text(x, y, value, {
      fontFamily: options.mono ? mono : font,
      fontSize: `${options.size ?? 16}px`,
      fontStyle: options.bold ? 'bold' : 'normal',
      color: options.color ?? colors.text,
      align: options.align ?? 'left',
      wordWrap: options.wrap ? { width: options.wrap, useAdvancedWrap: true } : undefined,
    });
    text.setOrigin(options.align === 'center' ? 0.5 : options.align === 'right' ? 1 : 0, 0);
    return this.add(text, group);
  }

  slot(slot: Slot, options: { color?: number; group?: Phaser.GameObjects.Container; label?: boolean; debugAt?: readonly [number, number] } = {}): boolean {
    const { group = this.root, color = colors.panel } = options;
    const [x, y, w, h] = slot.bounds;
    if (this.scene.textures.exists(slot.asset)) {
      this.add(this.scene.add.image(x, y, slot.asset).setOrigin(0).setDisplaySize(w, h), group);
      return true;
    }
    if (slot.asset === 'laptop-bezel') {
      const [sx, sy, sw, sh] = screen;
      for (const strip of [[0, 0, size.width, sy], [0, sy + sh, size.width, size.height - sy - sh], [0, sy, sx, sh], [sx + sw, sy, size.width - sx - sw, sh]] as const) {
        this.box(strip, 0x0c1321, 1, group);
      }
      this.text(64, 485, 'LAPTOP BEZEL', { color: '#8199b8', size: 10, bold: true, mono: true }, group);
      return false;
    }
    this.box(slot.bounds, color, 1, group);
    if (options.label !== false) {
      const [tx, ty] = options.debugAt ?? [x + w - 10, y + 8];
      this.text(tx, ty, slot.label ?? slot.asset.replaceAll('-', ' ').toUpperCase(), {
        color: color === 0xf4d98d ? '#59451d' : '#a7b9d8', size: slot.label ? 10 : 9, bold: true, mono: true, align: 'right',
      }, group);
    }
    return false;
  }

  button(bounds: Rect, label: string, action: () => void, options: {
    art?: boolean; primary?: boolean; left?: boolean; size?: number; enabled?: () => boolean; selected?: () => boolean; surface?: boolean;
  } = {}) {
    const [x, y, w, h] = bounds;
    const enabled = options.enabled ?? (() => true);
    const interactive = () => this.alive && this.canInteract() && enabled();
    let hovered = false;
    let focused = false;
    const base = this.box(bounds, options.primary ? colors.accent : colors.surface, options.art || options.surface === false ? 0 : 1);
    const feedback = this.box(bounds, colors.border, 0);
    const text = this.text(options.left ? x + 13 : x + w / 2, y + h / 2, label, {
      size: options.size ?? 15, bold: true, align: options.left ? 'left' : 'center',
    }).setOrigin(options.left ? 0 : 0.5, 0.5);
    const zone = this.add(this.scene.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }));
    const refresh = () => {
      if (!this.alive) return;
      const selected = options.selected?.();
      const lit = enabled() && (focused || (hovered && this.canInteract()));
      feedback.setFillStyle(colors.border, lit ? 0.2 : selected ? 0.14 : 0);
      feedback.setStrokeStyle(lit || selected ? 2 : 0, focused ? colors.gold : colors.border, 1);
      text.setAlpha(enabled() ? 1 : 0.48);
    };
    const activate = () => { if (interactive()) action(); };
    const control: Control = { enabled: interactive, focus: (value) => { focused = value; refresh(); }, activate };
    zone.on('pointerover', () => { hovered = true; refresh(); });
    zone.on('pointerout', () => { hovered = false; refresh(); });
    let pressed: number | null = null;
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (interactive()) pressed = pointer.id; });
    zone.on('pointerout', () => { pressed = null; });
    zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const wasPressed = pointer.id === pressed;
      pressed = null;
      if (wasPressed && interactive()) { this.pointerFocus(); activate(); }
    });
    this.controls.push(control);
    refresh();
    return { text, base, refresh };
  }

  field(bounds: Rect, options: { label: string; type?: string; maxLength: number; digits?: boolean; mono?: boolean; art?: boolean; enter: (value: string) => void }) {
    if (!options.art) this.box(bounds, 0x0b1527).setStrokeStyle(1, colors.edge);
    const node = document.createElement('input');
    node.className = `game-input${options.mono ? ' game-input--numeric' : ''}`;
    node.type = options.type ?? 'text';
    node.maxLength = options.maxLength;
    node.autocomplete = 'off';
    node.setAttribute('aria-label', options.label);
    node.setAttribute('autocapitalize', 'off');
    node.spellcheck = false;
    if (options.digits) node.inputMode = 'numeric';
    const canvas = this.scene.game.canvas;
    const place = () => {
      const viewport = canvas.getBoundingClientRect();
      const sx = viewport.width / size.width;
      const sy = viewport.height / size.height;
      const [x, y, w, h] = bounds;
      Object.assign(node.style, {
        left: `${viewport.left + x * sx}px`, top: `${viewport.top + y * sy}px`, width: `${w * sx}px`, height: `${h * sy}px`,
        fontSize: `${(options.digits ? 22 : 18) * sy}px`, paddingInline: `${9 * sx}px`, outlineOffset: `${-2 * sx}px`,
      });
    };
    const sync = () => { if (options.digits) node.value = node.value.replace(/\D/g, '').slice(0, options.maxLength); };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.isComposing || event.repeat) return;
      event.preventDefault();
      if (this.canInteract()) options.enter(node.value);
    };
    node.addEventListener('input', sync);
    node.addEventListener('keydown', key);
    document.body.append(node);
    this.fields.push(node);
    this.controls.push({ field: node, enabled: () => this.alive && this.canInteract() && !node.disabled, focus: () => {} });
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
      node.remove();
    });
    return node;
  }

  after(ms: number, action: () => void) {
    const timer = this.scene.time.delayedCall(ms, () => { if (this.alive) action(); });
    this.cleanups.push(() => timer.remove(false));
  }

  tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    const tween = this.scene.tweens.add(config);
    this.cleanups.push(() => { if (!tween.isDestroyed()) tween.remove(); });
  }

  destroy() {
    this.alive = false;
    this.cleanups.forEach((cleanup) => cleanup());
    this.root.destroy();
  }
}
