function luminance(rgb) {
  const channels = rgb.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1);
  if (!channels) throw new Error(`not an opaque rgb() colour: ${rgb}`);
  const [r, g, b] = channels.map((channel) => channel / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio of two computed `rgb(r, g, b)` colours. */
export function contrast(one, other) {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
