# Upgrade a Loquat 0.3 vault

Use this guide only if Loquat reports **Legacy database**. New vaults are encrypted automatically. To transfer chats or memories between providers, use the [migration wizard](../README.md#migration-wizard).

## Protect the original

1. Pause new captures and let queued saves finish. Keep the same browser profile and extension until the queue drains. The browser uses a separate encryption key for pending records.
2. Quit all dashboards and stop any scheduled backups. On macOS, use `loquat schedule remove` if you installed the hourly job.
3. Copy the entire idle vault directory to protected storage. The default directory is `~/.loquat`. Keep this backup untouched. Older releases cannot read the converted database.

## Convert and verify

The following commands upgrade the default vault **in place**. Allow extra disk space. Loquat checks block hashes and rebuilds the index in one transaction. A conversion failure rolls back the transaction.

```sh
loquat encrypt
loquat verify
loquat recovery save ~/loquat-recovery.lq
```

For a Kiwi Relay archive, work on a separate private copy. Replace the path below with the directory containing the copied `vault.sqlite`. Use the same `--vault` option for subsequent restores and exports.

```sh
loquat --vault /path/to/copy encrypt
loquat --vault /path/to/copy verify
loquat --vault /path/to/copy recovery save ~/archive-recovery.lq
```

Stop if verification fails. Keep the recovery file, its passphrase and the database backup separate. Conversion leaves older backups, exports and original logs untouched.

## Resume backups

If you use Chrome, run `loquat browser install`, reload the updated extension in the same profile and refresh your provider tabs. Disable any older Kiwi Relay extension with the same ID once its queue is empty. Reinstall your schedule with `loquat schedule install` if needed. Run `loquat backup` and check `loquat status`.
