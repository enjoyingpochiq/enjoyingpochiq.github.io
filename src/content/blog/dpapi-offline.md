---
titulo: "DPAPI offline: descifrar credenciales de Windows con la contraseña del usuario"
tipo: técnica
certificacion: CPTS
area: Windows
fase: Credenciales
fecha: 2026-12-24
resumen: "DPAPI offline: cómo descifrar las credenciales que Windows guarda (Credential Manager y Vault) fuera del equipo, con la contraseña del usuario y su masterkey o con la backup key del dominio. Por qué funciona, paso a paso con impacket-dpapi y defensa."
tags: [DPAPI, Windows, Credenciales, Active Directory]
---


**DPAPI** (Data Protection API) es el mecanismo con el que Windows cifra, de forma transparente para el usuario, un montón de secretos "pequeños": las entradas de **Credential Manager**, las contraseñas guardadas en Chrome/Edge, las credenciales de **RDP**, las claves de Wi-Fi o los *vaults* de aplicaciones. Para el usuario es cómodo —no vuelve a escribir la contraseña—, pero para un atacante con un punto de apoyo en el equipo es un cofre lleno de credenciales.

Lo interesante es que no hace falta ejecutar nada en una sesión viva: si puedes **copiarte los ficheros** (porque tienes un *snapshot*, una copia de seguridad o acceso de lectura al perfil), puedes descifrarlos **offline** en tu máquina. Solo necesitas dos piezas y una clave para abrir la primera.

## Cómo protege DPAPI un secreto

DPAPI no cifra cada secreto directamente con la contraseña del usuario; mete una capa en medio, la **masterkey**:

1. Cada secreto (un *blob* de Credential Manager, una entrada del Vault…) está cifrado con una **masterkey**.
2. Esa **masterkey** está cifrada, a su vez, con una clave derivada de la **contraseña del usuario** (en realidad, de su hash). La misma masterkey se cifra **también** con la **backup key del dominio** cuando el equipo está unido a un dominio.

De ese diseño salen las dos formas de abrir el cofre:

- **Con la contraseña (o el hash NT) del usuario** dueño del secreto: descifras su masterkey y, con ella, el blob.
- **Con la backup key del dominio** (un secreto que solo tiene el DC y que puede exportar un **Domain Admin**): descifras la masterkey de **cualquier** usuario del dominio **sin saber su contraseña**. Por eso la backup key es una joya: un DA puede leer los DPAPI de todo el dominio.

## Online vs offline

- **Online**: estás en una sesión viva del usuario (o como SYSTEM) y usas **mimikatz** (`dpapi::*`) o **SharpDPAPI**, que tiran de la masterkey ya cacheada en memoria. Rápido, pero ruidoso y requiere ejecución en el host.
- **Offline**: te llevas los ficheros a la máquina de ataque y los descifras tú. Es la vía cuando tienes un **snapshot** del perfil, una **copia de seguridad**, o acceso de lectura a los ficheros pero no una sesión interactiva. Es más sigiloso (no ejecutas nada en el objetivo) y es lo que cubre este artículo.

## Dónde viven los ficheros

Necesitas el **secreto cifrado** y la **masterkey** que lo abre. Con `<SID>` como el SID del usuario:

- **Masterkeys** (la pieza que más se olvida):
  - `%APPDATA%\Microsoft\Protect\<SID>\<GUID>` — cada fichero con nombre de GUID es una masterkey.
- **Credential Manager** (blobs):
  - `%APPDATA%\Microsoft\Credentials\`
  - `%LOCALAPPDATA%\Microsoft\Credentials\`
- **Vault**:
  - `%APPDATA%\Microsoft\Vault\`
  - `%LOCALAPPDATA%\Microsoft\Vault\`

> Son ficheros ocultos y de sistema: al listarlos usa `dir /a` en CMD o `Get-ChildItem -Force` en PowerShell.

Cada blob de credencial apunta, en su cabecera, a la **GUID de la masterkey** que lo cifró; así sabes qué masterkey te hace falta de todas las que haya en `Protect\<SID>\`.

## Descifrado offline paso a paso

Para los ejemplos uso `impacket-dpapi`, el usuario `jdoe` y su contraseña `<contraseña>`. Copia a tu Kali la carpeta `Protect\<SID>\`, la carpeta `Credentials\` (o `Vault\`) y ten a mano el SID del usuario.

**1. Descifrar la masterkey con la contraseña y el SID**

```bash
impacket-dpapi masterkey -file <GUID-masterkey> -sid <SID> -password '<contraseña>'
```

Devuelve la masterkey ya descifrada, una cadena larga que empieza por `0x`. Si en vez de la contraseña tienes el **hash NT**, usa `-key` con la clave derivada, o cambia a la variante con la backup key (abajo).

**2. Abrir el blob de credencial con esa masterkey**

```bash
impacket-dpapi credential -file <blob-credential> -key '0x<masterkey-descifrada>'
```

La salida te da el **target** (a qué servicio pertenece), el **username** y la **contraseña** en claro.

**Si el secreto está en un Vault** en lugar de en Credential Manager, el flujo es parecido pero con dos pasos: primero la política del vault y luego las credenciales.

```bash
impacket-dpapi vpol -file Policy.vpol -key '0x<masterkey-descifrada>'
impacket-dpapi vcred -file <fichero.vcrd> -vpolkeys '<clave1>' '<clave2>'
```

## Variante: con la backup key del dominio (sin la contraseña)

Si eres **Domain Admin** (o controlas una cuenta que pueda leerla), puedes exportar la **backup key de DPAPI del dominio** y descifrar la masterkey de cualquier usuario **sin su contraseña**:

```bash
# 1. Exportar la backup key del dominio (como DA)
impacket-dpapi backupkeys -t '<dominio>/<usuario>:<contraseña>'@<IP-DC> --export

# 2. Descifrar la masterkey de la víctima con esa .pvk
impacket-dpapi masterkey -file <GUID-masterkey> -pvk key.pvk
```

A partir de ahí, el paso 2 (abrir el blob) es idéntico. Esta vía es la que convierte a DPAPI en un vector de **movimiento lateral** a escala de dominio.

## Errores típicos

- **No encuentras la masterkey correcta**: cada blob apunta a una GUID concreta. Si descifras con la masterkey equivocada, no sale nada; mira la cabecera del blob (impacket la muestra) para saber qué GUID necesitas.
- **SID incorrecto**: la derivación de la masterkey usa el SID del usuario. Si te equivocas de SID, la contraseña correcta falla igual. Sácalo del propio nombre de la carpeta `Protect\<SID>\`.
- **La `-key` no es la contraseña**: en el paso 2, `-key` es la **masterkey ya descifrada** (el `0x…` del paso 1), no la contraseña del usuario. Es el error más común.
- **Ficheros a medias**: si copias el perfil con un `robocopy`/`mget` y te dejas la carpeta `Protect\`, tienes los blobs pero no con qué abrirlos. Copia siempre las dos piezas.

## Defensa y detección

- **No guardar secretos que no hagan falta**: desactivar el guardado de credenciales de red por GPO (`Network access: Do not allow storage of passwords and credentials for network authentication`) reduce lo que hay en Credential Manager.
- **Proteger la backup key del dominio**: es un secreto de nivel DA. Si se filtra, se puede descifrar el DPAPI de todo el dominio; su compromiso justifica rotarla (operación delicada, ver documentación de Microsoft).
- **Vigilar el acceso a los ficheros**: lecturas masivas de `…\Microsoft\Protect\` y `…\Microsoft\Credentials\`, sobre todo desde copias de seguridad o montando perfiles ajenos, son señal de recolección DPAPI.
- **LSASS y herramientas conocidas**: la vía *online* pasa por mimikatz/SharpDPAPI tocando LSASS; las reglas de EDR para volcado de LSASS cubren ese flanco, aunque no el offline.

## Referencias

- Microsoft: [Windows Data Protection](https://learn.microsoft.com/en-us/previous-versions/ms995355(v=msdn.10)), descripción original de DPAPI.
- The Hacker Recipes: [DPAPI](https://www.thehacker.recipes/ad/movement/credentials/dumping/dpapi-protected-secrets).
- SpecterOps, Will Schroeder: [Operational Guidance for Offensive User DPAPI Abuse](https://posts.specterops.io/operational-guidance-for-offensive-user-dpapi-abuse-1fb7fac8b107).
- [SharpDPAPI](https://github.com/GhostPack/SharpDPAPI) y [impacket](https://github.com/fortra/impacket) (`dpapi.py`), las herramientas de los ejemplos.
