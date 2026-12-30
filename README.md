# Echo Frontier — game site

Public site of **Echo Frontier** (Эхо-Рубеж), a sci-fi tower defense: <https://insoman4ik.github.io/>

- `/play/` — the browser version
- `/press/` — press kit
- `/privacy.html` — privacy policy

© 2026 Exmion company LLC-FZ · support@exmion.com

## Closed preview

The owner requested access-code protection on 30 December 2026. The public `/play/` route must use the protected server endpoint and keep the plaintext game executable out of the deployed tree until the owner explicitly reopens access. The previous site commit `6d2ff9b` is a rollback reference, not a release approval. The preview service retains the original build, with server-side verification and attempt limits. The previous public service worker is replaced to drop its offline cache on reconnect.

Coordinate site updates with the shared project deploy-lock. When the Mac coordination surface cannot be reached, the site's `deploy-lock` branch records the remote lease in `.deploy-lock.json`; verify it before a deployment, acquire it with an expected-head update and release after verifying the live site. Do not overwrite an active lease. Use an expected-head update for `main`.
