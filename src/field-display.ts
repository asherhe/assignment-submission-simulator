import { passwordDots } from './art-map.ts';

type FieldState = {
  count: number;
  focused: boolean;
  start: number;
  end: number;
  scroll: number;
};

export const passwordDotAdvance = passwordDots.width * passwordDots.scale;

// Accept only character counts and selection offsets; the painter never sees the password.
export function passwordPainter(context: CanvasRenderingContext2D, sheet: CanvasImageSource, inset: number) {
  const { width, height } = context.canvas;
  const { width: frameWidth, height: frameHeight, count: frames, scale } = passwordDots;
  const lineHeight = frameHeight * scale;
  const top = (height - lineHeight) / 2;
  const innerWidth = width - 2 * inset;
  const caretWidth = 2;
  let previousEdit: string | undefined;
  let previousCaret = false;
  let blinkStart = 0;

  return ({ count, focused, start, end, scroll }: FieldState, now: number): boolean => {
    const maxScroll = Math.max(0, count * passwordDotAdvance + caretWidth - innerWidth);
    let offset = Math.max(0, Math.min(scroll, maxScroll));
    if (focused && start === end) {
      // Keep the painted caret visible even if native mask metrics differ slightly.
      const caretX = start * passwordDotAdvance;
      offset = Math.min(caretX, Math.max(offset, caretX + caretWidth - innerWidth));
    }
    const edit = `${focused}:${start}:${end}:${offset}:${count}`;
    const changed = edit !== previousEdit;
    if (changed) blinkStart = now;
    const caret = focused && start === end && (now - blinkStart) % 1_000 < 500;
    if (!changed && caret === previousCaret) return false;
    previousEdit = edit;
    previousCaret = caret;

    context.clearRect(0, 0, width, height);
    context.save();
    context.beginPath();
    context.rect(inset, 0, innerWidth, height);
    context.clip();
    const x = (index: number) => inset - offset + index * passwordDotAdvance;
    if (focused && start !== end) {
      context.fillStyle = '#a8cafc';
      context.fillRect(x(start), top, x(end) - x(start), lineHeight);
    }
    for (let i = 0; i < count; i++) {
      context.drawImage(sheet, (i % frames) * frameWidth, 0, frameWidth, frameHeight,
        x(i), top, passwordDotAdvance, lineHeight);
    }
    if (caret) {
      context.fillStyle = '#000';
      context.fillRect(x(start), top, caretWidth, lineHeight);
    }
    context.restore();
    return true;
  };
}
