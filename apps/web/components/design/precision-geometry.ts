export const turn = 2 * Math.PI;
export const cycle = 11.4;
export const morphDuration = cycle * 2;

export interface Frame {
  accent: string;
  background: string;
  ctx: CanvasRenderingContext2D;
  ink: string;
  phase: number;
}

export function bindPrecisionCanvas(
  canvas: HTMLCanvasElement,
  draw: (frame: Frame) => void
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  const style = getComputedStyle(canvas);
  return (seconds: number) => {
    const width = Math.round(
      canvas.clientWidth * Math.min(devicePixelRatio, 2)
    );
    if (!width) {
      return;
    }
    const height = Math.round((width * 440) / 600);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = width / 600;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 600, 440);
    draw({
      ctx,
      phase: (seconds * turn) / cycle,
      ink: style.color,
      accent: style.getPropertyValue("--chart-1").trim() || style.color,
      background: style.backgroundColor,
    });
  };
}

export function bell(x: number) {
  return Math.exp(-x * x);
}

export function camera(yaw: number, pitch: number, originY = 275) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return (x: number, y: number, z: number) => {
    const distance = x * sy + z * cy;
    const scale = 1250 / (1350 - distance * cp - y * sp);
    return {
      x: 300 + (x * cy - z * sy) * scale,
      y: originY + (distance * sp - y * cp) * scale,
    };
  };
}

export type Project = ReturnType<typeof camera>;

export function measure(
  { ctx, ink, accent }: Frame,
  point: { x: number; y: number },
  value: number,
  top: number
) {
  const labelY = top - 26;
  // Reserve a full reading so crossing 100 never makes the leader jump.
  ctx.font = `${Math.max(13, 6600 / ctx.canvas.clientWidth)}px ui-monospace, monospace`;
  const stemX = Math.min(point.x, 570 - ctx.measureText("000.00").width);
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 3, 0, turn);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(point.x, point.y - 7);
  ctx.lineTo(stemX, labelY);
  ctx.lineTo(stemX + 16, labelY);
  ctx.stroke();
  ctx.fillText(value.toFixed(2), stemX + 22, labelY + 4);
}
