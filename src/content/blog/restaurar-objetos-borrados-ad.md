---
titulo: "Restaurar objetos borrados de Active Directory: revivir una cuenta eliminada como vector de ataque"
tipo: técnica
area: Active Directory
fase: Escalada de privilegios
fecha: 2026-12-24
resumen: "Cómo abusar de la papelera de reciclaje de Active Directory para restaurar un usuario eliminado (Restore-ADObject) y recuperar su acceso: por qué funciona, enumeración de objetos borrados, explotación paso a paso y defensa."
tags: [Active Directory, Escalada de privilegios, Persistencia]
---


En Active Directory, **borrado no siempre significa desaparecido**. Con la **papelera de reciclaje de AD** (activada por defecto en los dominios modernos), un objeto eliminado sigue siendo recuperable durante meses, con todos sus atributos intactos. Si una cuenta que controla la restauración no está bien acotada, revivir un usuario eliminado se convierte en un vector de ataque: recuperas una cuenta con su **mismo SID**, sus pertenencias a grupos, sus ACLs y su acceso a recursos; y si conoces su contraseña (o puedes resetearla), entras como ella.

Es justo lo que ocurre cuando encuentras en un documento, un *dump* o una copia de seguridad la contraseña de un usuario que "ya no existe".

## Qué pasa cuando se borra un objeto en AD

Al eliminar un objeto, AD no lo tira a la basura de inmediato: lo pasa al contenedor **`CN=Deleted Objects`** del dominio. Qué conserva depende de la configuración:

- **Sin** papelera de reciclaje: el objeto queda como *tombstone* y pierde la mayoría de atributos; se puede "reanimar", pero vuelve pelado.
- **Con** papelera de reciclaje (**AD Recycle Bin**, por defecto en niveles funcionales modernos): el objeto se conserva **completo** —grupos, atributos, SID— durante el `deletedObjectLifetime` (180 días por defecto) y se restaura tal cual estaba.

El punto clave para un atacante es ese: el objeto restaurado mantiene su **SID original**, así que cualquier ACE o pertenencia a grupo que apuntara a ese SID vuelve a aplicar.

## Por qué es un vector

Restaurar objetos borrados es una **función legítima de administración**. Se vuelve peligrosa cuando ese derecho está **sobre-delegado**: un grupo que no es de administradores puede reanimar cuentas. A partir de ahí:

- **Recuperas acceso con credenciales conocidas**: si tienes la contraseña antigua de un usuario borrado (de un Excel, un *password dump*, notas…), lo restauras y te autenticas. Sin resetear nada, sin tocar la contraseña actual de nadie.
- **Heredas sus privilegios**: al conservar el SID y las pertenencias a grupos, recuperas su acceso a shares, su membresía a grupos jugosos, sus ACLs.
- **Persistencia**: una cuenta privilegiada "eliminada" puede revivirse más tarde para volver a entrar.

## Qué permisos hacen falta

Para reanimar un objeto se necesitan, combinados:

- Acceso de lectura/escritura sobre el contenedor **`CN=Deleted Objects,<dominio-dn>`**.
- El *extended right* **Reanimate-Tombstones** sobre el dominio.
- Permiso para recrear el objeto en su OU de destino.

La delegación "restaurar objetos borrados" concede justo eso. En un dominio real suele vivir en un **grupo a medida** (del tipo `Restore_Users`), y ahí está el error: ese grupo rara vez se audita como lo que es, una vía a cualquier cuenta del dominio.

## Enumeración

**¿Quién puede restaurar?** Mira la ACL del contenedor de objetos borrados:

```powershell
dsacls "CN=Deleted Objects,DC=dominio,DC=local"
```

Busca principales con *Reanimate Tombstones* o control sobre el contenedor. En BloodHound, revisa la pertenencia a grupos con nombres sospechosos (`Restore*`, `*Recovery*`) y sus derechos.

**¿Qué hay borrado?** Desde un host Windows con el módulo de AD, lo más cómodo:

```powershell
Get-ADObject -Filter 'isDeleted -eq $true -and objectClass -eq "user"' -IncludeDeletedObjects -Properties lastKnownParent,sAMAccountName,objectSid
```

> Desde Linux hay que pedir el control LDAP **Show Deleted Objects** (OID `1.2.840.113556.1.4.417`); sin él, las consultas normales no devuelven los objetos borrados. Por eso, con un punto de apoyo en Windows, el módulo de AD es la vía directa.

Apunta el **ObjectGUID** del usuario que te interese (y su `sAMAccountName`, que pudiste ver antes en el *loot*).

## Explotación paso a paso

Para el ejemplo, el usuario borrado es `jdoe`, cuya contraseña ya conoces.

**1. Restaurar el objeto por su GUID**

```powershell
Restore-ADObject -Identity '<ObjectGUID>'
```

**2. Confirmar la restauración y el estado de la cuenta**

```powershell
Get-ADUser jdoe -Properties Enabled,memberOf | Format-List Name,Enabled,memberOf
```

Comprueba `Enabled`: una cuenta restaurada puede volver **deshabilitada**. Si es el caso y tienes el derecho:

```powershell
Enable-ADAccount -Identity jdoe
```

**3. Usar la cuenta recuperada**

Si conoces su contraseña, pide su ticket y trabaja como ella (en un dominio sin NTLM, por Kerberos):

```bash
impacket-getTGT dominio.local/jdoe:'<contraseña>' -dc-ip 10.10.10.10
export KRB5CCNAME=jdoe.ccache
```

Si no la conoces pero tienes `GenericAll`/`ForceChangePassword` sobre ella, resetéala y entra. A partir de aquí recuperas todo lo que la cuenta tenía: shares, grupos, ACLs.

## Errores típicos

- **No ves los objetos borrados**: sin el control *Show Deleted Objects* (Linux) o sin `-IncludeDeletedObjects` (módulo AD), las consultas normales no los devuelven.
- **La cuenta vuelve deshabilitada**: restaurar no implica habilitar. Revisa `Enabled` y, si hace falta y puedes, `Enable-ADAccount`.
- **`Access is denied` al restaurar**: no estás en un grupo con *Reanimate-Tombstones*, o te falta escritura sobre el contenedor o la OU destino.
- **Confundir restaurar con GenericWrite**: si ya tienes la contraseña del usuario, no necesitas abusar de ningún `GenericWrite` para resetearla; basta con restaurar y autenticarte.

## Defensa y detección

- **Acota el derecho de restaurar**: audita quién tiene *Reanimate-Tombstones* y escritura sobre `CN=Deleted Objects`. No debería tenerlo ningún grupo que no sea de administración de identidades.
- **Revisa los grupos "de recuperación"**: un `Restore_Users` con usuarios de soporte dentro es una vía directa a revivir cuentas.
- **Vigila las restauraciones**: la reanimación genera eventos de creación/modificación de objeto en el DC (5137/5136). Una cuenta de usuario que "vuelve a existir" fuera de un proceso de administración conocido es sospechosa.
- **Cuentas comprometidas y borradas**: si una cuenta se elimina tras un incidente, recuerda que sigue siendo recuperable durante el `deletedObjectLifetime`; cambia su contraseña (o la de los recursos que tocaba) en vez de confiar solo en el borrado.

## Referencias

- Microsoft: [The AD Recycle Bin: Understanding, Implementing, Best Practices, and Troubleshooting](https://techcommunity.microsoft.com/t5/ask-the-directory-services-team/the-ad-recycle-bin-understanding-implementing-best-practices-and/ba-p/396944).
- Microsoft Learn: [Restore-ADObject](https://learn.microsoft.com/en-us/powershell/module/activedirectory/restore-adobject).
- The Hacker Recipes: [Active Directory movement](https://www.thehacker.recipes/ad/movement).
