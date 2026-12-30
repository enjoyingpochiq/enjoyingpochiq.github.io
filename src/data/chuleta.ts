// La chuleta (/chuleta/ y /en/cheatsheet/) saca los comandos de los bloques de código de los write-ups y del blog
// (src/lib/chuleta.ts). Aquí se dice a qué técnica va cada uno y qué hace. Un comando sin regla sale igual, en «Otros»,
// con el comentario que lleve encima o el título de su apartado.
import type { Idioma } from '../lib/contenido';

type Texto = Record<Idioma, string>;

// En el orden en que salen, que es más o menos el de un pentest. «palabra» es lo que escriben las partículas al elegirla.
// Los comandos de cada una van en el orden de las reglas de abajo o, con «comoEnLaNota», en el de la entrada
export const tecnicas = {
  osint: { es: 'Dominios y nube', en: 'Domains and cloud', palabra: 'OSINT' },
  puertos: { es: 'Escaneo de puertos', en: 'Port scanning', palabra: 'nmap' },
  ftp: { es: 'FTP', en: 'FTP', palabra: 'FTP', comoEnLaNota: true },
  smb: { es: 'SMB', en: 'SMB', palabra: 'SMB', comoEnLaNota: true },
  sqli: { es: 'SQL Injection', en: 'SQL injection', palabra: 'SQLi' },
  'enumeracion-ad': { es: 'Enumeración de AD', en: 'AD enumeration', palabra: 'AD' },
  kerberos: { es: 'Tickets de Kerberos', en: 'Kerberos tickets', palabra: 'Kerberos' },
  'as-rep-roasting': { es: 'AS-REP Roasting', en: 'AS-REP Roasting', palabra: 'AS-REP' },
  kerberoasting: { es: 'Kerberoasting', en: 'Kerberoasting', palabra: 'Kerberoast' },
  acl: { es: 'Abuso de ACL', en: 'ACL abuse', palabra: 'ACL' },
  exchange: { es: 'Exchange', en: 'Exchange', palabra: 'Exchange' },
  dnsadmins: { es: 'DnsAdmins', en: 'DnsAdmins', palabra: 'DnsAdmins' },
  nopac: { es: 'noPac', en: 'noPac', palabra: 'noPac' },
  certificados: { es: 'Certificados', en: 'Certificates', palabra: 'PKINIT' },
  'objetos-borrados': { es: 'Objetos borrados de AD', en: 'Deleted AD objects', palabra: 'Restore' },
  dcsync: { es: 'DCSync y NTDS.dit', en: 'DCSync and NTDS.dit', palabra: 'DCSync' },
  dpapi: { es: 'DPAPI', en: 'DPAPI', palabra: 'DPAPI' },
  lsass: { es: 'Credenciales en memoria', en: 'Credentials in memory', palabra: 'LSASS' },
  crackeo: { es: 'Crackeo de hashes', en: 'Hash cracking', palabra: 'hashcat' },
  'movimiento-lateral': { es: 'Movimiento lateral', en: 'Lateral movement', palabra: 'WinRM' },
  persistencia: { es: 'Persistencia', en: 'Persistence', palabra: 'backdoor' },
  otros: { es: 'Otros', en: 'Other', palabra: 'Otros' },
} satisfies Record<string, Texto & { palabra: string; comoEnLaNota?: boolean }>;
export type Tecnica = keyof typeof tecnicas;

// Lo que no es para una chuleta: abrir un Excel, una dirección para el navegador o un comando al que le falta el dominio
export const omitir = [/^libreoffice /, /^ftp:\/\//, /^impacket-getTGT -hashes .* administrator$/];

export interface Regla {
  si: RegExp;
  // En vez del comando, mira los títulos bajo los que está: sirve para apartados enteros, como el de FTP
  enTitulos?: boolean;
  t: Tecnica;
  // Qué hace. Sin esto se usa el comentario del bloque
  es?: string;
  en?: string;
  // Si varias entradas lo escriben de forma distinta, sale solo la primera y se enlazan todas
  una?: boolean;
}

// Manda la primera que coincide con el comando tal como está en la nota. Dentro de cada técnica salen en este orden, salvo con «comoEnLaNota»
export const reglas: Regla[] = [
  { si: /crt\.sh/, t: 'osint' },
  { si: /^dig /, t: 'osint' },
  { si: /^site:/, t: 'osint' },

  { si: /^nmap (?=.*-p-( |$))/, t: 'puertos', es: 'Todos los puertos TCP, rápido', en: 'All TCP ports, fast', una: true },
  { si: /^nmap .*-sSCV/, t: 'puertos', es: 'Versiones y scripts de los puertos abiertos', en: 'Versions and scripts on the open ports', una: true },

  { si: /-M nopac/i, t: 'nopac', es: 'Comprobar si el DC es vulnerable y cuántas cuentas de equipo puedes crear', en: 'Check whether the DC is vulnerable and how many machine accounts you can create' },
  { si: /^impacket-addcomputer .*-method/, t: 'nopac', es: '1. Crear la cuenta de equipo', en: '1. Create the machine account' },
  { si: /'ATTACK01\$' servicePrincipalName/, t: 'nopac', es: '2. Vaciar sus SPN', en: '2. Clear its SPNs' },
  { si: /sAMAccountName -v 'DC01'/, t: 'nopac', es: '3. Ponerle el nombre del DC, sin el $', en: '3. Rename it after the DC, without the $' },
  { si: /^impacket-getTGT .*DC01:/, t: 'nopac', es: '4. Pedir un TGT con ese nombre', en: '4. Request a TGT under that name' },
  { si: /sAMAccountName -v 'ATTACK01\$'/, t: 'nopac', es: '5. Devolverle su nombre original', en: '5. Give it back its original name' },
  { si: /impacket-getST -self/, t: 'nopac', es: '6. Ticket de servicio como Administrator (S4U2self)', en: '6. Service ticket as Administrator (S4U2self)' },
  { si: /^python3 noPac\.py/, t: 'nopac', es: 'Todo el proceso de una vez', en: 'The whole process in one go' },
  { si: /^impacket-addcomputer .*-delete/, t: 'nopac', es: 'Limpieza: borrar la cuenta de equipo', en: 'Cleanup: delete the machine account' },

  { si: /msExchExchangeServer/, t: 'enumeracion-ad', es: 'Localizar los servidores Exchange', en: 'Locate the Exchange servers' },
  { si: /^nxc ldap .*--groups/, t: 'enumeracion-ad', es: 'Grupos de Exchange y sus miembros', en: 'Exchange groups and their members' },
  { si: /^Get-ADGroupMember/, t: 'enumeracion-ad', es: 'Miembros de un grupo, también los anidados (módulo de AD)', en: 'Members of a group, nested ones included (AD module)' },
  { si: /^Get-DomainGroupMember/, t: 'enumeracion-ad', es: 'Miembros de un grupo, también los anidados (PowerView)', en: 'Members of a group, nested ones included (PowerView)' },
  { si: /^impacket-dacledit -action read .*AdminSDHolder/, t: 'enumeracion-ad', es: 'Qué permisos tiene un grupo sobre AdminSDHolder', en: 'Rights a group has over AdminSDHolder' },
  { si: /^impacket-dacledit -action read .*-target-dn/, t: 'enumeracion-ad', es: 'Qué permisos tiene un grupo sobre el dominio', en: 'Rights a group has over the domain' },
  { si: /^impacket-dacledit -action read/, t: 'enumeracion-ad', es: 'Qué permisos tiene un usuario sobre otro objeto (Linux)', en: 'Rights a user has over another object (Linux)' },
  { si: /Get-DomainObjectAcl/, t: 'enumeracion-ad', es: 'Qué permisos tiene un usuario sobre otro objeto (PowerView)', en: 'Rights a user has over another object (PowerView)' },
  { si: /^\$ewp = /, t: 'enumeracion-ad', es: '¿Conserva Exchange Windows Permissions WriteDacl sobre el dominio?', en: 'Does Exchange Windows Permissions still have WriteDacl over the domain?' },
  { si: /Organization Management' \} \|/, t: 'enumeracion-ad', es: '¿Controla Organization Management la OU de los grupos de Exchange?', en: 'Does Organization Management control the OU of the Exchange groups?' },
  { si: /^MATCH .*\(d:Domain\)/, t: 'enumeracion-ad', es: 'BloodHound: qué puede hacer un grupo sobre el dominio', en: 'BloodHound: what a group can do to the domain' },
  { si: /^MATCH .*AddMember/, t: 'enumeracion-ad', es: 'BloodHound: quién controla un grupo', en: 'BloodHound: who controls a group' },
  { si: /^MATCH .*shortestPath/, t: 'enumeracion-ad', es: 'BloodHound: camino desde lo que ya controlas hasta los grupos de Exchange', en: 'BloodHound: path from what you own to the Exchange groups' },

  { si: /^impacket-getTGT .*-hashes/, t: 'kerberos', es: 'Pedir un TGT con el hash NT (Overpass-the-Hash)', en: 'Request a TGT with the NT hash (Overpass-the-Hash)', una: true },
  { si: /^impacket-getTGT /, t: 'kerberos', es: 'Pedir un TGT con la contraseña y cargarlo', en: 'Request a TGT with the password and load it', una: true },
  { si: /^klist$/, t: 'kerberos', es: 'Ver los tickets cargados', en: 'List the loaded tickets' },
  { si: /^nxc smb .*--use-kcache$/, t: 'kerberos', es: 'Autenticarse en SMB con el ticket', en: 'Authenticate to SMB with the ticket' },

  { si: /^GetNPUsers/, t: 'as-rep-roasting', es: 'Sacar el hash de las cuentas sin preautenticación de Kerberos', en: 'Get the hash of accounts without Kerberos pre-authentication' },

  { si: /^python3 targetedKerberoast\.py .*-k /, t: 'kerberoasting', es: 'Kerberoasting dirigido con ticket, sin NTLM', en: 'Targeted Kerberoasting with a ticket, no NTLM', una: true },
  { si: /^python3 targetedKerberoast\.py/, t: 'kerberoasting', es: 'Kerberoasting dirigido: pone el SPN, saca el hash y lo borra', en: 'Targeted Kerberoasting: sets the SPN, gets the hash and removes it' },
  { si: /^Set-DomainObject .*-Set @\{serviceprincipalname/, t: 'kerberoasting', es: 'Poner un SPN falso (PowerView)', en: 'Set a fake SPN (PowerView)' },
  { si: /^\.\\Rubeus\.exe kerberoast/, t: 'kerberoasting', es: 'Sacar el TGS con Rubeus', en: 'Get the TGS with Rubeus' },
  { si: /Get-DomainSPNTicket/, t: 'kerberoasting', es: 'Sacar el TGS con PowerView', en: 'Get the TGS with PowerView' },
  { si: /^Set-DomainObject .*-Clear serviceprincipalname/, t: 'kerberoasting', es: 'Limpieza: borrar el SPN (PowerView)', en: 'Cleanup: remove the SPN (PowerView)' },
  { si: /servicePrincipalName -v/, t: 'kerberoasting', es: 'Poner un SPN falso (bloodyAD)', en: 'Set a fake SPN (bloodyAD)' },
  { si: /^impacket-GetUserSPNs/, t: 'kerberoasting', es: 'Pedir el TGS de una cuenta con SPN', en: 'Request the TGS of an account with an SPN' },
  { si: /AdminObjetivo.* servicePrincipalName|TargetAdmin.* servicePrincipalName/, t: 'kerberoasting', es: 'Limpieza: borrar el SPN (bloodyAD)', en: 'Cleanup: remove the SPN (bloodyAD)' },

  { si: /"DnsAdmins"/, t: 'dnsadmins', es: '1. Añadirse al grupo', en: '1. Add yourself to the group' },
  { si: /^msfvenom .*dll/, t: 'dnsadmins', es: '2. Generar la DLL', en: '2. Generate the DLL' },
  { si: /serverlevelplugindll \\/, t: 'dnsadmins', es: '3. Registrarla como plugin del DNS', en: '3. Register it as a DNS plugin' },
  { si: /^sc\.exe .*dns\n/, t: 'dnsadmins', es: '4. Reiniciar el DNS para que la cargue', en: '4. Restart DNS so it loads it' },
  { si: /serverlevelplugindll ""/, t: 'dnsadmins', es: 'Limpieza: quitar el plugin', en: 'Cleanup: remove the plugin' },
  { si: /^sc\.exe .*dns ; /, t: 'dnsadmins', es: 'Limpieza: volver a reiniciar el DNS', en: 'Cleanup: restart DNS again' },
  { si: /^Remove-ADGroupMember -Identity DnsAdmins/, t: 'dnsadmins', es: 'Limpieza: salir del grupo', en: 'Cleanup: leave the group' },

  { si: /^net rpc password/, t: 'acl', es: 'Cambiar la contraseña de otra cuenta (Linux)', en: "Change another account's password (Linux)", una: true },
  { si: /^Set-DomainUserPassword/, t: 'acl', es: 'Cambiar la contraseña de otra cuenta (PowerView)', en: "Change another account's password (PowerView)" },
  { si: /^net rpc group addmem/, t: 'acl', es: 'Meterse en un grupo (Linux); con Self-Membership solo vale bloodyAD', en: 'Join a group (Linux); with Self-Membership only bloodyAD works' },
  { si: /^Add-DomainGroupMember/, t: 'acl', es: 'Meterse en un grupo (PowerView)', en: 'Join a group (PowerView)' },
  { si: /^impacket-owneredit/, t: 'acl', es: 'Hacerse dueño de un objeto (Linux)', en: 'Take ownership of an object (Linux)' },
  { si: /^Set-DomainObjectOwner/, t: 'acl', es: 'Hacerse dueño de un objeto (PowerView)', en: 'Take ownership of an object (PowerView)' },
  { si: /^impacket-dacledit -action write/, t: 'acl', es: 'Darse DCSync con WriteDacl sobre el dominio (Linux)', en: 'Grant yourself DCSync with WriteDacl over the domain (Linux)', una: true },
  { si: /^Add-DomainObjectAcl/, t: 'acl', es: 'Darse DCSync con WriteDacl sobre el dominio (PowerView)', en: 'Grant yourself DCSync with WriteDacl over the domain (PowerView)' },
  { si: /^impacket-dacledit -action remove/, t: 'acl', es: 'Limpieza: quitarse DCSync', en: 'Cleanup: remove your DCSync rights' },

  { si: /get object 'Exchange Windows Permissions'/, t: 'exchange', es: 'DN del grupo Exchange Windows Permissions', en: 'DN of the Exchange Windows Permissions group' },
  { si: /add groupMember 'CN=Exchange Windows/, t: 'exchange', es: 'Meterse en Exchange Windows Permissions', en: 'Join Exchange Windows Permissions' },
  { si: /add groupMember 'CN=Organization/, t: 'exchange', es: 'Meterse en Organization Management', en: 'Join Organization Management' },
  { si: /remove groupMember 'Exchange/, t: 'exchange', es: 'Limpieza: salir de Exchange Windows Permissions', en: 'Cleanup: leave Exchange Windows Permissions' },
  { si: /^impacket-ntlmrelayx/, t: 'exchange', es: 'PrivExchange: retransmitir la autenticación de Exchange al DC', en: 'PrivExchange: relay the Exchange authentication to the DC' },
  { si: /privexchange\.py/, t: 'exchange', es: 'PrivExchange: forzar a Exchange a autenticarse contra ti', en: 'PrivExchange: force Exchange to authenticate to you' },
  { si: /^Add-MailboxPermission/, t: 'exchange', es: 'Darse acceso a un buzón', en: 'Grant yourself access to a mailbox' },
  { si: /^Remove-MailboxPermission/, t: 'exchange', es: 'Limpieza: quitarse el acceso al buzón', en: 'Cleanup: remove your mailbox access' },

  { si: /^certipy find/, t: 'certificados', es: 'Revisar la CA y sus plantillas', en: 'Review the CA and its templates' },
  { si: /^ldapsearch .*altSecurityIdentities/, t: 'certificados', es: 'Mapeos de certificado de una cuenta (Linux)', en: 'Certificate mappings of an account (Linux)' },
  { si: /^Get-ADUser .*altSecurityIdentities/, t: 'certificados', es: 'Mapeos de certificado de una cuenta (Windows)', en: 'Certificate mappings of an account (Windows)' },
  { si: /altSecurityIdentities -v/, t: 'certificados', es: 'Asociar tu certificado a otra cuenta, por emisor y número de serie', en: 'Map your certificate to another account, by issuer and serial number' },
  { si: /^certipy auth/, t: 'certificados', es: 'Entrar como esa cuenta con el certificado y sacar su hash', en: 'Log in as that account with the certificate and get its hash' },
  { si: /altSecurityIdentities$/, t: 'certificados', es: 'Limpieza: borrar el mapeo', en: 'Cleanup: remove the mapping' },

  { si: /^dsacls "CN=Deleted Objects/, t: 'objetos-borrados', es: 'Quién puede restaurar', en: 'Who can restore' },
  { si: /isDeleted -eq \$true/, t: 'objetos-borrados', es: 'Qué usuarios hay borrados', en: 'Which users have been deleted' },
  { si: /^Restore-ADObject/, t: 'objetos-borrados', es: 'Restaurar un objeto por su GUID', en: 'Restore an object by its GUID' },
  { si: /^Get-ADUser .*Enabled,memberOf/, t: 'objetos-borrados', es: 'Comprobar la cuenta restaurada y sus grupos', en: 'Check the restored account and its groups' },
  { si: /^Enable-ADAccount/, t: 'objetos-borrados', es: 'Habilitarla si ha vuelto deshabilitada', en: 'Enable it if it came back disabled' },

  { si: /secretsdump.* LOCAL$/, t: 'dcsync', es: 'Volcar un NTDS.dit sin conexión', en: 'Dump an NTDS.dit offline' },
  { si: /secretsdump -k/, t: 'dcsync', es: 'DCSync de una cuenta con un ticket', en: 'DCSync a single account with a ticket' },
  { si: /secretsdump.*EXCH01/, t: 'dcsync', es: 'DCSync con el hash de la cuenta de equipo de Exchange', en: "DCSync with the Exchange machine account's hash" },
  { si: /secretsdump.*-just-dc-user/, t: 'dcsync', es: 'DCSync de una sola cuenta', en: 'DCSync a single account', una: true },
  { si: /secretsdump/, t: 'dcsync', es: 'Volcar todos los hashes con usuario y contraseña', en: 'Dump every hash with a username and password', una: true },

  { si: /^impacket-dpapi masterkey .*-sid/, t: 'dpapi', es: 'Descifrar la masterkey con la contraseña y el SID', en: 'Decrypt the masterkey with the password and the SID' },
  { si: /^impacket-dpapi credential/, t: 'dpapi', es: 'Abrir una credencial con la masterkey', en: 'Open a credential with the masterkey' },
  { si: /^impacket-dpapi vpol/, t: 'dpapi', es: 'Abrir un Vault: primero la política y luego las credenciales', en: 'Open a Vault: the policy first, then the credentials' },
  { si: /^impacket-dpapi backupkeys/, t: 'dpapi', es: 'Exportar la clave de respaldo del dominio, siendo Domain Admin', en: 'Export the domain backup key, as Domain Admin' },
  { si: /^impacket-dpapi masterkey .*-pvk/, t: 'dpapi', es: 'Descifrar la masterkey con la clave de respaldo', en: 'Decrypt the masterkey with the backup key' },

  { si: /^(?:mimikatz\.exe|privilege::debug)/, t: 'lsass', es: 'Mimikatz en el equipo', en: 'Mimikatz on the host', una: true },
  { si: /^pypykatz/, t: 'lsass', es: 'Leer un volcado de LSASS sin conexión', en: 'Read an LSASS dump offline' },

  { si: /^hashcat -m 13100/, t: 'crackeo', es: 'TGS de Kerberoasting (RC4)', en: 'Kerberoasting TGS (RC4)', una: true },
  { si: /^pwsafe2john/, t: 'crackeo', es: 'Sacar el hash de un Password Safe', en: 'Get the hash of a Password Safe' },
  { si: /^john --wordlist/, t: 'crackeo', es: 'Crackear un hash con diccionario', en: 'Crack a hash with a wordlist', una: true },

  { si: /^evil-winrm/, t: 'movimiento-lateral', es: 'WinRM con ticket de Kerberos', en: 'WinRM with a Kerberos ticket' },
  { si: /^impacket-wmiexec -k/, t: 'movimiento-lateral', es: 'WMI con ticket de Kerberos', en: 'WMI with a Kerberos ticket' },
  { si: /^pth-winexe/, t: 'movimiento-lateral', es: 'Ejecutar comandos con el hash (Pass-the-Hash)', en: 'Run commands with the hash (Pass-the-Hash)' },
  { si: /^wmic \/node/, t: 'movimiento-lateral', es: 'WMI desde Windows', en: 'WMI from Windows' },
  { si: /^ssh -i/, t: 'movimiento-lateral', es: 'SSH con clave privada', en: 'SSH with a private key' },

  { si: /^net user .*\/add/, t: 'persistencia', es: 'Crear un usuario y hacerlo administrador local', en: 'Create a user and make it a local administrator' },

  { si: /^nxc smb .*--use-kcache --shares/, t: 'smb', es: 'Recursos compartidos, con ticket de Kerberos', en: 'Shares, with a Kerberos ticket' },
  { si: /^nxc smb .*--shares/, t: 'smb', es: 'Recursos compartidos y permisos', en: 'Shares and permissions' },
  { si: /^nxc smb .* -p '[^']*'$/, t: 'smb', es: 'Comprobar unas credenciales', en: 'Check a set of credentials' },
  { si: /^impacket-smbclient -k/, t: 'smb', es: 'Entrar a los recursos con ticket de Kerberos', en: 'Browse the shares with a Kerberos ticket' },
  { si: /^ftp ftp:\/\//, t: 'ftp', es: 'Entrar con usuario y contraseña', en: 'Log in with a username and password' },
  { si: /--script ftp-features/, t: 'ftp', es: 'Características que soporta el servidor', en: 'Features the server supports' },
  { si: /^gobuster dir -u ftp/, t: 'ftp', es: 'Buscar directorios ocultos', en: 'Look for hidden directories' },
  { si: /^nmap -b/, t: 'ftp', es: 'FTP Bounce: escanear otra red a través del servidor', en: 'FTP bounce: scan another network through the server' },
  { si: /^wget -m ftp/, t: 'ftp', es: 'Descargarlo todo', en: 'Download everything' },
  { si: /ms17_010_eternalblue/, t: 'smb', es: 'EternalBlue (MS17-010) con Metasploit', en: 'EternalBlue (MS17-010) with Metasploit' },
  { si: /^' OR 1=1/, t: 'sqli', es: 'Hacer que la condición se cumpla siempre', en: 'Make the condition always true' },
  { si: /^' ORDER BY/, t: 'sqli', es: 'Contar las columnas: sube el número hasta que falle', en: 'Count the columns: raise the number until it fails' },
  { si: /^' UNION SELECT 'a', NULL FROM DUAL/, t: 'sqli', es: 'Qué columna muestra texto (Oracle)', en: 'Which column shows text (Oracle)' },
  { si: /^' UNION SELECT 'a', NULL/, t: 'sqli', es: 'Qué columna muestra texto', en: 'Which column shows text' },
  { si: /^' UNION SELECT banner, NULL FROM v\$version-- -$/, t: 'sqli', es: 'Versión de Oracle', en: 'Oracle version' },
  { si: /^' UNION/, t: 'sqli' },
  { si: /^FTP\b/, enTitulos: true, t: 'ftp' },
  { si: /^SMB\b/, enTitulos: true, t: 'smb' },
];

// Los datos de cada laboratorio se cambian por su hueco: así el comando sirve en cualquier sitio y, si dos entradas usan
// el mismo, sale una vez. Se aplican en este orden, y {…} es un hueco de los de abajo
export const huecos: Record<string, Texto> = {
  ip: { es: '<IP>', en: '<IP>' },
  mi_ip: { es: '<tu-IP>', en: '<your-IP>' },
  dominio: { es: '<dominio>', en: '<domain>' },
  DOMINIO: { es: '<DOMINIO>', en: '<DOMAIN>' },
  dn: { es: '<DN-dominio>', en: '<domain-DN>' },
  dc: { es: '<DC>', en: '<DC>' },
  usuario: { es: '<usuario>', en: '<user>' },
  objetivo: { es: '<objetivo>', en: '<target>' },
  dn_objetivo: { es: '<DN-objetivo>', en: '<target-DN>' },
  clave: { es: '<contraseña>', en: '<password>' },
  nueva: { es: '<nueva>', en: '<new>' },
  exchange: { es: '<exchange>', en: '<exchange>' },
  puertos: { es: '<puertos>', en: '<ports>' },
  blob: { es: '<blob-credential>', en: '<credential-blob>' },
  otro: { es: '<otro-equipo>', en: '<other-host>' },
};

export const cambios: [RegExp, string][] = [
  // Quién es el objetivo y cuál es la contraseña nueva depende de dónde están
  [/(net rpc password) (?!<)\S+ '[^']+'/g, "$1 {objetivo} '{nueva}'"],
  [/(--request-user) (?!<)[\w.]+ -o [\w.]+/g, '$1 {objetivo} -o hash.txt'],
  [/-p\d+(,\d+){5,}/g, '-p{puertos}'],
  [/CN=(?:AdminObjetivo|TargetAdmin),\.\.\./g, '{dn_objetivo}'],
  [/AdminObjetivo|TargetAdmin|\bda-admin\b/g, '{objetivo}'],
  // Direcciones y equipos
  [/\$ATTACKER_IP|\battacker-ip\b/g, '{mi_ip}'],
  [/\banother-host\.com\b/g, '{otro}'],
  [/\b\d{1,3}(?:\.\d{1,3}){3}\b|\$DC_IP|<target-ip>|<(?:IP-DC|DC-IP)>|\btarget\.com\b/g, '{ip}'],
  [/\bdc(?=\.[\w-]+\.htb\b)/g, '{dc}'],
  [/ACADEMY-EA-DC01|\$DC_HOST|(?<![A-Za-z0-9])DC01\b/g, '{dc}'],
  [/\$EXCH\b|\bEXCH01\b/g, '{exchange}'],
  // Dominios
  [/\$DOMAIN\b/g, '{dominio}'],
  [/\$DOMAIN_DN|DC=INLANEFREIGHT,DC=LOCAL|DC=(?:dominio|domain),DC=local/g, '{dn}'],
  [/\b(?:DOMINIO|DOMAIN)\.LOCAL\b/g, '{DOMINIO}'],
  [/\b(?:INLANEFREIGHT|DOMINIO|DOMAIN)(?=\/)/g, '{DOMINIO}'],
  [/\b[\w-]+\.htb\b|\bhtb\.local\b|\binlanefreight\.(?:local|com)\b|\b(?:dominio|domain)\.(?:local|com)\b/g, '{dominio}'],
  [/\bdomain\/user(?:name)?(?=[:%])/g, '{dominio}/{usuario}'],
  // Usuarios y contraseñas
  [/'\$USR'/g, '{usuario}'],
  [/\$USR\b|Pepe Botella|\b(?:olivia|michael|benjamin|ethan|emily|ryan\.naylor|todd\.wolfe|jdoe|svc_\w+|svc-alfresco)\b/g, '{usuario}'],
  [/(-u |\/user:|-U |\/)(?:usuario|username|user)\b(?!:<)/g, '$1{usuario}'],
  [/(-[wp]) \$PASS\b/g, "$1 '{clave}'"],
  [/\$PASS\b|password1234!|newpassword1234!/g, '{clave}'],
  [/(-p '|:|-p )(?:contraseña|password)(?=['@ ]|$)/g, '$1{clave}'],
  [/%hash\b/g, '%<hash>'],
  // Identificadores de un equipo concreto
  [/(Restore-ADObject -Identity ')[\da-f-]{36}/g, '$1<ObjectGUID>'],
  [/(-file )[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}/g, '$1<GUID-masterkey>'],
  [/(-file )[\dA-F]{32}\b/g, '$1{blob}'],
  [/S-1-5-21(?:-\d+){4}/g, '<SID>'],
];
