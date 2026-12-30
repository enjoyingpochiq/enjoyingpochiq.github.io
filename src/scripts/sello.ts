// El sello de cada alias: el mismo alias da siempre el mismo dibujo, y otro alias, otro distinto. Es un trazo de SVG en una
// caja de 100, que sirve igual para la página y para la imagen que se descarga.
function semilla(texto: string) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}
// Mayúsculas y espacios de los lados no cuentan
export const normal = (alias: string) => alias.trim().toLowerCase();
export const codigo = (alias: string) => semilla(normal(alias)).toString(16).padStart(8, '0').toUpperCase();

export function sello(alias: string) {
  let a = semilla(normal(alias));
  const azar = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const de = <T>(l: T[]) => l[Math.floor(azar() * l.length)];
  const en = (r: number, g: number) => `${(50 + r * Math.sin(g)).toFixed(2)} ${(50 - r * Math.cos(g)).toFixed(2)}`;
  const aro = (r: number, x = 50, y = 50) => `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const d = [aro(48), aro(40)];
  // La estrella: puntas y salto
  const [puntas, salto] = de([[5, 2], [7, 2], [7, 3], [8, 3], [9, 2], [9, 4], [11, 4], [11, 5]]);
  d.push(`M${Array.from({ length: puntas }, (_, i) => en(40, (2 * Math.PI * i * salto) / puntas)).join('L')}z`);
  const dentro = de([9, 12, 15]);
  d.push(aro(dentro));
  // En cada punta, un nudo o nada
  const nudo = de([0, 1.8, 2.6]);
  if (nudo) for (let i = 0; i < puntas; i++) {
    const g = (2 * Math.PI * i) / puntas;
    d.push(aro(nudo, 50 + 40 * Math.sin(g), 50 - 40 * Math.cos(g)));
  }
  // Los signos entre los dos aros
  const signos = de([18, 22, 26]);
  for (let i = 0; i < signos; i++) {
    const g = (2 * Math.PI * (i + 0.5)) / signos;
    const p = [[42, -1], [42, 1], [46, -1], [46, 1], [44, -1], [44, 1], [42, 0], [46, 0]].sort(() => azar() - 0.5).slice(0, 3 + Math.floor(azar() * 2));
    d.push(`M${p.map(([r, u]) => en(r, g + (u * 1.7) / r)).join('L')}`);
  }
  // El centro: una runa de cuatro trazos
  const k = dentro * 0.66;
  for (let i = 0; i < 4; i++) d.push(`M${en(k, (Math.PI / 4) * Math.floor(azar() * 8))}L${en(k * de([0, 0.5, 1]), (Math.PI / 4) * Math.floor(azar() * 8))}`);
  return d.join('');
}
