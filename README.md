# Cloudflare Hotload

Cloudflare Hotload is a tiny open source framework for shipping updates through a Cloudflare domain.

Stupid simple version:

1. Put release files in an R2 bucket.
2. Put Cloudflare CDN in front of it with a custom domain.
3. Cache release files forever.
4. Keep one small `manifest.json` fresh.
5. Apps fetch the manifest, download changed files, verify SHA-256, then decide how to use them.

That works for frontend bundles, WASM, plugins, configs, model files, VM images, runtime artifacts, migrations, binaries, signed app releases, and anything else that can be fetched over HTTP.

## Install

```bash
npm install github:Valen-Systems-Inc/cloudflare-hotload
```

Or run the CLI from a clone:

```bash
node bin/cloudflare-hotload.js help
```

## The Whole Trick

```text
https://updates.example.com/releases/v1.0.0/manifest.json
https://updates.example.com/releases/v1.0.0/frontend/app.js
https://updates.example.com/releases/v1.0.0/plugins/customer.plugin.js
https://updates.example.com/releases/v1.0.0/apps/MyApp.dmg
```

The manifest is the switch. The release files are immutable.

```bash
hotload manifest ./release \
  --base-url https://updates.example.com/releases/v1.0.0 \
  --version v1.0.0 \
  --out ./release/manifest.json
```

Then a program applies it:

```bash
hotload apply https://updates.example.com/releases/v1.0.0/manifest.json
```

Or from JavaScript:

```js
import { HotloadClient } from "@valen-systems/cloudflare-hotload";

const hotload = new HotloadClient({ installDir: ".hotload" });
const result = await hotload.apply("https://updates.example.com/releases/v1.0.0/manifest.json");

console.log(result.state.appliedVersion);
```

## What It Does

- Builds a manifest with URLs, kinds, byte sizes, content types, cache hints, and SHA-256 hashes.
- Downloads only changed files.
- Verifies every file before writing it.
- Keeps local state so repeat runs are cheap.
- Leaves dangerous actions, like running migrations or installing apps, to your program.
- Includes preloaded example software covering frontends, plugins, WASM-shaped assets, configs, models, migrations, VM images, binaries, runtime files, and signed/notarized app release metadata.

## What It Does Not Do

It does not magically make software reload safely. Your app still needs a reload boundary:

- frontend: refresh or swap bundles
- plugin host: unload/load plugin
- WASM host: instantiate new module
- config: reload settings
- DB: run migration with locks and rollback plan
- VM: stop, replace image, boot
- macOS app: verify signature/notarization, then install

Cloudflare is the delivery plane. Your software owns the safety decision.

## Cloudflare Setup

Print the short version:

```bash
hotload cloudflare --domain updates.example.com --bucket my-hotload-releases --release v1.0.0
```

Recommended cache rules:

- `manifest.json`: `public, max-age=30, must-revalidate`
- release files: `public, max-age=31536000, immutable`

If you overwrite a manifest URL, purge that exact URL in Cloudflare. Better yet, publish new versioned folders and move channels by changing which manifest your clients poll.

Cloudflare docs worth reading:

- [Cloudflare as reverse proxy](https://developers.cloudflare.com/fundamentals/concepts/how-cloudflare-works/)
- [Cloudflare Cache](https://developers.cloudflare.com/cache/get-started/)
- [R2 public buckets and custom domains](https://developers.cloudflare.com/r2/buckets/public-buckets/)
- [Purge Cache](https://developers.cloudflare.com/cache/how-to/purge-cache/)

## Local Demo

Generate a local manifest if you want to inspect one:

```bash
npm run example:manifest
```

Apply the preloaded release locally:

```bash
node examples/node-consumer/apply-local-release.js
```

## License

MIT
