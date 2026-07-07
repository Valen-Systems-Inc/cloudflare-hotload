# Repository Guidelines

## Project Structure & Module Organization

The package is a dependency-free Node ESM CLI/library. `bin/cloudflare-hotload.js` is the executable wrapper and should stay tiny. Core logic lives in `src/`: `manifest.js` builds release manifests, `client.js` downloads and verifies assets, `cloudflare.js` prints setup guidance, and `cli.js` wires commands. `schema/hotload-manifest.schema.json` documents the public manifest contract. `examples/preloaded-software/` contains release fixtures that should remain safe placeholder content, and `examples/node-consumer/` demonstrates applying a manifest.

## Build, Test, and Development Commands

- `npm test` runs the Node test suite with `node --test`.
- `npm run check` syntax-checks the CLI and source files, then runs tests.
- `node bin/cloudflare-hotload.js help` checks the CLI locally.
- `node bin/cloudflare-hotload.js manifest examples/preloaded-software/v1.0.0 --base-url file://$PWD/examples/preloaded-software/v1.0.0 --version v1.0.0 --out examples/preloaded-software/v1.0.0/manifest.json` regenerates the local example manifest.

## Coding Style & Naming Conventions

Use plain Node APIs and ESM imports. Keep CLI parsing dependency-free unless a real product need outweighs the simplicity. Prefer explicit function names such as `createManifest`, `inferKind`, and `downloadAsset`. Manifest fields use lower camel case except `sha256`, which mirrors the checksum name users expect.

## Testing Guidelines

Tests live in `test/*.test.js` and use `node:test` with `node:assert/strict`. Cover manifest generation, kind inference, checksum verification, and local file application before changing the public manifest shape.

## Commit & Pull Request Guidelines

This repo starts without history, so use terse imperative commits. PRs should describe changed commands, manifest compatibility impact, and the validation run, usually `npm run check`.
