// A time-parametrized page curl. Coordinates are relative to the binding.
// The front rolls into the fold, then the blank back passes over the rings.
const PageTurn = (() => {
  const { paper: ctx, width: W, height: H } = Calendar;
  const clamp = t => Math.min(1, Math.max(0, t));
  const mix = (a, b, t) => a + (b - a) * t;

  // 60 Hz keyframes: fold height and slope, free edge height and slope,
  // and the horizontal displacement of each end of the fold.
  const poses = [
    [ 0, 342,  0, 342,  0,   0, 0],
    [ 1, 340,  5, 340,  5,   0, 0],
    [ 2, 334, 14, 334, 14,  -1, 0],
    [ 3, 324, 24, 324, 24,  -2, 0],
    [ 4, 311, 31, 311, 31,  -3, 0],
    [ 5, 295, 37, 295, 37,  -5, 1],
    [ 6, 279, 39, 279, 39,  -6, 1],
    [ 7, 263, 40, 263, 40,  -8, 2],
    [ 8, 248, 38, 247, 40, -10, 2],
    [ 9, 232, 35, 228, 42, -11, 2],
    [11, 205, 29, 190, 43, -13, 3],
    [13, 181, 27, 153, 42, -14, 4],
    [15, 159, 22, 115, 40, -14, 4],
    [17, 138, 19,  76, 38, -13, 5],
    [20, 112, 16,  19, 32, -10, 6],
    [23,  87, 14, -39, 29,  -8, 6],
    [26,  64, 14, -96, 23,  -6, 6],
    [28,  49, 14,-130, 21,  -5, 5],
    [30,  36, 14,-153, 18,  -4, 4],
    [32,  21, 14,-164, 15,  -3, 3],
    [33,  13, 12,-161, 14,  -2, 2],
    [34,   6,  9,-158, 13,  -1, 1],
    [35,   2,  4,-153, 11,   0, 0],
    [36,   0,  1,-146,  9,   0, 0],
    [37,   0,  0,-135,  6,   0, 0],
    [38,   0,  0,-121,  3,   0, 0],
    [39,   0,  0,-105,  0,   0, 0],
    [41,   0,  0, -70, -1,   0, 0],
    [43,   0,  0, -34,  0,   0, 0],
    [44,   0,  0, -18,  0,   0, 0],
    [45,   0,  0,  -8,  0,   0, 0],
    [46,   0,  0,   0,  0,   0, 0]
  ];

  function pose(time) {
    const i = poses.findIndex(p => p[0] >= time);
    const a = poses[i - 1], b = poses[i];
    const t = (time - a[0]) / (b[0] - a[0]);
    const [, fold, slope, edge, tilt, left, right] = b.map((v, k) => mix(a[k], v, t));
    return { time, fold, slope, edge, tilt, left, right: W + right };
  }

  function shadow({ time, fold, slope, left, right }) {
    const lift = clamp(time / 3);
    const length = 12 + 61 * clamp(time / 10) * clamp((38 - time) / 9);
    const top = fold - 3;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 22);
    ctx.clip();
    ctx.transform(1, -slope / W, 0, 1, 0, top + slope / 2);
    const shade = ctx.createLinearGradient(0, 0, 0, length);
    shade.addColorStop(0, 'rgb(0 0 0 / .21)');
    shade.addColorStop(.18, 'rgb(0 0 0 / .105)');
    shade.addColorStop(.55, 'rgb(0 0 0 / .068)');
    shade.addColorStop(1, 'transparent');
    ctx.globalAlpha = lift * clamp((45 - time) / 10);
    ctx.fillStyle = shade;
    ctx.fillRect(left, 0, right - left, length);
    ctx.restore();
  }

  // Pre-filter the part of the print that wraps tightly around the moving
  // edge. Sampling full-size type there causes shimmer at shallow angles.
  const softPrint = new WeakMap();
  function soften(texture) {
    if (softPrint.has(texture)) return softPrint.get(texture);
    const copy = document.createElement('canvas');
    copy.width = Math.round(W * .72);
    copy.height = Math.round(H * .54);
    const ctx = copy.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(texture, 0, 0, copy.width, copy.height);
    softPrint.set(texture, copy);
    return copy;
  }

  function front(texture, { fold, slope, left, right, time }) {
    // The vertical derivative approaches zero where the paper turns away.
    // Each strip also widens and tilts as its distance from the binding grows.
    const exponent = 4 + 3.4 * clamp((fold - 236) / 64);
    const length = Math.min(H, fold * exponent / (exponent - 1));
    const step = 1.5;
    ctx.save();
    // Clip at the tangent of the curl. This also hides the compressed last
    // strip behind the reverse side when the edge is nearly vertical.
    const inset = 1.6 * clamp((time - 6) / 2);
    const clip = new Path2D();
    clip.moveTo(left, 0);
    clip.lineTo(right, 0);
    clip.lineTo(right, fold - slope / 2 - inset);
    clip.lineTo(left, fold + slope / 2 - inset);
    clip.closePath();
    ctx.clip(clip);
    let y = 0;
    for (let s = 0; s < length; s += step) {
      const end = Math.min(length, s + step);
      const t = end / length;
      const nextY = end - (length - fold) * t ** exponent;
      const bend = t ** (exponent - 1);
      const x = left * bend;
      const w = W + (right - left - W) * bend;
      const slant = slope * bend;
      const source = time > 2 && t > .71 ? soften(texture) : texture;
      const pixels = source.height / H;
      // Overlap the strips by a fraction of a pixel to keep their seams closed.
      const overlap = .45 + .5 * (exponent - 1) * slant * step / length;
      ctx.save();
      ctx.transform(1, -slant / w, 0, 1, x, y + slant / 2);
      ctx.drawImage(source, 0, s * pixels, source.width, (end - s + overlap) * pixels,
        0, 0, w, nextY - y + overlap);
      ctx.restore();
      y = nextY;
    }
    if (time < 12) {
      ctx.transform(1, -slope / (right - left), 0, 1, left, fold + slope / 2);
      const reflection = ctx.createLinearGradient(0, -20, 0, 0);
      reflection.addColorStop(0, '#ffffff00');
      reflection.addColorStop(.67, '#f1f1f144');
      reflection.addColorStop(1, '#d4d4d4b0');
      ctx.globalAlpha = clamp(time / 5);
      ctx.fillStyle = reflection;
      ctx.fillRect(0, -20, right - left, 20);
    }
    ctx.restore();
  }

  function back({ time, fold, slope, edge, tilt, left, right }) {
    const height = fold - edge;
    if (height <= .1) return;
    const out = clamp((time - 30) / 6);
    const settle = clamp((time - 34) / 7);
    const skew = (1 - out) * Math.min(1, height / 84);
    const x1 = left - 12 * skew + 4 * out;
    const x2 = right - 4 * skew - 4 * out;
    const y1 = edge + tilt / 2, y2 = edge - tilt / 2;
    const base1 = fold + slope / 2, base2 = fold - slope / 2;
    const r = Math.min(height / 2, 21 * clamp((33 - time) / 4));
    const bottomR = Math.min(height, 20 * clamp((time - 33) / 4));
    const bow = Math.min(5, height / 10);
    const path = new Path2D();
    path.moveTo(x1 + r, y1);
    path.lineTo(x2 - r, y2);
    path.quadraticCurveTo(x2, y2, x2 + r * .08, y2 + r);
    path.quadraticCurveTo(right + bow, (y2 + r + base2 - bottomR) / 2, right, base2 - bottomR);
    path.quadraticCurveTo(right, base2, right - bottomR, base2);
    path.lineTo(left + bottomR, base1);
    path.quadraticCurveTo(left, base1, left, base1 - bottomR);
    path.quadraticCurveTo(x1 - bow, (y1 + r + base1 - bottomR) / 2, x1, Math.min(y1 + r, base1));
    path.quadraticCurveTo(x1, y1, x1 + r, y1);
    path.closePath();

    const angle = (slope + tilt) / (2 * W);
    const light = ctx.createLinearGradient(W / 2, edge, W / 2 + height * angle, fold);
    const warmth = clamp((time - 10) / 16);
    const rim = clamp((time - 29) / 7);
    const peak = 214 + 41 * warmth;
    function stop(t, value, tone = 0) {
      const v = Math.round(mix(value, 255, settle));
      light.addColorStop(t, 'rgb(' + v + ',' + v + ',' + Math.round(v - tone * (1 - settle)) + ')');
    }
    stop(0, peak - 55 * rim, 0);
    stop(.06, peak - 26 * rim, 1);
    stop(.25, peak, 1);
    stop(.5, 207 + 40 * warmth, 4 * warmth);
    stop(.75, 201 + 26 * warmth, 2 * warmth);
    stop(.93, 195 + 12 * warmth);
    stop(1, 187);
    ctx.save();
    ctx.shadowBlur = ctx.getTransform().a * 10;
    ctx.shadowColor = 'rgb(0 0 0 / .10)';
    ctx.shadowOffsetY = -ctx.getTransform().a;
    ctx.fillStyle = light;
    ctx.fill(path);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgb(0 0 0 / .04)';
    ctx.lineWidth = .65;
    ctx.stroke(path);
    ctx.clip(path);
    const rimLight = ctx.createLinearGradient(W / 2, edge, W / 2 + 25 * angle, edge + 25);
    rimLight.addColorStop(0, 'rgb(0 0 0 / ' + .1 * settle + ')');
    rimLight.addColorStop(1, 'transparent');
    ctx.fillStyle = rimLight;
    ctx.fill(path);
    ctx.restore();
  }

  function render(earlier, later, frame) {
    if (frame <= 0) return Calendar.draw(earlier);
    if (frame >= 46) return Calendar.draw(later);
    const p = pose(frame);
    // Use the high-resolution textures directly while dragging. Rebuilding
    // mipmaps for each narrow strip is expensive on software-rendered canvases.
    ctx.save();
    ctx.imageSmoothingQuality = 'low';
    Calendar.draw(later, false);
    shadow(p);
    if (frame < 23) front(earlier.canvas, p);
    if (frame < 35) Calendar.drawRings();
    back(p);
    if (frame >= 35) Calendar.drawRings();
    ctx.restore();
  }

  return { render };
})();
