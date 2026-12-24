---
maquina: Voleur
plataforma: HackTheBox
so: Windows
dificultad: Medium
area: Active Directory
fecha: 2026-12-22
tags: [Active Directory, Kerberoasting, DPAPI, NTDS.dit, Kerberos, Password Cracking]
cadena: [Kerberos auth, Excel cracking (office2john), Targeted Kerberoasting (WriteSPN), WinRM, Deleted-user restore, DPAPI, SSH key, NTDS.dit offline, Overpass-the-Hash]
resumen: "Voleur (HackTheBox) writeup: a Windows Active Directory box with NTLM disabled. Targeted Kerberoasting via WriteSPN, deleted-user restore, DPAPI secrets and an offline NTDS.dit dump to Domain Admin."
---


Voleur is a medium Windows machine built around an assumed-breach scenario, where the attacker starts with the credentials of a low-privileged user. It is an Active Directory environment with NTLM authentication disabled. After setting up Kerberos and enumerating the network, a password-protected Excel file is found on an SMB share. Its password hash is extracted, cracked offline and used to open the file.

With the information from the Excel file and further enumeration, a service account with **WriteSPN** rights is found, which allows a targeted Kerberoasting attack to recover that service account's credentials. On top of that, the service account grants remote access to the host, providing the initial *foothold*.

Continuing the enumeration, a deleted domain user is found and restored thanks to the group's privileges. That user holds DPAPI-protected credentials which, once decrypted, reveal a more privileged account. Those credentials lead to the private SSH key of a backup service account, giving access to a Linux subsystem. From there, the NTDS.dit, SYSTEM and SECURITY backup files can be pulled to recover the Administrator's NT hash and fully compromise the domain.

--- 

## 1. Recon and initial enumeration

On **Voleur** we start from an assumed-breach scenario with credentials for the user **ryan.naylor**. The first step is a port scan of the host to map the attack surface.

```bash
nmap -Pn -n -p- --min-rate 5000 10.129.4.56
```

![nmap port scan results](../images/voleur1.png)

The open ports are 53, 88, 135, 139, 389, 445, 464, 593, 636, 2222, 3268, 3269, 5985 and 9389. With the open ports in hand, a detailed scan of each one is run to gather more information about the target.

```bash
nmap -Pn -n -p53,88,135,139,389,445,464,593,636,2222,3268,3269,5985,9389 --min-rate 5000 -sSCV 10.129.4.56
```

![nmap detailed service scan results](../images/voleur2.png)

A few conclusions can be drawn from the results:

- The target is a DC belonging to the *voleur.htb* domain. This is inferred from the open ports: 88 for Kerberos, 53 for DNS (also common on DCs), 389/636 for LDAP and 445 for SMB. All of these are typical of a domain controller.

The provided credentials are checked with:

```bash
nxc smb 10.129.4.56 -u ryan.naylor -p '<password>'
```
![nxc command output](../images/voleur3.png)

This confirms the host is a DC in the *voleur.htb* domain, but the credentials fail because **NTLM authentication is disabled**. Authentication must therefore go through Kerberos.

So we request a TGT from Kerberos with:

```bash
impacket-getTGT voleur.htb/ryan.naylor:'<password>' -dc-ip 10.129.4.56
```

![Successfully obtaining a TGT from the KDC](../images/voleur4.png)

The ticket is exported to the **KRB5CCNAME** environment variable.

![Exporting the .ccache to the KRB5CCNAME environment variable](../images/voleur5.png)

The ticket is confirmed to be valid:

```bash
klist
```

![Ticket confirmation](../images/voleur6.png)

Kerberos authentication is now performed with the TGT:

```bash
nxc smb 10.129.4.56 -k --use-kcache
```

![Ticket validation](../images/voleur7.png)

With the TGT working, we collect BloodHound data to enumerate the domain thoroughly and look for weak permissions.

While BloodHound is ingesting, the SMB shares are listed.

```bash
nxc smb 10.129.4.56 -k --use-kcache --shares
```

![SMB shares list](../images/voleur8.png)

We have read access to the **IT** share, so its contents are enumerated:

```bash
impacket-smbclient -k -no-pass voleur.htb/ryan.naylor@dc.voleur.htb
```

![Enumerating the IT share](../images/voleur9.png)

An Excel file called **Access_Review.xlsx** is found. It is opened with LibreOffice.

```bash
libreoffice Access_Review.xlsx
```

![Password-protected Excel file](../images/voleur10.png)

The Excel file is password-protected, so its hash is extracted with office2john.

![Extracting the hash with office2john](../images/voleur11.png)

The hash is cracked with JohnTheRipper, recovering the Excel password.

![Cleartext password recovered after cracking with JohnTheRipper](../images/voleur12.png)

Opening the file with the recovered password reveals the following information.

![Information obtained from the Excel file](../images/voleur13.png)

The Excel file is an access review with credentials for several domain service accounts, among them `svc_ldap` and `svc_iis`. From this we build user and password lists for the next phase.

Both accounts' credentials are confirmed valid by requesting their TGTs and authenticating over Kerberos.

![Confirming svc_ldap credentials and obtaining its TGT](../images/voleur14.png)
![Confirming svc_iis credentials and obtaining its TGT](../images/voleur15.png)

---

## 2. Initial access (targeted Kerberoasting)

With several accounts in hand, we enumerate their permissions in BloodHound.

First the assumed-breach account: even though it probably has no special rights, it must be checked.

**ryan.naylor** belongs to the **FIRST-LINE TECHNICIANS** group, which is what granted access to the Excel file.

![Enumerating ryan.naylor in BloodHound](../images/voleur16.png)

However, it has no interesting permissions.

Next, the **svc_iis** service account.

![Enumerating svc_iis in BloodHound](../images/voleur17.png)

**svc_iis** shows no obvious risk and is therefore not an interesting target.

Finally, the **svc_ldap** service account.

![Enumerating svc_ldap in BloodHound](../images/voleur18.png)

Here two clear hypotheses open up our attack surface:

- **svc_ldap** has **WriteSPN** over **svc_winrm**, which allows a targeted Kerberoasting attack: we obtain the TGS encrypted with **svc_winrm**'s NT hash and crack it offline. On top of that, **svc_winrm** grants remote access to the host, so it provides the initial *foothold*.

- **svc_ldap** is a member of the **Restore_Users** group, which has **GenericWrite** over several accounts —among them **todd.wolfe** and **lacey.miller**— and over the *Second-Line Support Technicians* OU, and whose privileges also allow **restoring deleted objects** in the domain. This matters because **todd.wolfe** —a deleted account whose password we already have from the Excel file— could be recovered.

With both hypotheses open, we validate each one.


### 2.1 Targeted Kerberoasting against svc_winrm

The first hypothesis gives **svc_ldap** the ability to modify the *servicePrincipalName* (SPN) attribute of **svc_winrm**, turning it into a "kerberoastable" account: we can request a TGS from the DC and crack its password offline. The **targetedKerberoast.py** script handles this.

```bash
python3 targetedKerberoast.py --request-user svc_winrm -o svc_winrm.hash --dc-host dc.voleur.htb -k --no-pass -d voleur.htb -u svc_ldap
```
![Automated script performing targeted Kerberoasting](../images/voleur19.png)

The hash is obtained.

![Obtaining the hash](../images/voleur20.png)

The hash is cracked with JohnTheRipper.

![Password cracked successfully](../images/voleur21.png)

Its TGT is obtained and exported to the KRB5CCNAME environment variable.

![Successfully obtaining svc_winrm's TGT](../images/voleur23.png)

Remote access over WinRM (evil-winrm) is attempted.

```bash
evil-winrm -i dc.voleur.htb -r voleur.htb
```
![Host access via evil-winrm](../images/voleur22.png)

We now have an initial foothold to pivot from to other accounts.

The *user.txt* flag is also obtained.

![Obtaining the user.txt flag](../images/voleur24.png)

## 3. Privilege escalation

### 3.1 Restoring the deleted domain user

The second hypothesis stems from **svc_ldap**'s membership in the **Restore_Users** group. This can be seen in two main ways.

- In BloodHound:

![Membership in the Restore_Users group](../images/voleur25.png)

We can also see **GenericWrite** over the **lacey.miller** account and over the **Second-Line Support Technicians** OU.

- Through a reverse shell obtained with RunasCs.exe, running a process as **svc_ldap** and enumerating its groups.

![Lateral movement to a reverse shell via RunasCs.exe as svc_ldap](../images/voleur26.png)

Then the groups and privileges of **svc_ldap** are enumerated.

![Enumerating svc_ldap's groups and privileges](../images/voleur27.png)

The account we care about is **todd.wolfe**: we already have its supposed password, it is a deleted user (we need to check whether it can be restored) and it belongs to the **Second-Line Technicians** group. Since we already know its password, there is no need to abuse **GenericWrite** to reset it: we just **restore** the account and authenticate with the password from the Excel file.

![Deleted user Todd Wolfe's membership in the Second-Line Technicians group](../images/voleur28.png)

Since **svc_ldap** belongs to **Restore_Users**, a group with permission to restore deleted objects in the domain (inferred from its name), we attempt to recover the user.

```powershell
Restore-ADObject -Identity '1c6b1deb-c372-4cbb-87b1-15031de169db'
```

And the restoration is confirmed.

```powershell
Get-ADUser todd.wolfe -Properties Enabled,memberOf | Format-List Name,Enabled,memberOf
```

![Todd Wolfe successfully restored](../images/voleur29.png)

A TGT is obtained and the SMB shares are listed again, in case there is now access to something new.

![Successfully obtaining Todd Wolfe's TGT](../images/voleur30.png)

Access is gained to a new resource on the IT share -> Second-Line Support.

![Access to the Second-Line Support folder thanks to group membership](../images/voleur31.png)

Inside that folder we can infer the files and folders that belonged to **todd.wolfe** before being removed from AD. As it is an earlier snapshot, there may be files or folders with interesting information.

### 3.2 DPAPI-protected credentials

We start hunting for credentials and interesting files in the shared folder, systematically, beginning with **Credential Manager**. Here we cannot run a tool against a live session, because what we have is a *snapshot* of `todd.wolfe`'s profile; so we go straight to the files and decrypt them **offline**.

A secret stored with **DPAPI** is encrypted by a *masterkey*, and that *masterkey* is in turn encrypted with the user's password (or with the domain *backup key*). Since we have `todd.wolfe`'s password, we can decrypt their *masterkey* and, with it, the secret. We need **two pieces**: the **encrypted secret** (Credential Manager / Vault) and the **masterkey** that opens it.

Vault paths:
- %UserProfile%\AppData\Local\Microsoft\{Vault,Credentials}

- %UserProfile%\AppData\Roaming\Microsoft\Vault\

- %ProgramData%\Microsoft\Vault\

- %SystemRoot%\System32\config\systemprofile\AppData\Roaming\Microsoft\Vault\

Those paths hold the **secret blobs** (Credential Manager and Vault). The missing piece is the **masterkey** that decrypts them, which lives in:

- `%UserProfile%\AppData\Roaming\Microsoft\Protect\<SID>\<GUID>`

(and, if the secret is not in a Vault but in Credential Manager, the blob is in `…\AppData\{Local,Roaming}\Microsoft\Credentials\`).

![Obtaining the masterkey](../images/voleur32.png)

![Obtaining the first blob](../images/voleur33.png)

![Obtaining the second blob](../images/voleur34.png)

The blob and `todd.wolfe`'s masterkey are copied to the attacking machine. First the **masterkey** is decrypted with the user's password and SID:

```bash
impacket-dpapi masterkey -file 08949382-134f-4c63-b93c-ce52efc0aa88 -sid S-1-5-21-3927696377-1337352550-2781715495-1110 -password '<password>'
```

![Obtaining the decryption key from the masterkey](../images/voleur35.png)

With the masterkey decrypted, the **credential blob** is opened:

```bash
impacket-dpapi credential -file 772275FAD58525253490A9B0039791D3 -key '0x<decrypted-masterkey>'
```

![Successful decryption yielding credentials for a new user](../images/voleur36.png)

The blob reveals credentials for **jeremy.combs**, an account that lets us move laterally, as shown next through its BloodHound enumeration.

The other blob found reveals nothing interesting.

### 3.3 SSH key and Linux subsystem (2222)

In BloodHound, **jeremy.combs** belongs to the **Third-Line Technicians** group, and given the recurring pattern (First, Second) it will likely grant access to the **Third-Line Technicians** subfolder inside the **IT** share.

![Jeremy.Combs's membership in the Third-Line Technicians group](../images/voleur37.png)

So a TGT is requested for **jeremy.combs** and the **IT** share is accessed to look for any new resource.

![Successfully obtaining jeremy.combs's TGT](../images/voleur38.png)

Access to a new resource is confirmed, and it contains a private SSH key.

![Access to a new resource with an SSH private key](../images/voleur39.png)

The `Note.txt.txt` file provides the missing context: the key is used to access a Linux virtual machine over **SSH**, exposed on **port 2222** seen in the nmap scan. The user is almost certainly **svc_backup**: it is a backup server and the Excel file itself noted that, for that account, you had to talk to Jeremy — precisely the user we obtained the key from.

![Reviewing the Note.txt.txt file](../images/voleur40.png)

We SSH in as **svc_backup** with the `id_rsa` private key on port 2222:

```bash
ssh -i id_rsa svc_backup@10.129.4.56 -p 2222
```

Once in as **svc_backup**, the **C:** drive is mounted at `/mnt/c`, and the account has read access to the backups hanging off it, so we reach them directly. (As an aside, `sudo -l` reveals that svc_backup can run commands as **root** without a password —NOPASSWD—, but it is not needed for what follows.)

![Successful SSH access](../images/voleur41.png)

Under `/mnt/c/IT/.../Third-Line Support/Backups/` there are two folders: **Active Directory** and **registry**. The first holds **`ntds.dit`**; the second holds the **`SYSTEM`** and **`SECURITY`** hives. `ntds.dit` plus `SYSTEM` are enough to decrypt the domain database offline (the `SECURITY` hive is grabbed just in case, but it is not needed here).

![Finding ntds.dit, SECURITY and SYSTEM](../images/voleur42.png)

The three files are copied over to Kali.

### 3.4 Offline NTDS.dit dump → Administrator's NT hash

The offline dump of NTDS.dit is performed.

```bash
impacket-secretsdump -ntds ntds.dit -system SYSTEM LOCAL
```

![Successful dump](../images/voleur43.png)

### 3.5 Overpass-the-Hash as Administrator

A TGT is requested for **Administrator** using its hash.

```bash
impacket-getTGT voleur.htb/Administrator -dc-ip 10.129.4.56 -hashes aad3b435b51404eeaad3b435b51404ee:<hash>
```

![Obtaining Administrator's TGT from its hash (Overpass-the-Hash)](../images/voleur46.png)

```bash
impacket-wmiexec -k -no-pass voleur.htb/Administrator@dc.voleur.htb
```

![Running commands as Administrator on the DC with wmiexec](../images/voleur45.png)

## What I learned

Voleur is a good reminder that **a domain without NTLM is not a secure domain, just a more inconvenient one**: the whole attack rides on Kerberos. My takeaways:

- **NTLM disabled ≠ blocked**: you work with tickets. `impacket-getTGT` + `KRB5CCNAME` + `-k`/`--use-kcache` on every tool, and keep the clock synced with the DC (`ntpdate`) to avoid `KRB_AP_ERR_SKEW`.
- **Loot is not always a hash**: a password-protected Excel is opened with `office2john` + John, and that yields the first service accounts.
- **WriteSPN = targeted Kerberoasting**: with write access to another account's SPN you make it *kerberoastable* without touching its password (`targetedKerberoast.py`) and crack its TGS offline. ↳ deep dive: [Targeted Kerberoasting (WriteSPN)](/en/blog/targeted-kerberoasting-writespn/).
- **Restoring deleted objects is a vector**: being in a group with that right (`Restore_Users` → `Restore-ADObject`) lets you revive a deleted user; if you also have its old password, you get in without resetting anything. ↳ deep dive: [Restoring deleted AD objects](/en/blog/restaurar-objetos-borrados-ad/).
- **Offline DPAPI**: with a user's password you decrypt their *masterkey* (`impacket-dpapi masterkey`) and, with it, the Credential Manager blobs (`credential`) — that is how `jeremy.combs` showed up. ↳ deep dive: [Offline DPAPI](/en/blog/dpapi-offline/).
- **Chaining group memberships** (First → Second → Third-Line) was the thread to keep gaining access to new share folders.
- **Backups are the DC on a plate**: a Linux VM with the C: drive mounted and an exposed SSH key led to `ntds.dit` + `SYSTEM`, and with `secretsdump … LOCAL` the whole database is decrypted **without touching the live DC**.
- **Overpass-the-Hash, not Pass-the-Hash**: since NTLM is disabled, the Administrator NT hash is useless for a classic PtH; it is used to request a TGT (`getTGT -hashes`) and authenticate over Kerberos (`wmiexec -k`). The same gotcha from the start closes the box.
