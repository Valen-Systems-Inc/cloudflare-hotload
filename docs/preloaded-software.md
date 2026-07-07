# Preloaded Software

The example release in `examples/preloaded-software/v1.0.0` is intentionally tiny, but it covers the main shapes this framework is meant to carry:

- frontend bundle
- config
- plugin
- WASM-shaped module placeholder
- model file
- database migration
- runtime policy
- binary/script
- VM image placeholder
- app release artifact with signed/notarized evidence metadata

It is not trying to be production software. It is a starter kit for seeing how one manifest can describe many kinds of releasable things.

Run it locally:

```bash
npm run example:manifest
node examples/node-consumer/apply-local-release.js
```

The consumer downloads the release into:

```text
examples/node-consumer/.hotload/releases/v1.0.0/
```

## App Release Metadata

For packaged apps, put the distributable artifact and evidence next to each other:

```text
app-release/MyApp-1.0.0.dmg
app-release/release-evidence.json
```

The evidence file can record:

- signing identity
- Team ID
- bundle identifier
- notarization status
- stapling status
- local verification commands
- release notes

The framework delivers and verifies those files. Your installer still has to run platform trust checks such as `codesign`, `spctl`, or your internal release policy before installing.
