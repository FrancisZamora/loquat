# Encryption and recovery

Loquat encrypts compressed data blocks and snapshot manifests with AES-256-GCM. File paths are inside those manifests. An independent key derived with HKDF protects the deduplication index. Loquat still exposes database size, repeated blocks, timestamps, scan statistics and checkpoint counts. It does not detect deletion or rollback of the entire database.

On Windows, Loquat uses DPAPI to protect the vault key under your Windows account in `%LOCALAPPDATA%\Loquat\keys`. The default vault is `%USERPROFILE%\.loquat`. On macOS each vault gets a random key in the login Keychain. On Linux the key is a private file in `~/.config/loquat/keys`. Setting `LOQUAT_KEY_DIR` explicitly selects a separate key file directory. Windows still uses DPAPI with this override. Use that override consistently across all processes or leave it unset. Never store keys with the archive. These protections cannot stop a process with access to the unlocked user's key or a compromised browser profile.

**Save a recovery key before relying on your vault.** The key alone cannot restore conversations. Keep a copy of the idle vault.sqlite as well. Recovery files and portable memory bundles use separate passphrases, scrypt (N=131072, r=8, p=1), fresh salts and AES-256-GCM. Use long unique passphrases and store them separately. A forgotten passphrase cannot be reset without access to the original key or vault.

```sh
loquat recovery save ~/loquat-recovery.lq
# On the new computer, first copy the idle vault.sqlite to ~/.loquat/
loquat recovery load ~/loquat-recovery.lq
loquat verify
```

Recovery checks the vault identity and key before installation. It refuses to replace an existing key. The CLI never asks for a passphrase in a command argument.

Encryption does not erase earlier disk snapshots, logs, old database copies, original agent logs, inbox files or previously exported text. Keep full-disk encryption enabled. Restores, ordinary exports and provider handoff files are **plaintext**. Protect them accordingly.
