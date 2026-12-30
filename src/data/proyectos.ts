// Tus proyectos públicos, en el orden en que salen en la portada. Para añadir uno, copia un bloque.
// Lo de «es» sale en la web en español y lo de «en», en la página en inglés (/en/).

type Texto = { es: string; en: string };

export interface Proyecto {
  nombre: string;
  // La que escriben las partículas en la portada
  palabra: string;
  url: string;
  destacado?: Texto;
  descripcion: Texto;
  tecnologias: string[];
}

export const proyectos: Proyecto[] = [
  {
    nombre: 'nmap-llm-assistant',
    palabra: 'nmap',
    url: 'https://github.com/enjoyingpochiq/nmap-llm-assistant',
    destacado: { es: 'Es mi TFG, con un 9,8', en: 'My final-year project, graded 9.8/10' },
    descripcion: {
      es: 'Asistente que lanza escaneos de Nmap a partir de instrucciones en lenguaje natural, con un LLM en local que valida cada comando antes de ejecutarlo e interpreta los resultados.',
      en: 'Assistant that turns natural-language instructions into Nmap scans, with a local LLM that validates each command before running it and explains the results.',
    },
    tecnologias: ['Python', 'Ollama', 'Nmap', 'Docker', 'RAG'],
  },
  {
    nombre: 'DNSEnumerator',
    palabra: 'DNS',
    url: 'https://github.com/enjoyingpochiq/DNSEnumerator',
    descripcion: {
      es: 'Herramienta para enumerar servidores DNS.',
      en: 'Tool for enumerating DNS servers.',
    },
    tecnologias: ['Python'],
  },
  {
    nombre: 'pentesting',
    palabra: 'root',
    url: 'https://github.com/enjoyingpochiq/pentesting',
    descripcion: {
      es: 'Mi ruta de aprendizaje: apuntes, write-ups y preparación de certificaciones.',
      en: 'My learning path: notes, write-ups and certification prep.',
    },
    tecnologias: [],
  },
];
