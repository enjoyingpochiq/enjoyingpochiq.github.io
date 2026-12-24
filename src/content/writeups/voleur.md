---
maquina: Voleur
plataforma: HackTheBox
so: Windows
dificultad: Media
area: Active Directory
fecha: 2026-12-22
tags: [Active Directory, Kerberoasting, DPAPI, NTDS.dit, Kerberos, Password Cracking]
cadena: [Autenticación Kerberos, Crackeo de Excel (office2john), Kerberoasting dirigido (WriteSPN), WinRM, Restauración de usuario borrado, DPAPI, Clave SSH, NTDS.dit offline, Overpass-the-Hash]
resumen: "Writeup de Voleur (HackTheBox): Active Directory en Windows sin NTLM. Kerberoasting dirigido por WriteSPN, restauración de un usuario borrado, secretos DPAPI y volcado offline de NTDS.dit hasta Domain Admin."
---


Voleur es una máquina Windows de dificultad media diseñada alrededor de un escenario de brecha asumida, donde el atacante obtiene credenciales de un usuario con bajos privilegios. La máquina consiste en un entorno de Active Directory, y la autenticación NTLM está desactivada. Después de configurar Kerberos y realizar enumeración de la red, se encuentra expuesto en un share SMB un archivo Excel protegido con una contraseña. Se extrae el hash de la contraseña para crackearlo offline y, una vez recuperada, se accede a dicho Excel.

Con la información obtenida del Excel junto a la enumeración del sistema, se encuentra una cuenta de servicio con derechos **WriteSPN**, lo que permite realizar un ataque de Kerberoasting dirigido y obtener las credenciales de dicha cuenta de servicio. Además, esta cuenta de servicio permite acceso remoto al host, lo que permite un *Foothold* inicial en el host.

Tras seguir con la enumeración del sistema, se encuentra un usuario del dominio eliminado, que es restaurado gracias a los privilegios del grupo, dicho usuario presenta credenciales protegidas por DPAPI que son desencriptadas y revelan una cuenta con mayores privilegios. Estas credenciales llevan al descubrimiento de una clave privada SSH de una cuenta de servicio de backup, que nos permite el acceso a un subsistema Linux. Desde aquí, los archivos backup NTDS.dit, SYSTEM, y SECURITY se pueden extraer para recuperar el NT hash del Administrador, comprometiendo el dominio exitosamente.

--- 

## 1. Reconocimiento y enumeración inicial

En **Voleur** se parte desde un escenario de brecha asumida con las credenciales para el usuario **ryan.naylor**. Por lo tanto, lo primero que se realiza es un escaneo de puertos sobre el host para ver la superficie de ataque existente.

```bash
nmap -Pn -n -p- --min-rate 5000 10.129.4.56
```

![Resultado de escaneo de puertos con nmap](./images/voleur1.png)

Los puertos abiertos son el 53, 88, 135, 139, 389, 445, 464, 593, 636, 2222, 3268, 3269, 5985 y 9389. Una vez obtenidos los puertos abiertos, se procede a realizar un escaneo detallado de cada uno de los puertos abiertos descubiertos, con el objetivo de obtener más información y ampliar la información acerca del objetivo.

```bash
nmap -Pn -n -p53,88,135,139,389,445,464,593,636,2222,3268,3269,5985,9389 --min-rate 5000 -sSCV 10.129.4.56
```

![Resultado de escaneo detallado de servicios con nmap](./images/voleur2.png)

De los resultados obtenidos se pueden obtener las siguientes conclusiones:

- El objetivo es un DC perteneciente al dominio *voleur.htb*. Se puede inferir a partir de los puertos abiertos, en este caso 88 perteneciente a Kerberos, el 53 perteneciente a DNS y también común en DCs. El puerto 389/636 pertenecientes a LDAP, y 445 para SMB. Todos estos puertos son comunes en DC.

Se confirman las credenciales otorgadas utilizando el comando:

```bash
nxc smb 10.129.4.56 -u ryan.naylor -p '<contraseña>'
```
![Ejecución del comando nxc](./images/voleur3.png)

Se confirma que el host es un DC perteneciente al dominio *voleur.htb*, sin embargo, las credenciales no funcionan debido a que la autenticación NTLM está desactivada. Esto quiere decir que la autenticación se debe realizar a través de Kerberos.

Por lo tanto, se pide un ticket TGT a Kerberos con el siguiente comando:

```bash
impacket-getTGT voleur.htb/ryan.naylor:'<contraseña>' -dc-ip 10.129.4.56
```

![Obtención de ticket TGT al KDC de forma exitosa](./images/voleur4.png)

Se exporta el ticket a la variable de entorno **KRB5CCNAME**

![Exportación del .ccache a la variable de entorno KRB5CCNAME](./images/voleur5.png)

Se confirma la validez del ticket:

```bash
klist
```

![Confirmación del ticket](./images/voleur6.png)

Se realiza ahora la autenticación por Kerberos con el ticket TGT

```bash
nxc smb 10.129.4.56 -k --use-kcache
```

![Validación del ticket](./images/voleur7.png)

Se ha confirmado el ticket TGT, y ahora se va a obtener el BloodHound del dominio para ir enumerando exhaustivamente el dominio e ir buscando permisos débiles.

Mientras que se ingesta el BloodHound se van a ir listando las shares compartidas por SMB.

```bash
nxc smb 10.129.4.56 -k --use-kcache --shares
```

![Lista de shares compartidas por SMB](./images/voleur8.png)

Existe permiso de lectura sobre la share **IT**, por lo tanto se procede a enumerar su contenido con el comando:

```bash
impacket-smbclient -k -no-pass voleur.htb/ryan.naylor@dc.voleur.htb
```

![Enumeración de la share IT](./images/voleur9.png)

Se encuentra un Excel llamado **Access_Review.xlsx**. Se abre con LibreOffice.

```bash
libreoffice Access_Review.xlsx
```

![Excel protegido por contraseña](./images/voleur10.png)

El Excel está protegido por una contraseña. Por lo tanto, se va a obtener el hash haciendo uso de la herramienta office2john.

![Obtención del hash utilizando la herramienta office2john](./images/voleur11.png)

Se crackea el hash con JohnTheRipper y se obtiene la contraseña del Excel.

![Obtención de la contraseña en claro tras crackeo con JohnTheRipper](./images/voleur12.png)

Se accede al Excel con la contraseña obtenida y se obtiene la siguiente información.

![Información obtenida del Excel](./images/voleur13.png)

El Excel contiene una revisión de accesos con las credenciales de varias cuentas de servicio del dominio, entre ellas `svc_ldap` y `svc_iis`. Con esta información se preparan sendas listas de usuarios y contraseñas para la siguiente fase.

Se comprueba que las credenciales de ambas cuentas son válidas. Para ello se emiten sus respectivos tickets TGT y se autentica por Kerberos.

![Confirmación de credenciales para svc_ldap y obtención de su ticket TGT](./images/voleur14.png)
![Confirmación de credenciales para svc_iis y obtención de su ticket TGT](./images/voleur15.png)

---

## 2. Intrusión inicial (Kerberoasting dirigido)

Una vez obtenidas varias cuentas, se procede a enumerar sus permisos con BloodHound.

Primero se va a enumerar la cuenta otorgada por brecha asumida, si bien es cierto que seguramente no tendrá ningún permiso especial, se debe probar.

Se observa que **ryan.naylor** pertenece al grupo **FIRST-LINE TECHNICIANS**, gracias al cual se ha obtenido acceso al Excel.

![Enumeración del usuario ryan.naylor con BloodHound](./images/voleur16.png)

Sin embargo, no presenta ningún permiso interesante.

Se procede ahora con la cuenta de servicio **svc_iis**.

![Enumeración del usuario svc_iis con BloodHound](./images/voleur17.png)

Se observa que la cuenta de servicio **svc_iis** no presenta ningún riesgo aparente y por lo tanto no es un objetivo interesante.

Finalmente, se procede con la enumeración de la cuenta de servicio **svc_ldap**.

![Enumeración del usuario svc_ldap con BloodHound](./images/voleur18.png)

Aquí se pueden obtener dos hipótesis claras que abren nuestra superficie de ataque:

- El usuario **svc_ldap** tiene **WriteSPN** sobre **svc_winrm**, lo que permite un Kerberoasting dirigido: se obtiene el TGS cifrado con el hash NT de **svc_winrm** y se crackea offline. Además, **svc_winrm** da acceso remoto al host, así que proporciona el *foothold* inicial.

- El usuario **svc_ldap** es miembro del grupo **Restore_Users**, que tiene **GenericWrite** sobre varias cuentas —entre ellas **todd.wolfe** y **lacey.miller**— y sobre la OU *Second-Line Support Technicians*, y cuyos privilegios además permiten **restaurar objetos borrados** del dominio. Esto es relevante porque **todd.wolfe** —una cuenta borrada cuya contraseña tenemos gracias al Excel— podría recuperarse.

Con estas hipótesis abiertas, se procede a la validación de ambas para obtener las conclusiones pertinentes.


### 2.1 Kerberoasting dirigido sobre svc_winrm

La primera hipótesis otorga al usuario **svc_ldap** la capacidad de modificar el atributo *servicePrincipalName* (SPN) del usuario **svc_winrm**. De esta forma se convierte al usuario en una cuenta "kerberoasteable", permitiendo solicitar un ticket TGS al DC y crackear su contraseña offline. Para ello se utiliza el script **targetedKerberoast.py**.

```bash
python3 targetedKerberoast.py --request-user svc_winrm -o svc_winrm.hash --dc-host dc.voleur.htb -k --no-pass -d voleur.htb -u svc_ldap
```
![Script automatizado que realiza Kerberoasting dirigido](./images/voleur19.png)

Se obtiene el hash.

![Obtención del hash](./images/voleur20.png)

Se crackea el hash con JohnTheRipper.

![Contraseña crackeada con éxito](./images/voleur21.png)

Se obtiene su ticket TGT y se exporta a la variable de entorno KRB5CCNAME.

![Obtención exitosa del ticket TGT para svc_winrm](./images/voleur23.png)

Se prueba a acceder mediante el protocolo WinRM (evil-winrm).

```bash
evil-winrm -i dc.voleur.htb -r voleur.htb
```
![Acceso al host mediante evil-winrm](./images/voleur22.png)

Se ha logrado un punto de acceso inicial que servirá para pivotar a otras cuentas.

Se logra también la flag de *user.txt*.

![Obtención de la flag de user.txt](./images/voleur24.png)

## 3. Escalada de privilegios

### 3.1 Restaurar el usuario del dominio eliminado

La segunda hipótesis parte de la pertenencia del usuario **svc_ldap** al grupo **Restore_Users**. Esto se puede observar de dos formas principalmente.

- En BloodHound:

![Pertenencia al grupo Restore_Users](./images/voleur25.png)

Además, se puede observar como también se tiene **GenericWrite** sobre la cuenta **lacey.miller** y sobre la OU **Second-Line Support Technicians**.

- Accediendo mediante una reverse shell obtenida con la herramienta RunasCs.exe, para correr un proceso con el usuario **svc_ldap** y enumerando sus grupos.

![Movimiento lateral a una reverse shell mediante RunasCs.exe con el usuario svc_ldap](./images/voleur26.png)

Y se enumeran los grupos y privilegios del usuario **svc_ldap**.

![Enumeración de grupos y privilegios con el usuario svc_ldap](./images/voleur27.png)

El usuario que nos interesa es **todd.wolfe**, por la sencilla razón de que ya tenemos su supuesta contraseña, es un usuario borrado (se tiene que ver si se puede recuperar) y además pertenece al grupo **Second-Line Technicians**. Como ya conocemos su contraseña, no hace falta abusar del **GenericWrite** para resetearla: basta con **restaurar** la cuenta y autenticarnos con la clave obtenida del Excel.

![Pertenencia del usuario borrado Todd Wolfe al grupo Second-Line Technicians](./images/voleur28.png)

Dado que **svc_ldap** pertenece a **Restore_Users**, grupo con permiso para restaurar objetos borrados del dominio (inferido por el nombre), se intenta recuperar el usuario.

```powershell
Restore-ADObject -Identity '1c6b1deb-c372-4cbb-87b1-15031de169db'
```

Y se confirma su restauración.

```powershell
Get-ADUser todd.wolfe -Properties Enabled,memberOf | Format-List Name,Enabled,memberOf
``` 

![Restauración exitosa del usuario Todd Wolfe](./images/voleur29.png)

Se obtiene un ticket TGT y se listan de nuevo las shares compartidas por si se tiene acceso a algo nuevo.

![Obtención exitosa del ticket TGT para Todd Wolfe](./images/voleur30.png)

Se obtiene acceso a un nuevo recurso de la share compartida IT -> Second-Line Support.

![Acceso a la carpeta Second-Line Support gracias a la pertenencia al grupo](./images/voleur31.png)

Dentro de dicha carpeta, se puede inferir la existencia de las carpetas y archivos pertenecientes a **todd.wolfe** antes de su retirada del AD, por lo tanto al tratarse de un snapshot anterior puede haber ficheros o carpetas con información interesante.

### 3.2 Credenciales protegidas por DPAPI

Se comienza la búsqueda de credenciales y archivos interesantes sobre la carpeta compartida, de forma sistemática y empezando por **Credential Manager**. En este caso no se puede ejecutar una herramienta en una sesión viva, porque lo que tenemos es un *snapshot* del perfil de `todd.wolfe`; por eso se buscan directamente los ficheros y se descifran **offline**.

Un secreto guardado con **DPAPI** está cifrado por una *masterkey*, y esa *masterkey*, a su vez, con la contraseña del usuario (o con la *backup key* del dominio). Como ya tenemos la contraseña de `todd.wolfe`, podemos descifrar su *masterkey* y, con ella, el secreto. Hacen falta **dos piezas**: el **secreto cifrado** (Credential Manager / Vault) y la **masterkey** que lo abre.

Rutas de los vaults: 
- %UserProfile%\AppData\Local\Microsoft\{Vault,Credentials}

- %UserProfile%\AppData\Roaming\Microsoft\Vault\

- %ProgramData%\Microsoft\Vault\ 

- %SystemRoot%\System32\config\systemprofile\AppData\Roaming\Microsoft\Vault\

Esas rutas contienen los **blobs de secreto** (Credential Manager y Vault). La pieza que falta es la **masterkey** que los descifra, que vive en:

- `%UserProfile%\AppData\Roaming\Microsoft\Protect\<SID>\<GUID>`

(y, si el secreto no está en un Vault sino en Credential Manager, el blob está en `…\AppData\{Local,Roaming}\Microsoft\Credentials\`).

![Obtención de la masterkey](./images/voleur32.png)

![Obtención del primer blob](./images/voleur33.png)

![Obtención del segundo blob](./images/voleur34.png)

Se copian el blob y la masterkey de `todd.wolfe` a la máquina de ataque. Primero se descifra la **masterkey** con su contraseña y su SID:

```bash
impacket-dpapi masterkey -file 08949382-134f-4c63-b93c-ce52efc0aa88 -sid S-1-5-21-3927696377-1337352550-2781715495-1110 -password '<contraseña>'
```

![Obtención de la clave de desencriptación a partir de la master-key](./images/voleur35.png)

Con la masterkey ya descifrada se abre el **blob de credencial**:

```bash
impacket-dpapi credential -file 772275FAD58525253490A9B0039791D3 -key '0x<masterkey-descifrada>'
```

![Descifrado exitoso que otorga credenciales para un nuevo usuario](./images/voleur36.png)

El blob revela las credenciales de **jeremy.combs**, cuenta que permite pivotar lateralmente tal y como se verá a continuación mediante su enumeración en BloodHound.

El otro blob encontrado no revela nada interesante.

### 3.3 Clave SSH y subsistema Linux (2222)

En BloodHound se puede observar que el usuario **jeremy.combs** pertenece al grupo **Third-Line Technicians**, y vista la repetición de este concepto (First, Second) seguramente nos permita acceder a la subcarpeta **Third-Line Technicians** dentro de la share compartida **IT**.

![Pertenencia del usuario Jeremy.Combs al grupo Third-Line Technicians](./images/voleur37.png)

Por tanto, se solicita ticket TGT para **jeremy.combs** y se accede a la share compartida **IT** para ver si tenemos acceso a algún nuevo recurso.

![Obtención de ticket TGT exitoso para el usuario jeremy.combs](./images/voleur38.png)

Se confirma el acceso a un nuevo recurso, que además presenta una clave privada para acceder por SSH.

![Acceso a nuevo recurso con clave privada ssh](./images/voleur39.png)

Se revisa el fichero `Note.txt.txt`, que aporta el contexto que faltaba: la clave sirve para acceder por **SSH** a una máquina virtual Linux, expuesta en el **puerto 2222** que vimos en el escaneo de nmap. El usuario es, con toda probabilidad, **svc_backup**: es un servidor de *backups* y el propio Excel indicaba que, para esa cuenta, había que hablar con Jeremy — precisamente el usuario con el que hemos obtenido la clave.

![Observación del archivo Note.txt.txt](./images/voleur40.png)

Se accede por SSH con el usuario **svc_backup** y la clave privada `id_rsa` sobre el puerto 2222:

```bash
ssh -i id_rsa svc_backup@10.129.4.56 -p 2222
```

Ya dentro como **svc_backup**, se ve que el disco **C:** está montado en `/mnt/c`, y la cuenta tiene permisos de lectura sobre las copias de seguridad que cuelgan de él, así que se accede a ellas directamente. (De paso, `sudo -l` revela que svc_backup puede ejecutar comandos como **root** sin contraseña —NOPASSWD—, pero no es necesario para lo que viene.)

![Acceso y escalada SSH exitoso](./images/voleur41.png)

En `/mnt/c/IT/.../Third-Line Support/Backups/` hay dos carpetas: **Active Directory** y **registry**. La primera contiene **`ntds.dit`**; la segunda, las *hives* **`SYSTEM`** y **`SECURITY`**. Con `ntds.dit` y `SYSTEM` basta para descifrar la base de datos del dominio offline (la hive `SECURITY` se lleva por si acaso, pero no hace falta para esto).

![Descubrimiento de ntds.dit y SECURITY y SYSTEM](./images/voleur42.png)

Se exportan los tres ficheros a la Kali.



### 3.4 Volcado offline de NTDS.dit → NT hash de Administrator

Se realiza el volcado en offline de NTDS.dit

```bash
impacket-secretsdump -ntds ntds.dit -system SYSTEM LOCAL
```

![Volcado exitoso](./images/voleur43.png)

### 3.5 Overpass-the-Hash como Administrator

Se obtiene un ticket TGT para **Administrator** con su hash.

```bash
impacket-getTGT voleur.htb/Administrator -dc-ip 10.129.4.56 -hashes aad3b435b51404eeaad3b435b51404ee:<hash>
```

![Obtención del TGT de Administrator a partir de su hash (Overpass-the-Hash)](./images/voleur46.png)

```bash
impacket-wmiexec -k -no-pass voleur.htb/Administrator@dc.voleur.htb
```

![Ejecución de comandos como Administrator en el DC con wmiexec](./images/voleur45.png)

## Lo que aprendí

Voleur es un buen recordatorio de que **un dominio sin NTLM no es un dominio seguro, solo uno más incómodo**: todo el ataque se sostiene sobre Kerberos. Lo que me llevo:

- **NTLM deshabilitado ≠ bloqueo**: se trabaja con tickets. `impacket-getTGT` + `KRB5CCNAME` + `-k`/`--use-kcache` en cada herramienta, y el reloj sincronizado con el DC (`ntpdate`) para no chocar con `KRB_AP_ERR_SKEW`.
- **El loot no siempre es un hash**: un Excel protegido se abre con `office2john` + John, y de ahí salen las primeras cuentas de servicio.
- **WriteSPN = Kerberoasting dirigido**: con permiso de escritura sobre el SPN de otra cuenta la vuelves *kerberoasteable* sin tocar su contraseña (`targetedKerberoast.py`) y crackeas su TGS offline. ↳ a fondo en [Targeted Kerberoasting (WriteSPN)](/blog/targeted-kerberoasting-writespn/).
- **Restaurar objetos borrados es un vector**: pertenecer a un grupo con ese derecho (`Restore_Users` → `Restore-ADObject`) permite revivir un usuario eliminado; si además tienes su contraseña de antes, entras sin resetear nada. ↳ a fondo en [Restaurar objetos borrados de AD](/blog/restaurar-objetos-borrados-ad/).
- **DPAPI offline**: con la contraseña de un usuario descifras su *masterkey* (`impacket-dpapi masterkey`) y, con ella, los blobs de Credential Manager (`credential`) — así apareció `jeremy.combs`. ↳ a fondo en [DPAPI offline: descifrar credenciales de Windows](/blog/dpapi-offline/).
- **Encadenar pertenencias de grupo** (First → Second → Third-Line) fue el hilo para ir ganando acceso a nuevas carpetas del *share*.
- **Las copias de seguridad son el DC en bandeja**: una VM Linux con el disco C: montado y una clave SSH expuesta llevó a `ntds.dit` + `SYSTEM`, y con `secretsdump … LOCAL` se descifra toda la base de datos **sin tocar el DC en caliente**.
- **Overpass-the-Hash, no Pass-the-Hash**: como NTLM está deshabilitado, el NT hash del Administrator no vale para un PtH clásico; se usa para pedir un TGT (`getTGT -hashes`) y autenticarse por Kerberos (`wmiexec -k`). El mismo gotcha del principio cierra la máquina.

Candidatas a ficha en Metodología: **DPAPI offline** y **restauración de objetos borrados de AD**, que aún no están en el mapa.