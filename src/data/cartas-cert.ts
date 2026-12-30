// Las cartas de las certificaciones de la portada. La clave es el id de src/data/certificaciones.ts, de donde salen el
// estado, el año y los módulos: al cambiarlo a 'obtenida', la carta se vuelve holográfica sola.
// La ilustración va en public/certificaciones/<id>/ (cómo se hacen: arte/README.md). Las pendientes, y las que no tengan
// ilustración, salen selladas (public/certificaciones/sellada/).
type Texto = { es: string; en: string };

export type IconoCert = 'diana' | 'web' | 'reloj' | 'sellos' | 'corona' | 'escudo';

export interface DatosCartaCert {
  // Lo que se ve en la ilustración, para quien no puede verla. Sin ella sale sellada
  escena?: Texto;
  tema: Texto;
  // Dos datos del examen, con una frase corta (hasta 48 letras, para que quepa en una línea)
  golpes: { icono: IconoCert; nombre: Texto; texto: Texto }[];
  // El dorso. En la que tenga módulos salen los terminados en vez de estos pasos
  dorso: { titulo: Texto; pasos: Texto[] };
}

export const escenaSellada: Texto = {
  es: 'un portón cerrado con cadenas y un sello con forma de cerradura',
  en: 'a great door shut with chains and a keyhole-shaped seal',
};

export const cartasCert: Record<string, DatosCartaCert> = {
  ejpt: {
    escena: {
      es: 'un encapuchado con una espada corta ante un mandoble gigante clavado en la roca, con un eclipse detrás',
      en: 'a hooded figure with a short sword before a giant greatsword set in the rock, with an eclipse behind it',
    },
    tema: { es: 'Pentesting', en: 'Pentesting' },
    golpes: [
      {
        icono: 'diana',
        nombre: { es: 'Hosts y redes', en: 'Hosts and networks' },
        texto: { es: 'Auditoría y explotación: el 60 % del examen.', en: 'Auditing and exploitation: 60% of the exam.' },
      },
      {
        icono: 'web',
        nombre: { es: 'Aplicaciones web', en: 'Web applications' },
        texto: { es: 'Del reconocimiento a la explotación.', en: 'From reconnaissance to exploitation.' },
      },
    ],
    dorso: {
      titulo: { es: 'Lo que demuestra', en: 'What it proves' },
      pasos: [
        { es: 'Metodologías de evaluación', en: 'Assessment methodologies' },
        { es: 'Auditoría de hosts y redes', en: 'Host and network auditing' },
        { es: 'Pentesting de hosts y redes', en: 'Host and network penetration testing' },
        { es: 'Pentesting de aplicaciones web', en: 'Web application penetration testing' },
      ],
    },
  },
  cpts: {
    escena: {
      es: 'un encapuchado con un báculo en el puente que lleva a una torre rodeada de hogueras',
      en: 'a hooded figure with a staff on the bridge to a tower ringed with fires',
    },
    tema: { es: 'Pentesting', en: 'Pentesting' },
    golpes: [
      {
        icono: 'reloj',
        nombre: { es: 'Diez días de examen', en: 'A ten-day exam' },
        texto: { es: 'Con un informe como el que recibe un cliente.', en: 'With a report like the ones clients receive.' },
      },
      {
        icono: 'sellos',
        nombre: { es: '28 módulos', en: '28 modules' },
        texto: { es: 'Cada uno enciende un tramo del marco.', en: 'Each one lights up a stretch of the frame.' },
      },
    ],
    dorso: { titulo: { es: 'Módulos terminados', en: 'Modules completed' }, pasos: [] },
  },
  bscp: {
    escena: {
      es: 'un encapuchado con una hoja al rojo ante una araña gigante en su tela',
      en: 'a hooded figure with a red-hot blade before a giant spider in its web',
    },
    tema: { es: 'Web', en: 'Web' },
    golpes: [
      {
        icono: 'reloj',
        nombre: { es: 'Cuatro horas de examen', en: 'A four-hour exam' },
        texto: { es: 'Dos aplicaciones, con tres fases cada una.', en: 'Two applications, with three stages each.' },
      },
      {
        icono: 'corona',
        nombre: { es: 'De usuario a administrador', en: 'From user to administrator' },
        texto: { es: 'Y de ahí, al fichero secreto del servidor.', en: 'And from there, to the secret file.' },
      },
    ],
    dorso: {
      titulo: { es: 'Las tres fases', en: 'The three stages' },
      pasos: [
        { es: 'Entrar con cualquier cuenta', en: 'Get into any user account' },
        { es: 'Llegar al panel de administración', en: 'Reach the admin interface' },
        { es: 'Leer un fichero secreto del servidor', en: 'Read a secret file from the server' },
      ],
    },
  },
  crtp: {
    tema: { es: 'Active Directory', en: 'Active Directory' },
    golpes: [
      {
        icono: 'reloj',
        nombre: { es: '24 horas de examen', en: 'A 24-hour exam' },
        texto: { es: 'Cinco servidores en varios dominios y bosques.', en: 'Five servers across domains and forests.' },
      },
      {
        icono: 'escudo',
        nombre: { es: 'Con los parches al día', en: 'Fully patched' },
        texto: { es: 'Se ataca la configuración, no un parche.', en: 'The target is the configuration.' },
      },
    ],
    dorso: {
      titulo: { es: 'Lo que espera detrás', en: 'What waits behind' },
      pasos: [
        { es: 'Un equipo como punto de partida', en: 'One machine as a foothold' },
        { es: 'Varios dominios y bosques', en: 'Several domains and forests' },
        { es: 'Cinco servidores que comprometer', en: 'Five servers to compromise' },
      ],
    },
  },
};
