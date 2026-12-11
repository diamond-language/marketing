# d6 2.3.0 site deployment

Published at [rolld6.codes](https://rolld6.codes/) on 2026-12-11 UTC.

The [release workflow](https://github.com/diamond-language/d6/actions/runs/48839675628),
re-dispatched for the tag after the first run's Open VSX step blocked publishing (d6 #770),
built the browser runtime and the curated docs from `b6d2a167` (main after #769). The
homepage and browser assets were deployed from marketing commit `0f92856`. The live
homepage reported 2.3.0, all ten package downloads returned HTTP 200, and the served
WebAssembly SHA-256 matched
`9364b8dd8869bba12148c87ecdd7e662415145917c266269a8a6313df50cd1e3`.

The preceding site is at `/root/d6-2.3.0-rollback.4pKIsIDi/original-site`.
