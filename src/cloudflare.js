export function cloudflareChecklist({
  bucket = "my-hotload-releases",
  domain = "updates.example.com",
  release = "v1.0.0"
} = {}) {
  return [
    "Cloudflare Hotload, stupid simple:",
    "",
    "1. Put every release in its own immutable folder.",
    `   releases/${release}/frontend/app.js`,
    `   releases/${release}/plugins/example.plugin.js`,
    `   releases/${release}/apps/Example.dmg`,
    "",
    "2. Generate one manifest that points at those files.",
    `   hotload manifest releases/${release} --base-url https://${domain}/releases/${release} --version ${release} --out releases/${release}/manifest.json`,
    "",
    "3. Upload the release folder to R2.",
    `   wrangler r2 bucket create ${bucket}`,
    `   wrangler r2 object put ${bucket}/releases/${release}/manifest.json --file releases/${release}/manifest.json`,
    `   wrangler r2 object put ${bucket}/releases/${release}/frontend/app.js --file releases/${release}/frontend/app.js`,
    "",
    "4. Connect an R2 custom domain.",
    `   https://${domain} -> R2 bucket ${bucket}`,
    "",
    "5. Cache it like this.",
    "   manifest.json: short TTL, for example public, max-age=30, must-revalidate",
    "   release files: long TTL, for example public, max-age=31536000, immutable",
    "",
    "6. To ship a new version, upload a new release folder and point your app at the new manifest.",
    "   If you overwrite a manifest URL, purge that one URL in Cloudflare.",
    "",
    "That is the whole trick: immutable files, tiny mutable manifest, hash verification on the client."
  ].join("\n");
}
