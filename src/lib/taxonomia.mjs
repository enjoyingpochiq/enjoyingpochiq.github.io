// Cómo se ordena el contenido por temas: el área (Active Directory, Web…) y la fase del pentest, con los
// mismos nombres y números que el playbook de la bóveda. Lo usan la web, el sitemap y el script de publicar,
// así que está en JavaScript normal.

// Cada área con contenido tiene su página: /temas/<id>/ (y /en/topics/<id>/ si hay algo suyo en inglés)
export const AREAS = {
  'active-directory': {
    es: 'Active Directory',
    en: 'Active Directory',
    tituloEs: 'Pentesting de Active Directory: técnicas y write-ups',
    tituloEn: 'Active Directory pentesting: techniques and write-ups',
    descripcionEs:
      'Ataques a dominios de Windows ordenados por fase: de la enumeración con un usuario cualquiera hasta Domain Admin.',
    descripcionEn: 'Attacks on Windows domains by phase: from enumeration with any domain user to Domain Admin.',
  },
  web: {
    es: 'Web',
    en: 'Web',
    tituloEs: 'Pentesting web: técnicas y apuntes',
    tituloEn: 'Web pentesting: techniques and notes',
    descripcionEs: 'Vulnerabilidades de aplicaciones web y APIs: cómo encontrarlas y cómo explotarlas.',
    descripcionEn: 'Web application and API vulnerabilities: how to find them and how to exploit them.',
  },
  infraestructura: {
    es: 'Infraestructura',
    en: 'Infrastructure',
    tituloEs: 'Pentesting de infraestructura: servicios de red',
    tituloEn: 'Infrastructure pentesting: network services',
    descripcionEs: 'Servicios de red como FTP, SMB, DNS, SNMP o bases de datos: cómo enumerarlos y sacarles partido.',
    descripcionEn: 'Network services such as FTP, SMB, DNS, SNMP or databases: how to enumerate and abuse them.',
  },
  windows: {
    es: 'Windows',
    en: 'Windows',
    tituloEs: 'Pentesting de Windows: escalada y post-explotación',
    tituloEn: 'Windows pentesting: privilege escalation and post-exploitation',
    descripcionEs: 'Escalada de privilegios y post-explotación en equipos Windows.',
    descripcionEn: 'Privilege escalation and post-exploitation on Windows hosts.',
  },
  linux: {
    es: 'Linux',
    en: 'Linux',
    tituloEs: 'Pentesting de Linux: escalada y post-explotación',
    tituloEn: 'Linux pentesting: privilege escalation and post-exploitation',
    descripcionEs: 'Escalada de privilegios y post-explotación en equipos Linux.',
    descripcionEn: 'Privilege escalation and post-exploitation on Linux hosts.',
  },
};

// Las fases del playbook «Metodología general», con su número
export const FASES = {
  preparacion: { numero: 0, es: 'Preparación', en: 'Preparation' },
  reconocimiento: { numero: 1, es: 'Reconocimiento', en: 'Reconnaissance' },
  enumeracion: { numero: 2, es: 'Enumeración', en: 'Enumeration' },
  explotacion: { numero: 3, es: 'Explotación', en: 'Exploitation' },
  'escalada-de-privilegios': { numero: 4, es: 'Escalada de privilegios', en: 'Privilege escalation' },
  'movimiento-lateral': { numero: 5, es: 'Movimiento lateral', en: 'Lateral movement' },
  credenciales: { numero: 6, es: 'Credenciales', en: 'Credential access' },
  persistencia: { numero: 7, es: 'Persistencia', en: 'Persistence' },
  limpieza: { numero: 8, es: 'Limpieza', en: 'Cleanup' },
  reporte: { numero: 9, es: 'Evidencias y reporte', en: 'Evidence and reporting' },
};

export const ID_AREAS = Object.keys(AREAS);
export const ID_FASES = Object.keys(FASES);
export const ORDEN_FASES = [...ID_FASES].sort((a, b) => FASES[a].numero - FASES[b].numero);

// Otras formas de escribir lo mismo (en inglés, abreviado o como se llama en el playbook)
const OTRAS_AREAS = {
  ad: 'active-directory',
  'directorio-activo': 'active-directory',
  infra: 'infraestructura',
  infrastructure: 'infraestructura',
  redes: 'infraestructura',
  red: 'infraestructura',
  servicios: 'infraestructura',
  'aplicaciones-web': 'web',
  api: 'web',
  apis: 'web',
};
const OTRAS_FASES = {
  preparation: 'preparacion',
  recon: 'reconocimiento',
  reconnaissance: 'reconocimiento',
  enumeration: 'enumeracion',
  exploitation: 'explotacion',
  escalada: 'escalada-de-privilegios',
  privesc: 'escalada-de-privilegios',
  'privilege-escalation': 'escalada-de-privilegios',
  pivoting: 'movimiento-lateral',
  'lateral-movement': 'movimiento-lateral',
  cracking: 'credenciales',
  'cracking-de-hashes': 'credenciales',
  'credential-access': 'credenciales',
  persistence: 'persistencia',
  cleanup: 'limpieza',
  'evidencias-y-reporte': 'reporte',
  reporting: 'reporte',
};

const aSlug = (valor) =>
  String(valor)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const vacio = (valor) => valor === undefined || valor === null || String(valor).trim() === '';

// «Active Directory», «active-directory» o «AD» → 'active-directory'. Lo que no reconoce lo devuelve tal cual
// (como slug) para que la comprobación diga qué valor es el que falla.
export function normalizarArea(valor) {
  if (Array.isArray(valor)) valor = valor[0];
  if (vacio(valor)) return undefined;
  const s = aSlug(valor);
  return OTRAS_AREAS[s] ?? s;
}

// «Escalada de privilegios», «privesc» o el número del playbook (4, «Fase 4», [4, 5] → la primera) → su id
export function normalizarFase(valor) {
  if (Array.isArray(valor)) valor = valor[0];
  if (vacio(valor)) return undefined;
  const numero = /^(?:fase\s*)?(\d+)(?:\.\d+)?$/i.exec(String(valor).trim());
  if (numero) return ID_FASES.find((f) => FASES[f].numero === Number(numero[1])) ?? `fase-${numero[1]}`;
  const s = aSlug(valor);
  return OTRAS_FASES[s] ?? s;
}
