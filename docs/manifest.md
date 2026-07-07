# Manifest Format

The manifest is the whole control plane.

It answers four questions:

1. What version is this?
2. What files belong to it?
3. Where do I download them?
4. What hash must each file have before I trust it?

Small example:

```json
{
  "manifestVersion": 1,
  "name": "my-app",
  "channel": "stable",
  "version": "v1.0.0",
  "createdAt": "2026-07-07T00:00:00.000Z",
  "assets": [
    {
      "id": "plugins/hello.plugin.js",
      "kind": "plugin",
      "path": "plugins/hello.plugin.js",
      "url": "https://updates.example.com/releases/v1.0.0/plugins/hello.plugin.js",
      "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
      "bytes": 1234,
      "apply": {
        "mode": "download",
        "target": "plugins/hello.plugin.js"
      }
    }
  ]
}
```

## Asset Kinds

- `frontend`: JS, CSS, HTML, static UI assets
- `wasm`: WebAssembly modules and companions
- `plugin`: runtime-loaded extensions
- `config`: settings and feature switches
- `model`: AI/ML model files
- `vm-image`: images for virtual machines or sandboxes
- `runtime`: runtime policies, engine assets, interpreter pieces
- `migration`: database or storage migrations
- `binary`: command-line tools or native executables
- `app-release`: packaged desktop/mobile app artifacts
- `other`: anything else

## Apply Modes

`download` means the client can safely download and store the file.

`manual` means the client downloads and verifies it, but your program must decide when to use it. Migrations and app installers default to manual because automatic execution would be reckless.

`replace` and `command` are reserved for hosts that intentionally opt into more powerful behavior.
