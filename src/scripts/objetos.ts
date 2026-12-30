// Los objetos que forman las partículas en la portada, dibujados en un cuadro de 200 × 200.
const tau = Math.PI * 2;
type Dibujo = (g: CanvasRenderingContext2D) => void;

const DIBUJOS: Record<string, Dibujo> = {
  ticket: (g) => { g.lineWidth = 9; g.beginPath(); g.moveTo(20, 60); g.lineTo(180, 60); g.lineTo(180, 85); g.arc(180, 100, 15, -tau / 4, tau / 4, true); g.lineTo(180, 140); g.lineTo(20, 140); g.arc(20, 100, 15, tau / 4, -tau / 4, true); g.closePath(); g.stroke(); g.setLineDash([9, 8]); g.lineWidth = 6; g.beginPath(); g.moveTo(130, 66); g.lineTo(130, 136); g.stroke(); g.setLineDash([]); g.fillRect(45, 82, 60, 9); g.fillRect(45, 108, 40, 9); },
  tabla: (g) => { g.lineWidth = 7; g.strokeRect(25, 35, 150, 130); g.fillRect(25, 35, 150, 24); for (const x of [72, 124]) g.fillRect(x, 35, 6, 130); for (const y of [90, 124]) g.fillRect(25, y, 150, 6); },
  diana: (g) => { g.lineWidth = 9; for (const r of [70, 38]) { g.beginPath(); g.arc(100, 100, r, 0, tau); g.stroke(); } g.beginPath(); g.arc(100, 100, 11, 0, tau); g.fill(); for (const [x, y, w, h] of [[10, 96, 34, 8], [156, 96, 34, 8], [96, 10, 8, 34], [96, 156, 8, 34]]) g.fillRect(x, y, w, h); },
  terminal: (g) => { g.lineWidth = 8; g.strokeRect(18, 38, 164, 124); g.lineWidth = 14; g.beginPath(); g.moveTo(48, 72); g.lineTo(82, 100); g.lineTo(48, 128); g.stroke(); g.fillRect(96, 122, 48, 13); },
  usuario: (g) => { g.beginPath(); g.arc(100, 66, 34, 0, tau); g.fill(); g.beginPath(); g.moveTo(36, 176); g.arc(100, 172, 62, Math.PI, 0); g.closePath(); g.fill(); },
  candado: (g) => { g.fillRect(42, 88, 116, 88); g.lineWidth = 16; g.beginPath(); g.moveTo(66, 90); g.lineTo(66, 62); g.arc(100, 62, 34, Math.PI, 0); g.lineTo(134, 90); g.stroke(); g.clearRect(93, 118, 14, 32); },
  llave: (g) => { g.lineWidth = 16; g.beginPath(); g.arc(56, 100, 34, 0, tau); g.stroke(); g.fillRect(90, 92, 98, 16); g.fillRect(142, 104, 13, 26); g.fillRect(170, 104, 14, 32); },
  disco: (g) => { g.lineWidth = 9; for (const y of [44, 82, 120, 158]) { g.beginPath(); g.ellipse(100, y, 64, 20, 0, y === 44 ? tau / 2 : 0, y === 44 ? tau * 1.5 : tau / 2); g.stroke(); } g.fillRect(32, 44, 9, 114); g.fillRect(159, 44, 9, 114); },
  almohadilla: (g) => { g.lineWidth = 17; for (const [a, b, c, d] of [[76, 24, 58, 176], [142, 24, 124, 176], [28, 74, 180, 74], [20, 126, 172, 126]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } },
  corona: (g) => { g.beginPath(); g.moveTo(24, 58); g.lineTo(62, 98); g.lineTo(100, 38); g.lineTo(138, 98); g.lineTo(176, 58); g.lineTo(160, 142); g.lineTo(40, 142); g.closePath(); g.fill(); g.fillRect(40, 152, 120, 14); },
};

// Los puntos llenos del dibujo, en [x, y]
export function puntosDe(nombre: string): [number, number][] {
  const g = Object.assign(document.createElement('canvas'), { width: 200, height: 200 }).getContext('2d')!;
  g.fillStyle = g.strokeStyle = '#fff';
  (DIBUJOS[nombre] ?? DIBUJOS.terminal)(g);
  const px = g.getImageData(0, 0, 200, 200).data;
  const puntos: [number, number][] = [];
  for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) if (px[(y * 200 + x) * 4 + 3] > 128) puntos.push([x, y]);
  return puntos;
}
