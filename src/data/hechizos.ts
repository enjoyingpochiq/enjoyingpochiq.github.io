// Las cartas de hechizo de las entradas del blog. La clave es el nombre del fichero de la entrada, en minúsculas; el
// tema, la fase, el tipo y la certificación salen de su cabecera. Las imágenes van en public/hechizos/<clave>/ (cómo se
// hacen: arte/README.md). Una entrada que no esté aquí sale sin carta y se comparte con la imagen de siempre.
type Texto = { es: string; en: string };

export interface DatosHechizo {
  nombre: Texto;
  // Lo que se ve en la ilustración, para quien no puede verla
  escena: Texto;
  // Hasta 48 letras cada una, para que quepan en una línea
  necesitas: Texto;
  consigues: Texto;
  // El dorso: los pasos, cortos, y cómo se evita
  pasos: { es: string[]; en: string[] };
  // Si no son pasos seguidos sino caminos distintos, el título que los presenta
  caminos?: Texto;
  defensa: Texto;
  // Lo que acompaña a la carta al compartir el enlace
  frase: Texto;
}

export const hechizos: Record<string, DatosHechizo> = {
  nopac: {
    nombre: { es: 'noPac', en: 'noPac' },
    escena: {
      es: 'una máscara de rey con corona sobre una capucha vacía y, a su lado, el símbolo del dólar arrancado',
      en: 'a crowned king mask over an empty hood, with a torn-off dollar sign beside it',
    },
    necesitas: { es: 'Un usuario del dominio y una cuenta de equipo.', en: 'A domain user and a computer account.' },
    consigues: { es: 'Un ticket para el DC a nombre de Administrator.', en: 'A ticket to the DC in Administrator’s name.' },
    pasos: {
      es: ['Crear una cuenta de equipo', 'Vaciar sus SPN', 'Ponerle el nombre del DC, sin el $', 'Pedir un TGT', 'Devolverle su nombre', 'S4U2Self como Administrator'],
      en: ['Create a computer account', 'Clear its SPNs', 'Give it the DC’s name, without the $', 'Request a TGT', 'Give it its name back', 'S4U2Self as Administrator'],
    },
    defensa: { es: 'Parches de noviembre de 2021 y MachineAccountQuota a 0.', en: 'November 2021 patches and MachineAccountQuota set to 0.' },
    frase: { es: 'De usuario del dominio a Domain Admin quitando un $.', en: 'From domain user to Domain Admin by dropping a $.' },
  },
  'dpapi-offline': {
    nombre: { es: 'DPAPI offline', en: 'Offline DPAPI' },
    escena: {
      es: 'un cofre de hierro abierto que brilla por dentro, con una gran llave flotando encima',
      en: 'an open iron chest glowing from within, with a great key floating above it',
    },
    necesitas: { es: 'Los ficheros del perfil y la clave del usuario.', en: 'The profile files and the user’s password.' },
    consigues: { es: 'Las credenciales que Windows guardaba cifradas.', en: 'The credentials Windows kept encrypted.' },
    pasos: {
      es: ['Copiar Protect y Credentials', 'Sacar el SID del usuario', 'Descifrar la masterkey', 'Abrir el blob con ella', 'Leer la contraseña en claro'],
      en: ['Copy Protect and Credentials', 'Get the user’s SID', 'Decrypt the masterkey', 'Open the blob with it', 'Read the password in clear text'],
    },
    defensa: { es: 'No guardar credenciales en el equipo y proteger la backup key del dominio.', en: 'Keep credentials off the machine and protect the domain backup key.' },
    frase: { es: 'El cofre de Windows se abre lejos de su dueño.', en: 'The Windows chest opens far from its owner.' },
  },
  'targeted-kerberoasting-writespn': {
    nombre: { es: 'Targeted Kerberoasting', en: 'Targeted Kerberoasting' },
    escena: {
      es: 'un ticket lacrado que empieza a quemarse sobre un brasero de tres llamas azules',
      en: 'a sealed ticket starting to burn over a brazier with three blue flames',
    },
    necesitas: { es: 'Poder escribir el SPN de otra cuenta.', en: 'Write access to another account’s SPN.' },
    consigues: { es: 'Su TGS, para crackear la contraseña offline.', en: 'Its TGS, to crack the password offline.' },
    pasos: {
      es: ['Encontrar un WriteSPN', 'Poner un SPN falso', 'Pedir su TGS', 'Borrar el SPN', 'Crackear el hash offline'],
      en: ['Find a WriteSPN', 'Set a fake SPN', 'Request its TGS', 'Remove the SPN', 'Crack the hash offline'],
    },
    defensa: { es: 'Contraseñas de 25 caracteres o más, o gMSA, y auditar los cambios de SPN.', en: 'Passwords of 25+ characters, or gMSA, and auditing SPN changes.' },
    frase: { es: 'Un SPN falso y cualquier cuenta se puede tostar.', en: 'One fake SPN and any account can be roasted.' },
  },
  'restaurar-objetos-borrados-ad': {
    nombre: { es: 'Objetos borrados', en: 'Deleted objects' },
    escena: {
      es: 'una mano de hueso que sale de su tumba, delante de una lápida en la que pone «DELETED»',
      en: 'a skeletal hand rising from its grave before a headstone that reads “DELETED”',
    },
    necesitas: { es: 'Permiso para restaurar objetos del dominio.', en: 'The right to restore domain objects.' },
    consigues: { es: 'Una cuenta con su SID, sus grupos y sus ACL.', en: 'An account with its SID, groups and ACLs.' },
    pasos: {
      es: ['Listar los objetos borrados', 'Elegir una cuenta útil', 'Restaurarla por su GUID', 'Habilitarla si hace falta', 'Entrar con su contraseña'],
      en: ['List the deleted objects', 'Pick a useful account', 'Restore it by its GUID', 'Enable it if needed', 'Log in with its password'],
    },
    defensa: { es: 'Auditar quién tiene Reanimate-Tombstones y vigilar las restauraciones.', en: 'Audit who holds Reanimate-Tombstones and watch for restores.' },
    frase: { es: 'En Active Directory, lo borrado puede volver.', en: 'In Active Directory, the deleted can come back.' },
  },
  'cadena-abuso-acl': {
    nombre: { es: 'Cadena de ACL', en: 'ACL chain' },
    escena: {
      es: 'una cadena de acero que sube sola en espiral hasta una corona al rojo vivo',
      en: 'a steel chain spiralling up on its own towards a red-hot crown',
    },
    necesitas: { es: 'Un usuario con una ACE mal puesta sobre otro.', en: 'A user with a misplaced ACE over another.' },
    consigues: { es: 'Una identidad tras otra, hasta Domain Admin.', en: 'One identity after another, to Domain Admin.' },
    pasos: {
      es: ['Buscar qué controla tu usuario', 'GenericAll sobre A', 'ForceChangePassword sobre B', 'GenericWrite sobre C', 'WriteDACL sobre el dominio', 'DCSync'],
      en: ['Find what your user controls', 'GenericAll over A', 'ForceChangePassword over B', 'GenericWrite over C', 'WriteDACL over the domain', 'DCSync'],
    },
    defensa: { es: 'Mínimo privilegio en las ACL y BloodHound en modo defensivo.', en: 'Least privilege in ACLs, and BloodHound used defensively.' },
    frase: { es: 'Eslabón a eslabón, de un usuario cualquiera a Domain Admin.', en: 'Link by link, from any user to Domain Admin.' },
  },
  'exchange-ad': {
    nombre: { es: 'Exchange en AD', en: 'Exchange in AD' },
    escena: {
      es: 'un cuervo con las alas abiertas que lleva una carta lacrada entre las garras',
      en: 'a raven with outspread wings carrying a sealed letter in its claws',
    },
    necesitas: { es: 'Un grupo de Exchange o SYSTEM en su servidor.', en: 'An Exchange group, or SYSTEM on its server.' },
    consigues: { es: 'Seis caminos distintos hasta Domain Admin.', en: 'Six different paths to Domain Admin.' },
    pasos: {
      es: ['WriteDacl en el dominio', 'Organization Management', 'Servidor Exchange comprometido', 'DACL sobre DnsAdmins', 'Public-Information y SPN', 'altSecurityIdentities'],
      en: ['WriteDacl on the domain', 'Organization Management', 'Compromised Exchange server', 'DACL over DnsAdmins', 'Public-Information and SPN', 'altSecurityIdentities'],
    },
    caminos: { es: 'Seis caminos', en: 'Six paths' },
    defensa: { es: 'Exchange al día, volver a ejecutar /PrepareAD y separar permisos (AD split).', en: 'Up-to-date Exchange, /PrepareAD run again, and split permissions.' },
    frase: { es: 'El correo llega con permisos sobre todo el dominio.', en: 'The mail arrives with rights over the whole domain.' },
  },
  footprinting: {
    nombre: { es: 'Footprinting', en: 'Footprinting' },
    escena: {
      es: 'unas huellas encendidas que suben hasta una fortaleza, bajo un ojo rodeado de aros de metal',
      en: 'glowing footprints climbing to a fortress beneath an eye circled by metal rings',
    },
    necesitas: { es: 'Un objetivo, paciencia y buenas preguntas.', en: 'A target, patience and good questions.' },
    consigues: { es: 'El mapa de su superficie de ataque.', en: 'The map of its attack surface.' },
    pasos: {
      es: ['Certificados y subdominios', 'Registros DNS', 'Recursos en la nube', 'Empleados y repositorios', 'Servicios de cada equipo'],
      en: ['Certificates and subdomains', 'DNS records', 'Cloud resources', 'Staff and repositories', 'Services on each host'],
    },
    defensa: { es: 'Exponer solo los servicios que hagan falta y vigilar lo que se publica.', en: 'Expose only the services you need and watch what gets published.' },
    frase: { es: 'Ver la fortaleza entera antes de tocar la puerta.', en: 'See the whole fortress before touching the gate.' },
  },
  'bscp-sqli': {
    nombre: { es: 'SQL Injection', en: 'SQL Injection' },
    escena: {
      es: 'una base de datos de piedra atravesada por una daga, con grietas rojas y el texto «’ OR 1=1»',
      en: 'a stone database pierced by a dagger, with red cracks and the text “’ OR 1=1”',
    },
    necesitas: { es: 'Un parámetro que acabe dentro de la consulta.', en: 'A parameter that ends up inside the query.' },
    consigues: { es: 'Leer la base de datos y, a veces, el servidor.', en: 'The database and, sometimes, the server.' },
    pasos: {
      es: ['Probar con una comilla', 'Confirmar con OR 1=1', 'Reconocer el motor', 'Contar las columnas', 'Extraer con UNION SELECT'],
      en: ['Try a single quote', 'Confirm with OR 1=1', 'Identify the engine', 'Count the columns', 'Extract with UNION SELECT'],
    },
    defensa: { es: 'Consultas parametrizadas: la entrada nunca se une al texto de la consulta.', en: 'Parameterized queries: input never becomes part of the query text.' },
    frase: { es: 'Una comilla en su sitio abre la base de datos.', en: 'One well-placed quote opens the database.' },
  },
};
