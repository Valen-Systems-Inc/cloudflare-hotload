# Security Notes

Hot-loading is powerful. Treat it like a tiny package manager.

## Do

- Verify hashes before using downloaded files.
- Sign manifests if your threat model requires it.
- Use immutable versioned release paths.
- Keep migrations and installers as manual actions unless your host is built for safe automation.
- Keep rollback versions available.
- Store release evidence with app artifacts.

## Do Not

- Auto-run arbitrary downloaded scripts.
- Overwrite large mutable files behind a long CDN cache.
- Treat Cloudflare cache purge as your only rollback plan.
- Let plugins load without a host-level permission model.

## Recommended Next Layer

This first version verifies file integrity with SHA-256. For higher-trust distribution, add manifest signing:

```text
manifest.json
manifest.sig
public signing key pinned in the app
```

That protects the client even if the storage bucket or CDN path is misconfigured.
