// Lo que comparten la escena y el mapa para no gastar de más en móviles y tabletas.

// Pantallas táctiles o estrechas: menos tarjeta gráfica y batería
export const ligero = () => innerWidth < 760 || matchMedia('(pointer: coarse)').matches;

// Píxeles del lienzo por cada píxel de la página. Las partículas son puntos difuminados: a 1,5 se ven igual que a 2 y
// se pintan casi la mitad de píxeles
export const resolucion = () => Math.min(devicePixelRatio || 1, ligero() ? 1.5 : 2);

// Si toca dibujar, con los milisegundos que han pasado desde el último dibujo. En las pantallas de 120 Hz se queda en 60
// por segundo; en reposo, 30
export const toca = (ms: number, reposo: boolean) => !ligero() || ms > (reposo ? 30 : 10);
