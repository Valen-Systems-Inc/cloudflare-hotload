# Cloudflare Setup

This tool uses Cloudflare as a very fast file shelf.

The mental model:

```text
your app -> manifest.json -> files listed in manifest
Cloudflare -> makes those files fast everywhere
R2 -> stores the files
```

## One-Bucket Setup

1. Create an R2 bucket.

```bash
wrangler r2 bucket create my-hotload-releases
```

2. Connect a custom domain to the bucket in Cloudflare R2.

Example:

```text
updates.example.com
```

3. Upload releases into versioned folders.

```text
releases/v1.0.0/manifest.json
releases/v1.0.0/frontend/app.js
releases/v1.0.0/plugins/hello.plugin.js
releases/v1.0.0/app-release/MyApp.dmg
```

4. Cache release files for a long time.

```http
Cache-Control: public, max-age=31536000, immutable
```

5. Cache manifests for a short time.

```http
Cache-Control: public, max-age=30, must-revalidate
```

## Why This Works

Release files do not change. That makes them safe to cache hard.

Manifests are tiny. That makes them cheap to refresh or purge.

The app verifies every downloaded file by SHA-256 before using it. That means a bad CDN response, bad upload, or accidental overwrite gets caught before the software trusts it.

## Safe Release Pattern

Do this:

```text
releases/v1.0.0/...
releases/v1.0.1/...
releases/v1.0.2/...
```

Avoid this for big files:

```text
latest/app.js
latest/model.gguf
latest/MyApp.dmg
```

If you need a `latest` URL, make `latest.json` a manifest pointer, not a mutable giant artifact.

## Cloudflare Docs

- Cloudflare reverse proxy: https://developers.cloudflare.com/fundamentals/concepts/how-cloudflare-works/
- Cloudflare Cache: https://developers.cloudflare.com/cache/get-started/
- R2 public buckets and custom domains: https://developers.cloudflare.com/r2/buckets/public-buckets/
- Cache purge: https://developers.cloudflare.com/cache/how-to/purge-cache/
