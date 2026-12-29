type Brush = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;

// Still caustics, distant plankton and the light shaft are painted once per
// size. Keep this plate independent of the moving filaments above it.
export function paintWater(ctx: Brush, w: number, h: number) {
  let seed = 271;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  ctx.save();
  const sea = ctx.createLinearGradient(0, 0, w * .18, h);
  sea.addColorStop(0, '#061428');
  sea.addColorStop(.24, '#063a56');
  sea.addColorStop(.61, '#072044');
  sea.addColorStop(1, '#070e1e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);
  const shaft = ctx.createRadialGradient(w * .73, h * .04, 0, w * .69, 0, Math.max(w, h) * .72);
  shaft.addColorStop(0, '#38b8bdba');
  shaft.addColorStop(.4, '#046e9780');
  shaft.addColorStop(1, '#04205700');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = shaft;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(.8 * w, -.44 * h);
  // Reach the bottom corner even on the wide letter and landscape screens.
  const reach = Math.hypot(.8 * w, 1.44 * h) + .07 * w;
  for (let i = 0; i < 81; i++) {
    ctx.save();
    ctx.rotate(random() * 1.5 - .53);
    const width = (random() ** 2 * .068 + .004) * w;
    const beam = ctx.createLinearGradient(-width, 0, width, 0);
    beam.addColorStop(0, '#6ccce000');
    beam.addColorStop(.55, '#9beaff');
    beam.addColorStop(1, '#5edfff00');
    ctx.fillStyle = beam;
    ctx.globalAlpha = .014 + .038 * random();
    ctx.fillRect(-width, 0, width * 2, reach);
    ctx.restore();
  }
  ctx.translate(-.8 * w, .44 * h);
  const unit = Math.min(w, h) / 540;
  for (let i = 0; i < 740; i++) {
    const r = (.23 + random() ** 4 * 1.9) * unit;
    ctx.globalAlpha = .06 + .6 * random() ** 3;
    ctx.fillStyle = i % 7 ? '#9deaf8' : '#f4cea6';
    ctx.beginPath();
    ctx.arc(w * random(), h * random(), r, 0, 2 * PI);
    ctx.fill();
  }
  ctx.restore();
}

// Position is measured at the bell's rim. Each thread has a different length
// and phase; turns reach the tips later than they reach the body.
export function floatJelly(ctx: Brush, image: HTMLImageElement, x: number, y: number,
  width: number, rotation: number, t: number, current = 0, threads = 26) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const scale = width / 900;
  ctx.scale(scale, scale);
  const pulse = sin(t * 2.45 + .5);
  const radius = 1 + pulse * .037;
  const silk = ctx.createLinearGradient(0, -70, 0, 1070);
  silk.addColorStop(0, '#ffc290e6');
  silk.addColorStop(.38, '#edaba8aa');
  silk.addColorStop(.75, '#99dfff69');
  silk.addColorStop(1, '#79bfff00');
  ctx.strokeStyle = silk;
  for (let i = 0; i < threads; i++) {
    const angle = i * 2.4;
    const root = cos(angle) * 310;
    const start = sin(angle) * 69 - 18;
    const length = 930 - 220 * cos(i * .76) - Math.abs(root) * .67;
    ctx.lineWidth = (i % 5 === 0 ? 2.55 : 1.42);
    ctx.beginPath();
    ctx.moveTo(root * radius, start);
    let lastX = root * radius, lastY = start;
    for (let k = 1; k <= 28; k++) {
      const u = k / 28;
      const flow = t * 1.28 - u * 6.4;
      const spread = 105 * sin(flow + 1.6 * cos(angle)) + 42 * sin(1.37 * flow + i * .48)
        + 16 * sin(3 * flow + angle) - 290 * current * u;
      const x = root * radius * (1 + .09 * sin(u * 7)) + spread * u;
      const y = start + length * u + 20 * sin(u * 4 + t) * u;
      ctx.quadraticCurveTo(lastX, lastY, (x + lastX) / 2, (y + lastY) / 2);
      lastX = x;
      lastY = y;
    }
    ctx.stroke();
  }
  // The pulse starts at the rim. The long arms bend with the current.
  ctx.transform(radius, 0, -current * .096, 1 - pulse * .026, 0, 0);
  ctx.drawImage(image, -450, -344, 900, 1420);
  ctx.restore();
}

export function paintShoal(ctx: Brush, image: HTMLImageElement, w: number, h: number) {
  paintWater(ctx, w, h);
  ctx.save();
  const unit = Math.min(w, h);
  ctx.globalAlpha = .38;
  floatJelly(ctx, image, .09 * w, .45 * h, .21 * unit, -.41, 1, 0, 10);
  ctx.globalAlpha = .52;
  floatJelly(ctx, image, .88 * w, .62 * h, .24 * unit, .38, 2.4, 0, 10);
  ctx.globalAlpha = .23;
  floatJelly(ctx, image, .77 * w, .73 * h, .1 * unit, .21, .73, 0, 6);
  ctx.restore();
}
