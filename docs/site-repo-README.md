# juliaavery.com — published site

**Do not edit this repo by hand.** It holds only the built site. Every push to `main` in [`iamabotama/JuliaAvery`](https://github.com/iamabotama/JuliaAvery) rebuilds the site and replaces everything here. Make changes in that repo instead.

GitHub Pages serves this repo's `main` branch (root folder) at https://juliaavery.com. The `CNAME` file holds the custom domain.

## DNS settings (IONOS)

Set these in IONOS → Domains & SSL → juliaavery.com → DNS. Remove any existing A, AAAA or CNAME records for `@` and `www` first (including IONOS's default parking records).

| Type  | Host / Name | Value                  |
|-------|-------------|------------------------|
| A     | @           | 185.199.108.153        |
| A     | @           | 185.199.109.153        |
| A     | @           | 185.199.110.153        |
| A     | @           | 185.199.111.153        |
| AAAA  | @           | 2606:50c0:8000::153    |
| AAAA  | @           | 2606:50c0:8001::153    |
| AAAA  | @           | 2606:50c0:8002::153    |
| AAAA  | @           | 2606:50c0:8003::153    |
| CNAME | www         | iamabotama.github.io   |

The AAAA (IPv6) records are optional but recommended. Use a TTL of 1 hour or less while going live.

## Going live checklist

1. In this repo: Settings → Pages → Source "Deploy from a branch", branch `main`, folder `/ (root)`.
2. Custom domain: `juliaavery.com` (matches `CNAME`).
3. Add the DNS records above at IONOS. Changes can take up to 24 hours to spread, usually much less.
4. Once Pages shows the DNS check passed and the certificate is issued, tick **Enforce HTTPS**.
5. Recommended: verify the domain for the `iamabotama` account (GitHub → Settings → Pages → Add a domain), which adds one TXT record at IONOS and stops anyone else claiming the domain on GitHub Pages.

Check it with `dig juliaavery.com +noall +answer` and `dig www.juliaavery.com +noall +answer`.

Source: GitHub Docs, [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
