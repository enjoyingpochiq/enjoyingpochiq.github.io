// Tus datos. Si cambia algo (correo, enlaces, herramientas), se cambia aquí y sale en toda la web.

export const perfil = {
  nombre: 'Alejandro Juan Hervás Vogt',
  nombreCorto: 'Alejandro Hervás',
  alias: 'alexherv',
  puesto: 'Pentester en EY',
  foco: 'Web, infraestructura y Active Directory.',
  correo: 'contacto@alexherv.com',
  github: 'https://github.com/enjoyingpochiq',
  linkedin: 'https://www.linkedin.com/in/alexherv/',
  // Lo que sale en Google y al compartir un enlace en LinkedIn
  descripcion:
    'Alejandro Hervás Vogt, pentester en EY (Málaga). Write-ups, técnicas y apuntes de seguridad ofensiva: web, APIs y Active Directory.',
  descripcionEn:
    'Alejandro Hervás Vogt, penetration tester at EY (Málaga, Spain). Write-ups, techniques and notes on offensive security: web, APIs and Active Directory.',
};

// Las herramientas que más usas y para qué («usoEn» es lo que sale en la página en inglés)
export const herramientas = [
  {
    nombre: 'Burp Suite',
    uso: 'Interceptar y repetir peticiones web, y hacer fuzzing de parámetros con Intruder.',
    usoEn: 'Intercepting and replaying web requests, and fuzzing parameters with Intruder.',
  },
  {
    nombre: 'Nmap',
    uso: 'Descubrir hosts, escanear puertos y servicios y lanzar scripts NSE.',
    usoEn: 'Host discovery, port and service scanning, and NSE scripts.',
  },
  {
    nombre: 'Python',
    uso: 'Scripts para automatizar payloads, fuerza bruta y exploits sencillos.',
    usoEn: 'Scripts to automate payloads, brute forcing and simple exploits.',
  },
  {
    nombre: 'Bash',
    uso: 'One-liners de post-explotación en Linux y para encadenar escaneos.',
    usoEn: 'Linux post-exploitation one-liners and chaining scans together.',
  },
];
