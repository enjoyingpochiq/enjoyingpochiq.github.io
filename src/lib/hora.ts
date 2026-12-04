// Las fechas de «proximamente» se escriben en hora de Madrid («2026-12-11 20:00»), que es la que tiene quien
// las pone, aunque la web se construya en un servidor que va en UTC.
const ZONA = 'Europe/Madrid';

// Minutos que va Madrid por delante de UTC en ese instante: 60 en invierno y 120 en verano
function desfase(instante: number): number {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: ZONA,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(new Date(instante))
      .map((p) => [p.type, p.value]),
  );
  const comoUTC = Date.UTC(+partes.year, +partes.month - 1, +partes.day, +partes.hour, +partes.minute);
  return Math.round((comoUTC - instante) / 60000);
}

function deMadrid(anio: number, mes: number, dia: number, hora: number, minuto: number): Date {
  const local = Date.UTC(anio, mes, dia, hora, minuto);
  // Se resta el desfase de ese día y se repite con el resultado, por si cae justo en el cambio de hora
  const aproximado = local - desfase(local) * 60000;
  return new Date(local - desfase(aproximado) * 60000);
}

// «2026-12-11 20:00», «2026-12-11T20:00» o «2026-12-11» (medianoche) → el instante en que eso pasa en Madrid.
// Si el texto ya dice su zona (Z o +01:00), se respeta.
export function horaDeMadrid(valor: unknown): Date | undefined {
  if (valor === undefined || valor === null || String(valor).trim() === '') return undefined;
  // El YAML convierte «2026-12-11» en la medianoche UTC de ese día: se toma como medianoche en Madrid
  if (valor instanceof Date) {
    return deMadrid(valor.getUTCFullYear(), valor.getUTCMonth(), valor.getUTCDate(), valor.getUTCHours(), valor.getUTCMinutes());
  }
  const texto = String(valor).trim();
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto)) return new Date(texto);
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?$/.exec(texto);
  if (!m) return new Date(Number.NaN);
  return deMadrid(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
}
