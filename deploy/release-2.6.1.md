# d6 2.6.1 site deployment

Published [rolld6.codes](https://rolld6.codes/) on 2026-12-27 UTC from
marketing commit `f522db6` (#91) and [release run 52092890789](https://github.com/diamond-language/d6/actions/runs/52092890789)
for d6 `e96504b1f`, with `packaging/publish_site_release.sh deploy`. The live
homepage reported 2.6.1. All ten package links returned HTTP 200. The live
WebAssembly matched the release artifact, SHA-256
`a9048c166697c06ed48ed198a070cbbe1a4cce2d02ca73fc96b91deedca20cf0`.

The previous site is at `/root/d6-2.6.1-rollback.lhqy5anI/original-site`.

## Homepage and docs refresh

Deployed on 2026-12-27 UTC: the homepage from `a34a659` (#92), and the docs from d6's `site-2.6.1` branch at
`fcfee83e` with `packaging/publish_site_release.sh deploy`. The browser runtime is unchanged. All ten package
links returned HTTP 200. The site before the docs refresh is at `/root/d6-2.6.1-rollback.vTqwkdMI/original-site`,
and the earlier homepage at `/root/rolld6-homepage-20261227/index.html`.
