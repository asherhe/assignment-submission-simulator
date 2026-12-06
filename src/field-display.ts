type FieldState = {
  value: string;
  focused: boolean;
  start: number;
  end: number;
  scroll: number;
};

export function fieldPainter(context: CanvasRenderingContext2D, font: string, fontSize: number, inset: number) {
  const { width, height } = context.canvas;
  const top = (height - fontSize) / 2;
  context.font = font;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  let previousEdit: string | undefined;
  let previousCaret = false;
  let blinkStart = 0;

  return ({ value, focused, start, end, scroll }: FieldState, now: number): boolean => {
    const edit = `${focused}:${start}:${end}:${scroll}:${value}`;
    const changed = edit !== previousEdit;
    if (changed) blinkStart = now;
    const caret = focused && start === end && (now - blinkStart) % 1_000 < 500;
    if (!changed && caret === previousCaret) return false;
    previousEdit = edit;
    previousCaret = caret;

    context.clearRect(0, 0, width, height);
    context.save();
    context.beginPath();
    context.rect(inset, 0, width - 2 * inset, height);
    context.clip();
    const x = inset - scroll;
    const offset = (index: number) => x + context.measureText(value.slice(0, index)).width;
    if (focused && start !== end) {
      const left = offset(start);
      context.fillStyle = '#a8cafc';
      context.fillRect(left, top, offset(end) - left, fontSize);
    }
    context.fillStyle = '#000';
    context.fillText(value, x, height / 2);
    if (caret) context.fillRect(Math.min(offset(start), width - inset - 2), top, 2, fontSize);
    context.restore();
    return true;
  };
}
