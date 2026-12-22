# Vault Crypto, Session Guards & CAS
> Client-side AES-GCM encryption, epoch/fetch guards, and updated_at conflict detection

Entry: `src/hooks/useAccounts.js:useAccounts()` (L192-240)
Flow: `vault_config` -> passphrase/recovery key + PBKDF2 derive KEK -> unwrap DEK in refs (`keyRef`, `rawDekRef`) -> decrypt `accounts.encrypted_payload` in memory

Session & race safety:
- `sessionRef` + `fetchRef` (`isCurrent()`) cancel stale async decrypt/fetch commits after lock, sign-out, or user switch (`src/hooks/useAccounts.js` L206-232)
- Failed item decryptions are isolated via `Promise.allSettled` and never auto-modified (`src/hooks/useAccounts.js` L228-237)
- Optimistic concurrency: updates/deletes compare `updated_at`; zero-row update signals conflict (no silent overwrite) (`docs/ARCHITECTURE.md` L192)

Crypto design & UI details: `docs/DESIGN_ACCOUNT_VAULT.md`, `src/utils/vaultCrypto.js`

Updated: 2026-12-17
