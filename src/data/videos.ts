// El write-up en vídeo de cada máquina. Vale para las dos versiones (español e inglés) y manda el campo «video» de
// la nota, si lo tiene. Sin «url» no sale nada en la página, así que se puede preparar antes de subirlo a YouTube.
// La imagen de la caja es public/videos/<máquina>.jpg (1280 × 720).
export interface Video {
  url: string;
  // El día que se publicó en YouTube (AAAA-MM-DD) y lo que dura: los pide Google para enseñar el vídeo en sus resultados
  publicado: string;
  segundos: number;
  descripcion: { es: string; en: string };
}

export const videos: Record<string, Video> = {
  voleur: {
    url: 'https://www.youtube.com/watch?v=gWYZJppEChM',
    publicado: '2026-12-31',
    segundos: 292,
    descripcion: {
      es: 'Voleur, de Hack The Box, paso a paso: de un Excel con contraseña al control de un dominio de Active Directory sin NTLM.',
      en: 'Hack The Box Voleur step by step, in Spanish: from a password-protected Excel file to owning an Active Directory domain without NTLM.',
    },
  },
  administrator: {
    url: 'https://www.youtube.com/watch?v=EwiKOHAsqzk',
    publicado: '2027-01-01',
    segundos: 224,
    descripcion: {
      es: 'Administrator, de Hack The Box, paso a paso: una cadena de permisos de Active Directory desde un usuario cualquiera hasta el control del dominio.',
      en: 'Hack The Box Administrator step by step, in Spanish: an Active Directory permission chain from an ordinary user to owning the domain.',
    },
  },
};
