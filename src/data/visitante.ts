// La carta del visitante (/carta/): lo que puede elegir cada persona. Las imágenes están en public/visitante/: una figura
// por especialidad (<id>.webp) y un fondo por tono (fondo-<tono>.webp). Cómo se hacen: arte/README.md.
type Texto = { es: string; en: string };

export interface Especialidad {
  id: string;
  tono: 'brasa' | 'hielo' | 'vela';
  nombre: Texto;
  // En la carta, si el nombre no cabe
  corto?: Texto;
  // Lo que flota entre las manos, para quien no puede verlo
  escena: Texto;
  // Trazos del icono, en una caja de 24
  icono: string;
  // Las dos habilidades, con una frase de hasta 48 letras para que quepa en una línea
  golpes: { nombre: Texto; texto: Texto }[];
}

export const especialidades: Especialidad[] = [
  {
    id: 'web',
    tono: 'brasa',
    nombre: { es: 'Web', en: 'Web' },
    corto: { es: 'Seguridad web', en: 'Web security' },
    escena: { es: 'una araña sobre un mundo envuelto en su tela', en: 'a spider on a world wrapped in its web' },
    icono: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 2.600 4.200 5.600 4.200 9s-1.200 6.400-4.200 9c-3-2.600-4.200-5.600-4.200-9S9 5.600 12 3z',
    golpes: [
      { nombre: { es: 'Inyección SQL', en: 'SQL injection' }, texto: { es: 'Una comilla de más y la base de datos habla.', en: 'One stray quote and the database talks.' } },
      { nombre: { es: 'XSS', en: 'XSS' }, texto: { es: 'Su código, en el navegador de otra persona.', en: "Their code, in someone else's browser." } },
    ],
  },
  {
    id: 'directorio',
    tono: 'brasa',
    nombre: { es: 'Active Directory', en: 'Active Directory' },
    escena: { es: 'la corona de quien manda en el dominio', en: 'the crown of whoever rules the domain' },
    icono: 'M3.500 18.500h17M4 15l-1.500-9 5.500 4 4-6.500 4 6.500 5.500-4L20 15z',
    golpes: [
      { nombre: { es: 'Kerberoasting', en: 'Kerberoasting' }, texto: { es: 'Pide un ticket y lo descifra en casa.', en: 'Asks for a ticket and cracks it at home.' } },
      { nombre: { es: 'DCSync', en: 'DCSync' }, texto: { es: 'Habla como un controlador y el dominio contesta.', en: 'Talks like a controller, and the domain answers.' } },
    ],
  },
  {
    id: 'redes',
    tono: 'brasa',
    nombre: { es: 'Redes e infraestructura', en: 'Networks and infrastructure' },
    corto: { es: 'Redes', en: 'Networks' },
    escena: { es: 'una red de nodos con cuatro ya encendidos', en: 'a mesh of nodes, four of them already lit' },
    icono: 'M12 3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM11 7.300 6 16.200M13 7.300l5 8.900M7 18h10',
    golpes: [
      { nombre: { es: 'Escaneo silencioso', en: 'Silent scan' }, texto: { es: 'Sabe qué puerto está abierto antes de llamar.', en: 'Knows which port is open before knocking.' } },
      { nombre: { es: 'Pivoting', en: 'Pivoting' }, texto: { es: 'Cada máquina es la puerta de la siguiente.', en: 'Every machine is the door to the next one.' } },
    ],
  },
  {
    id: 'malware',
    tono: 'brasa',
    nombre: { es: 'Malware y reversing', en: 'Malware and reversing' },
    corto: { es: 'Malware', en: 'Malware' },
    escena: { es: 'un escarabajo abierto por la costura', en: 'a beetle glowing along its seam' },
    icono: 'M12 8c-3 0-4.500 2.400-4.500 6s1.800 7 4.500 7 4.500-3.400 4.500-7-1.500-6-4.500-6zM12 8v13M9.500 8.300a2.500 2.500 0 0 1 5 0M7.500 13H3M21 13h-4.500M7.800 17 4 19.500M16.200 17l3.800 2.500M8 10 4.500 7M16 10l3.500-3',
    golpes: [
      { nombre: { es: 'Desensamblado', en: 'Disassembly' }, texto: { es: 'Lee lo que el programa no quería contar.', en: 'Reads what the program meant to hide.' } },
      { nombre: { es: 'Sandbox', en: 'Sandbox' }, texto: { es: 'Suelta al bicho donde no puede hacer daño.', en: 'Lets the bug loose where it can do no harm.' } },
    ],
  },
  {
    id: 'defensa',
    tono: 'hielo',
    nombre: { es: 'Defensa', en: 'Defense' },
    corto: { es: 'Blue team', en: 'Blue team' },
    escena: { es: 'un escudo con un rombo encendido', en: 'a shield with a glowing diamond' },
    icono: 'M12 2.500l8 3v6c0 5-3.400 8.300-8 10-4.600-1.700-8-5-8-10v-6zM8.500 12l2.500 2.500 4.500-5',
    golpes: [
      { nombre: { es: 'Caza de amenazas', en: 'Threat hunting' }, texto: { es: 'Encuentra al intruso antes que la alerta.', en: 'Finds the intruder before the alert does.' } },
      { nombre: { es: 'Contención', en: 'Containment' }, texto: { es: 'Aísla el equipo y el ataque se queda sin camino.', en: 'Isolates the host and the attack runs dry.' } },
    ],
  },
  {
    id: 'osint',
    tono: 'hielo',
    nombre: { es: 'OSINT e ingeniería social', en: 'OSINT and social engineering' },
    corto: { es: 'OSINT', en: 'OSINT' },
    escena: { es: 'un ojo dentro de una esfera de anillos', en: 'an eye inside a sphere of rings' },
    icono: 'M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7S4.500 16.500 2 12zM12 8.800a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400z',
    golpes: [
      { nombre: { es: 'Huella digital', en: 'Digital footprint' }, texto: { es: 'Con un nombre de usuario le sobra.', en: 'A username is more than enough.' } },
      { nombre: { es: 'Pretexto', en: 'Pretexting' }, texto: { es: 'Una buena historia abre más que una ganzúa.', en: 'A good story opens more than a lockpick.' } },
    ],
  },
  {
    id: 'curiosidad',
    tono: 'vela',
    nombre: { es: 'Curiosidad', en: 'Curiosity' },
    escena: { es: 'una vela encendida', en: 'a burning candle' },
    icono: 'M12 2.500c2 2.300 2.800 3.600 2.800 5a2.800 2.800 0 0 1-5.600 0c0-1.400.8-2.700 2.800-5zM12 10.300V13M8.500 13h7v8.500h-7z',
    golpes: [
      { nombre: { es: 'Preguntar por qué', en: 'Asking why' }, texto: { es: 'Así empieza quien acaba rompiendo cosas.', en: 'How everyone who breaks things starts out.' } },
      { nombre: { es: 'Trastear', en: 'Tinkering' }, texto: { es: 'Si tiene un botón, lo pulsa.', en: 'If it has a button, they press it.' } },
    ],
  },
];

// De menos a más: tantos rombos encendidos como su puesto en la lista
export const rangos: Texto[] = [
  { es: 'Aprendiz', en: 'Apprentice' },
  { es: 'Cazador', en: 'Hunter' },
  { es: 'Maestro', en: 'Master' },
  { es: 'Leyenda', en: 'Legend' },
];
