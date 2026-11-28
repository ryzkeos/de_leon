export function paint_wall(context: CanvasRenderingContext2D, width: number, height: number): void {
  const size = Math.max(width, height);

  context.fillStyle = '#06110c';
  context.fillRect(0, 0, width, height);

  const stripe = Math.max(48, width / 14);
  for (let x = 0, index = 0; x < width; x += stripe, index += 1) {
    context.fillStyle = index % 2 === 0 ? 'rgba(200, 255, 46, 0.028)' : 'rgba(0, 0, 0, 0.1)';
    context.fillRect(x, 0, stripe, height);
  }

  context.save();
  context.strokeStyle = 'rgba(214, 255, 232, 0.07)';
  context.lineWidth = 2;
  const margin = Math.min(width, height) * 0.06;
  context.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
  context.beginPath();
  context.moveTo(width / 2, margin);
  context.lineTo(width / 2, height - margin);
  context.stroke();
  context.beginPath();
  context.arc(width / 2, height / 2, Math.min(width, height) * 0.16, 0, Math.PI * 2);
  context.stroke();
  const box_w = width * 0.14;
  const box_h = height * 0.4;
  context.strokeRect(margin, (height - box_h) / 2, box_w, box_h);
  context.strokeRect(width - margin - box_w, (height - box_h) / 2, box_w, box_h);
  context.restore();

  for (const corner of [0.12, 0.88]) {
    const glow = context.createRadialGradient(width * corner, 0, 0, width * corner, 0, size * 0.65);
    glow.addColorStop(0, 'rgba(200, 255, 46, 0.16)');
    glow.addColorStop(0.4, 'rgba(200, 255, 46, 0.04)');
    glow.addColorStop(1, 'rgba(200, 255, 46, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }

  const vignette = context.createRadialGradient(width / 2, height / 2, size * 0.15, width / 2, height / 2, size * 0.8);
  vignette.addColorStop(0, 'rgba(0, 8, 4, 0)');
  vignette.addColorStop(1, 'rgba(0, 8, 4, 0.78)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}
