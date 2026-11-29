# d6 1.8.0 site deployment

Published at [rolld6.codes](https://rolld6.codes/) on 2026-11-29 UTC.

The [tagged release workflow](https://github.com/diamond-language/d6/actions/runs/46289237696)
built the browser runtime and the docs from `abde27dd67ad3d2e3535c99be763a6515b3e9530`
(tag `v1.8.0`); its `SHA256SUMS` verified. The homepage and browser assets were
deployed from marketing commit `b355523` (PR #61). The live homepage reported
1.8.0, all six package downloads returned HTTP 200, and the served
WebAssembly SHA-256 matched `a2da83718d6eba2e36a31bc518c5f4fa80bc1a319b78fae7ced8ee782a0b53fb`
with `Content-Type: application/wasm`. dilang.tech still redirects to rolld6.codes.

The docs came from the same workflow's `docs.tar.gz`. They add the 1.8.0 notes,
the heimdall and resend cut pages, and the restructured collections, types and
errors, and functions references. A dry run after the deployment showed no
differences between the live and staged files.

The preceding 1.7.0 site is at `/root/d6-1.8.0-rollback.fEt7fSPk/original-site`,
and its docs at `/root/d6-1.8.0-docs-rollback.kGWqeUEx/original-docs`.
