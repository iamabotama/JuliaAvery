# How deploys work

This repo (`iamabotama/JuliaAvery`) holds the site's source. `iamabotama/JuliaAvery.com` holds only the built output, and GitHub Pages serves it at https://juliaavery.com.

Every push to `main` here runs `.github/workflows/deploy.yml`, which:

1. Builds the site. If there is a `package.json`, it runs `npm ci` (or `npm install`) and `npm run build`, then takes the first of `dist/`, `build/`, `out/` or `public/` that has an `index.html`. With no `package.json`, it publishes the repo as-is, minus `.github/`, `docs/`, `tools/`, `README` and `.gitignore`. It first checks that `data/site.json` is valid JSON, so a typo there stops the deploy instead of breaking the live site.
2a. Copies `docs/site-repo-README.md` in as the site repo's `README.md`.
2. Adds `CNAME` (juliaavery.com) and `.nojekyll` if missing.
3. Replaces the contents of `JuliaAvery.com` on `main` with the build and pushes. If nothing changed, it skips the commit.

You can also run it by hand: Actions tab → "Build and deploy to JuliaAvery.com" → Run workflow.

## One-time setup

1. **Token.** Create a fine-grained personal access token (GitHub → Settings → Developer settings → Fine-grained tokens). Resource owner: `iamabotama`. Repository access: only `JuliaAvery.com`. Permissions: Contents → Read and write. Pick an expiry and set a reminder to rotate it.
2. **Secret.** In this repo: Settings → Secrets and variables → Actions → New repository secret. Name `DEPLOY_TOKEN`, value the token.
3. **Pages.** In `JuliaAvery.com`: Settings → Pages → Source "Deploy from a branch", branch `main`, folder `/ (root)`. Custom domain `juliaavery.com`, then tick Enforce HTTPS once the certificate is issued.
4. **DNS at IONOS.** See [site-repo-README.md](site-repo-README.md#dns-settings-ionos). The workflow copies that file into JuliaAvery.com as its README, so the DNS settings live with the published site too.

## Settings to change

The top of `deploy.yml` has `SITE_REPO`, `SITE_BRANCH` and `SITE_DOMAIN`. Change them there if the target repo, branch or domain ever changes.
