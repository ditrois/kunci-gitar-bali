# Security and public source

This is an offline-first reader, not a hosted account service. AsyncStorage and
exported JSON backups are not encrypted vaults; do not store passwords, tokens
or sensitive personal records in charts. Sharing a backup explicitly sends its
contents to the destination you choose.

Only import backups from trusted sources. Imports are bounded and restricted
to known catalogue entries. Do not commit real personal backups or licensed
lyrics/recordings. Catalogue entries contain metadata and source links only;
test screenshots show an original synthetic exercise. The MIT source license
does not grant rights to the referenced songs or the external websites.

Report sensitive vulnerabilities privately to the repository owner via GitHub
private vulnerability reporting when available, not in a public issue. Keep
tokens and private recordings out of issue/PR attachments.

CI uses read-only tokens, pinned actions and standard GitHub-hosted Ubuntu
runners. Never run public PRs on organization self-hosted runners or disable
tests/audits to make a check green. Run `npm ci`, `npm audit`, lint, typecheck,
logic tests, production export and browser E2E before a release.

SDK 58 replaces the older vulnerable router dependency chain. The narrowly
scoped `@expo/fingerprint` minimatch override uses a patched version; the build
and Expo Doctor checks verify compatibility. Do not use `npm audit fix --force`
to downgrade Expo or ignore advisories. `npm audit` remains a required CI step.

Publishing this repository does not constitute native device QA, signed builds,
TestFlight, App Store submission or permission to bundle third-party song text.
Native release gates remain documented in docs/VALIDATION.md. Existing commit
history is preserved; maintenance commits use the owner's GitHub noreply email.
