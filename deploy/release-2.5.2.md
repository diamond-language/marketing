# d6 2.5.2 site deployment

Published [rolld6.codes](https://rolld6.codes/) on 2026-12-21 UTC from
marketing commit `5ab12b3` and [release run 50727101281](https://github.com/diamond-language/d6/actions/runs/50727101281)
for d6 `c7754129`, with `packaging/publish_site_release.sh deploy`. The live
homepage and Getting Started guide reported 2.5.2. All ten package links
returned HTTP 200. The browser loader was unchanged; the WebAssembly matched
the release artifact, SHA-256
`c06afd24d002af56d022c9e03741303e134c8a33c0f327944cd5baf21dad9b72`.

The homepage and WebAssembly first went out by a plain rsync a few minutes
earlier, which left the docs on 2.5.1 until the script ran. The complete
2.5.1 site is at `/root/d6-2.5.2-rollback.ZJ0fUCwy/original-site`. The
script's own backup, `/root/d6-2.5.2-rollback.JCJvQmjX/original-site`, holds
that in-between state.
