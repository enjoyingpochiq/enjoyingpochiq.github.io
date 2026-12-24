---
titulo: "Restoring deleted Active Directory objects: reviving an account as an attack vector"
tipo: técnica
area: Active Directory
fase: Escalada de privilegios
fecha: 2026-12-24
resumen: "How to abuse the Active Directory Recycle Bin to restore a deleted user (Restore-ADObject) and regain its access: why it works, enumerating deleted objects, step-by-step exploitation and defense."
tags: [Active Directory, Escalada de privilegios, Persistencia]
---


In Active Directory, **deleted does not always mean gone**. With the **AD Recycle Bin** (enabled by default in modern domains), a deleted object stays recoverable for months, with all its attributes intact. If the account that controls restoration is not properly scoped, reviving a deleted user becomes an attack vector: you recover an account with its **same SID**, its group memberships, its ACLs and its access to resources; and if you know its password (or can reset it), you log in as it.

This is exactly what happens when you find, in a document, a *dump* or a backup, the password of a user that "no longer exists".

## What happens when an AD object is deleted

When an object is deleted, AD does not throw it away immediately: it moves it to the domain's **`CN=Deleted Objects`** container. What it keeps depends on the configuration:

- **Without** the Recycle Bin: the object becomes a *tombstone* and loses most attributes; it can be "reanimated", but comes back stripped.
- **With** the Recycle Bin (**AD Recycle Bin**, default on modern functional levels): the object is kept **complete** —groups, attributes, SID— for the `deletedObjectLifetime` (180 days by default) and is restored as it was.

The key point for an attacker is that: the restored object keeps its **original SID**, so any ACE or group membership pointing to that SID applies again.

## Why it is a vector

Restoring deleted objects is a **legitimate administration feature**. It becomes dangerous when the right is **over-delegated**: a non-admin group can reanimate accounts. From there:

- **You regain access with known credentials**: if you have the old password of a deleted user (from an Excel file, a *password dump*, notes…), you restore it and authenticate. Without resetting anything, without touching anyone's current password.
- **You inherit its privileges**: by keeping the SID and group memberships, you recover its access to shares, its membership in juicy groups, its ACLs.
- **Persistence**: a privileged "deleted" account can be revived later to get back in.

## What permissions are required

Reanimating an object needs, combined:

- Read/write access over the **`CN=Deleted Objects,<domain-dn>`** container.
- The **Reanimate-Tombstones** extended right over the domain.
- Permission to recreate the object in its target OU.

The "restore deleted objects" delegation grants exactly that. In a real domain it usually lives in a **custom group** (something like `Restore_Users`), and that is the mistake: that group is rarely audited for what it really is — a path to any account in the domain.

## Enumeration

**Who can restore?** Look at the ACL of the deleted-objects container:

```powershell
dsacls "CN=Deleted Objects,DC=domain,DC=local"
```

Look for principals with *Reanimate Tombstones* or control over the container. In BloodHound, review membership in groups with suspicious names (`Restore*`, `*Recovery*`) and their rights.

**What is deleted?** From a Windows host with the AD module, the easiest way:

```powershell
Get-ADObject -Filter 'isDeleted -eq $true -and objectClass -eq "user"' -IncludeDeletedObjects -Properties lastKnownParent,sAMAccountName,objectSid
```

> From Linux you need the LDAP **Show Deleted Objects** control (OID `1.2.840.113556.1.4.417`); without it, normal queries do not return deleted objects. So, with a Windows foothold, the AD module is the direct route.

Note the **ObjectGUID** of the user you care about (and its `sAMAccountName`, which you may have seen earlier in the *loot*).

## Exploitation step by step

For the example, the deleted user is `jdoe`, whose password you already know.

**1. Restore the object by its GUID**

```powershell
Restore-ADObject -Identity '<ObjectGUID>'
```

**2. Confirm the restoration and the account state**

```powershell
Get-ADUser jdoe -Properties Enabled,memberOf | Format-List Name,Enabled,memberOf
```

Check `Enabled`: a restored account may come back **disabled**. If so and you have the right:

```powershell
Enable-ADAccount -Identity jdoe
```

**3. Use the recovered account**

If you know its password, request its ticket and work as it (in an NTLM-less domain, over Kerberos):

```bash
impacket-getTGT domain.local/jdoe:'<password>' -dc-ip 10.10.10.10
export KRB5CCNAME=jdoe.ccache
```

If you don't know it but have `GenericAll`/`ForceChangePassword` over it, reset it and log in. From here you recover everything the account had: shares, groups, ACLs.

## Common mistakes

- **You can't see deleted objects**: without the *Show Deleted Objects* control (Linux) or `-IncludeDeletedObjects` (AD module), normal queries don't return them.
- **The account comes back disabled**: restoring does not imply enabling. Check `Enabled` and, if needed and allowed, `Enable-ADAccount`.
- **`Access is denied` on restore**: you are not in a group with *Reanimate-Tombstones*, or you lack write over the container or the target OU.
- **Confusing restore with GenericWrite**: if you already have the user's password, you don't need to abuse any `GenericWrite` to reset it; just restore and authenticate.

## Defense and detection

- **Scope the restore right**: audit who has *Reanimate-Tombstones* and write over `CN=Deleted Objects`. No group other than identity administration should have it.
- **Review "recovery" groups**: a `Restore_Users` with support users inside is a direct path to reviving accounts.
- **Watch restorations**: reanimation generates object creation/modification events on the DC (5137/5136). A user account that "exists again" outside a known administration process is suspicious.
- **Compromised and deleted accounts**: if an account is deleted after an incident, remember it stays recoverable during the `deletedObjectLifetime`; change its password (or that of the resources it touched) instead of trusting deletion alone.

## References

- Microsoft: [The AD Recycle Bin: Understanding, Implementing, Best Practices, and Troubleshooting](https://techcommunity.microsoft.com/t5/ask-the-directory-services-team/the-ad-recycle-bin-understanding-implementing-best-practices-and/ba-p/396944).
- Microsoft Learn: [Restore-ADObject](https://learn.microsoft.com/en-us/powershell/module/activedirectory/restore-adobject).
- The Hacker Recipes: [Active Directory movement](https://www.thehacker.recipes/ad/movement).
