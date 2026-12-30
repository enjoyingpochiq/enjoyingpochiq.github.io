---
maquina: Forest
plataforma: HackTheBox
so: Windows
dificultad: Easy
area: Active Directory
fecha: 2026-03-15
tags: [Active Directory, AS-REP Roasting, BloodHound, DCSync]
cadena: [RPC null session, AS-REP Roasting, WinRM, WriteDacl, DCSync, Pass-the-Hash]
resumen: Exploiting AS-REP Roasting and abusing account privileges (GenericAll) to compromise the domain using BloodHound.
---

Forest is an excellent introductory machine for attacks against Active Directory. The initial intrusion is based on enumerating users over SMB/RPC and an AS-REP Roasting attack. For privilege escalation, we exploit excessive permissions (GenericAll) mapped with BloodHound to carry out a DCSync attack.

## 1. Enumeration (recon)

We start with a standard port scan using Nmap. We can see the typical ports of a domain controller (DNS, Kerberos, SMB, LDAP).

```bash
nmap -p- --open -sS --min-rate 5000 -n -Pn 10.10.10.161
```

Through an anonymous connection (null session) with rpcclient, we manage to enumerate the list of users in the htb.local domain.

## 2. Initial access (AS-REP Roasting)

With the list of valid users, we use Impacket's GetNPUsers.py to check whether any user has the Do not require Kerberos preauthentication property enabled.

```bash
GetNPUsers.py htb.local/ -usersfile users.txt -format hashcat -outputfile hashes.txt -dc-ip 10.10.10.161
```

We get the hash of the user svc-alfresco. We crack it with Hashcat and gain access to the system over WinRM.

## 3. Privilege escalation

After uploading the BloodHound collector (SharpHound.exe) and analyzing the results, we see that the Exchange Windows Permissions group (of which we are indirect members) has WriteDacl privileges over the domain.

We abuse this to grant ourselves replication privileges (DCSync) and dump the administrator's hashes:

```bash
secretsdump.py htb.local/svc-alfresco:password@10.10.10.161 -just-dc-user Administrator
```

With the administrator's NTLM hash in hand, we perform a Pass-the-Hash with psexec.py and get a shell as NT AUTHORITY\SYSTEM.

> [!note] Another path to DCSync
> On a DC without the November 2021 patches, any domain user can reach this same DCSync without permissions such as WriteDacl. I cover it in [noPac (CVE-2021-42278 and CVE-2021-42287)](/en/blog/nopac/).
