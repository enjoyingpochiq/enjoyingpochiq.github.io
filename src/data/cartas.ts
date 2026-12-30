// Las cartas de los write-ups. La clave es el nombre del fichero del write-up; la dificultad, el sistema y los pasos
// salen de su cabecera. Las imágenes van en public/cartas/<clave>/ (cómo se hacen: arte/README.md). Un write-up que no
// esté aquí sale sin carta y se comparte con la imagen de siempre.
type Texto = { es: string; en: string };

export interface DatosCarta {
  // Lo que se ve en la ilustración, para quien no puede verla
  escena: Texto;
  // Las dos técnicas de delante, con una frase corta (hasta 48 letras, para que quepa en una línea)
  golpes: { icono: 'diana' | 'usuario' | 'llama' | 'disco' | 'cadena' | 'llave'; nombre: Texto; texto: Texto }[];
  // Lo que acompaña a la carta al compartir el enlace
  frase: Texto;
}

export const cartas: Record<string, DatosCarta> = {
  voleur: {
    escena: {
      es: 'un ladrón encapuchado con una llave, ante una puerta con forma de cerradura que vigila Cerbero',
      en: 'a hooded thief holding a key before a keyhole-shaped gate guarded by Cerberus',
    },
    golpes: [
      {
        icono: 'diana',
        nombre: { es: 'Kerberoasting dirigido', en: 'Targeted Kerberoasting' },
        texto: { es: 'Un SPN prestado convierte la cuenta en presa.', en: 'A borrowed SPN turns the account into prey.' },
      },
      {
        icono: 'usuario',
        nombre: { es: 'Restauración de usuario borrado', en: 'Deleted-user restore' },
        texto: { es: 'Lo que se borró del dominio vuelve con su clave.', en: 'What was erased returns with its password.' },
      },
    ],
    frase: { es: 'Nueve pasos hasta SYSTEM en un dominio sin NTLM.', en: 'Nine steps to SYSTEM in a domain without NTLM.' },
  },
  forest: {
    escena: {
      es: 'un encapuchado con una antorcha ante un árbol ardiendo por dentro, con un cráneo de ciervo por guardián',
      en: 'a hooded figure with a torch before a tree burning from within, guarded by a stag skull',
    },
    golpes: [
      {
        icono: 'llama',
        nombre: { es: 'AS-REP Roasting', en: 'AS-REP Roasting' },
        texto: { es: 'Quien no pide preautenticación regala su hash.', en: 'No pre-authentication, and the hash is yours.' },
      },
      {
        icono: 'disco',
        nombre: { es: 'DCSync', en: 'DCSync' },
        texto: { es: 'Se hace pasar por el guardián y pide los hashes.', en: 'Pose as the guardian and ask for the hashes.' },
      },
    ],
    frase: { es: 'De una sesión nula a SYSTEM en seis pasos.', en: 'From a null session to SYSTEM in six steps.' },
  },
  administrator: {
    escena: {
      es: 'un encapuchado que sujeta las cadenas de un rey gigante, coronado y sentado en su trono',
      en: 'a hooded figure holding the chains of a giant crowned king on his throne',
    },
    golpes: [
      {
        icono: 'cadena',
        nombre: { es: 'GenericAll', en: 'GenericAll' },
        texto: { es: 'Control total de otra cuenta: el primer eslabón.', en: 'Full control of an account: the first link.' },
      },
      {
        icono: 'llave',
        nombre: { es: 'ForceChangePassword', en: 'ForceChangePassword' },
        texto: { es: 'Cambia la clave ajena sin saber la anterior.', en: 'A new password, without knowing the old one.' },
      },
    ],
    frase: { es: 'Una cadena de permisos de cinco pasos hasta SYSTEM.', en: 'A five-step chain of permissions to SYSTEM.' },
  },
};
