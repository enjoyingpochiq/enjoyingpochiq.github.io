---
titulo: "Offline DPAPI: decrypting Windows credentials with the user's password"
tipo: técnica
certificacion: CPTS
area: Windows
fase: Credenciales
fecha: 2026-12-24
resumen: "Offline DPAPI: how to decrypt the credentials Windows stores (Credential Manager and Vault) off the box, using the user's password and masterkey or the domain backup key. Why it works, step by step with impacket-dpapi, and defense."
tags: [DPAPI, Windows, Credenciales, Active Directory]
---


**DPAPI** (Data Protection API) is how Windows transparently encrypts a whole set of "small" secrets: **Credential Manager** entries, passwords saved in Chrome/Edge, **RDP** credentials, Wi-Fi keys and application *vaults*. It is convenient for the user —no retyping passwords— but for an attacker with a foothold on the box it is a chest full of credentials.

The interesting part is that you do not need to run anything in a live session: if you can **copy the files** (because you have a *snapshot*, a backup or read access to the profile), you can decrypt them **offline** on your own machine. You just need two pieces and a key to open the first one.

## How DPAPI protects a secret

DPAPI does not encrypt each secret directly with the user's password; it adds a layer in between, the **masterkey**:

1. Each secret (a Credential Manager *blob*, a Vault entry…) is encrypted with a **masterkey**.
2. That **masterkey** is in turn encrypted with a key derived from the **user's password** (actually from its hash). The same masterkey is **also** encrypted with the **domain backup key** when the host is domain-joined.

That design yields the two ways to open the chest:

- **With the password (or NT hash) of the owner**: you decrypt their masterkey and, with it, the blob.
- **With the domain backup key** (a secret only the DC holds, exportable by a **Domain Admin**): you decrypt **any** domain user's masterkey **without knowing their password**. That is why the backup key is a crown jewel: a DA can read every DPAPI secret in the domain.

## Online vs offline

- **Online**: you are in a live session of the user (or as SYSTEM) and use **mimikatz** (`dpapi::*`) or **SharpDPAPI**, which pull the masterkey already cached in memory. Fast, but noisy and requires execution on the host.
- **Offline**: you take the files to the attacking machine and decrypt them yourself. This is the way when you have a **snapshot** of the profile, a **backup**, or read access to the files but no interactive session. It is stealthier (nothing runs on the target) and it is what this article covers.

## Where the files live

You need the **encrypted secret** and the **masterkey** that opens it. With `<SID>` as the user's SID:

- **Masterkeys** (the piece most people forget):
  - `%APPDATA%\Microsoft\Protect\<SID>\<GUID>` — each GUID-named file is a masterkey.
- **Credential Manager** (blobs):
  - `%APPDATA%\Microsoft\Credentials\`
  - `%LOCALAPPDATA%\Microsoft\Credentials\`
- **Vault**:
  - `%APPDATA%\Microsoft\Vault\`
  - `%LOCALAPPDATA%\Microsoft\Vault\`

> These are hidden, system files: list them with `dir /a` in CMD or `Get-ChildItem -Force` in PowerShell.

Each credential blob points, in its header, to the **GUID of the masterkey** that encrypted it, so you know which masterkey you need out of all the ones in `Protect\<SID>\`.

## Offline decryption step by step

The examples use `impacket-dpapi`, the user `jdoe` and their password `<password>`. Copy the `Protect\<SID>\` folder, the `Credentials\` (or `Vault\`) folder to your Kali, and have the user's SID handy.

**1. Decrypt the masterkey with the password and SID**

```bash
impacket-dpapi masterkey -file <GUID-masterkey> -sid <SID> -password '<password>'
```

It returns the decrypted masterkey, a long string starting with `0x`. If you have the **NT hash** instead of the password, use the derived key, or switch to the backup-key variant (below).

**2. Open the credential blob with that masterkey**

```bash
impacket-dpapi credential -file <credential-blob> -key '0x<decrypted-masterkey>'
```

The output gives you the **target** (which service it belongs to), the **username** and the cleartext **password**.

**If the secret is in a Vault** instead of Credential Manager, the flow is similar but with two steps: the vault policy first, then the credentials.

```bash
impacket-dpapi vpol -file Policy.vpol -key '0x<decrypted-masterkey>'
impacket-dpapi vcred -file <file.vcrd> -vpolkeys '<key1>' '<key2>'
```

## Variant: with the domain backup key (no password)

If you are **Domain Admin** (or control an account that can read it), you can export the **domain DPAPI backup key** and decrypt any user's masterkey **without their password**:

```bash
# 1. Export the domain backup key (as DA)
impacket-dpapi backupkeys -t '<domain>/<user>:<password>'@<DC-IP> --export

# 2. Decrypt the victim's masterkey with that .pvk
impacket-dpapi masterkey -file <GUID-masterkey> -pvk key.pvk
```

From there, step 2 (opening the blob) is identical. This path is what turns DPAPI into a **domain-wide lateral movement** vector.

## Common mistakes

- **You can't find the right masterkey**: each blob points to a specific GUID. Decrypt with the wrong masterkey and you get nothing; check the blob header (impacket shows it) to know which GUID you need.
- **Wrong SID**: masterkey derivation uses the user's SID. Get the SID wrong and the correct password still fails. Take it from the `Protect\<SID>\` folder name.
- **`-key` is not the password**: in step 2, `-key` is the **already-decrypted masterkey** (the `0x…` from step 1), not the user's password. This is the most common error.
- **Half-copied files**: if you grab the profile with `robocopy`/`mget` and skip the `Protect\` folder, you have the blobs but nothing to open them with. Always copy both pieces.

## Defense and detection

- **Don't store secrets you don't need**: disabling network credential storage via GPO (`Network access: Do not allow storage of passwords and credentials for network authentication`) reduces what sits in Credential Manager.
- **Protect the domain backup key**: it is a DA-level secret. If it leaks, the whole domain's DPAPI can be decrypted; its compromise warrants rotating it (a delicate operation, see Microsoft's documentation).
- **Watch file access**: bulk reads of `…\Microsoft\Protect\` and `…\Microsoft\Credentials\`, especially from backups or by mounting other users' profiles, are a sign of DPAPI harvesting.
- **LSASS and known tools**: the *online* path goes through mimikatz/SharpDPAPI touching LSASS; EDR rules for LSASS dumping cover that flank, though not the offline one.

## References

- Microsoft: [Windows Data Protection](https://learn.microsoft.com/en-us/previous-versions/ms995355(v=msdn.10)), the original DPAPI write-up.
- The Hacker Recipes: [DPAPI](https://www.thehacker.recipes/ad/movement/credentials/dumping/dpapi-protected-secrets).
- SpecterOps, Will Schroeder: [Operational Guidance for Offensive User DPAPI Abuse](https://posts.specterops.io/operational-guidance-for-offensive-user-dpapi-abuse-1fb7fac8b107).
- [SharpDPAPI](https://github.com/GhostPack/SharpDPAPI) and [impacket](https://github.com/fortra/impacket) (`dpapi.py`), the tools in the examples.
