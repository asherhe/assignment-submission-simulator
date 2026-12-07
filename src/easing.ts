function cubicOut(t: number) {
  return 1 - (1 - t) ** 3;
}

export function cubicInOut(t: number) {
  return t < 0.5 ? 4 * t ** 3 : 0.5 + 0.5 * cubicOut(2 * t - 1);
}

export function backInEaseOut(t: number, pullback: number, outPower = 3) {
  const handoff = (3 + pullback) / (6 + pullback);
  if (t >= handoff) {
    const v = (t - handoff) / (1 - handoff);
    // Preserve the handoff slope. Powers below 3 can make the correction overshoot.
    const power = Math.max(3, outPower);
    return 1 - 0.5 * (1 - v) ** power * (1 + (power - 3) * v);
  }
  const v = t / handoff;
  return 0.5 * v * v * ((pullback + 1) * v - pullback);
}
