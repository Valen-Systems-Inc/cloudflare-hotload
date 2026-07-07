import path from "node:path";
import { fileURLToPath } from "node:url";
import { HotloadClient, createManifest } from "../../src/index.js";
import { fileUrlFor } from "../../src/fs.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");
const releaseDir = path.join(repoRoot, "examples/preloaded-software/v1.0.0");
const installDir = path.join(here, ".hotload");

const manifest = await createManifest({
  releaseDir,
  baseUrl: fileUrlFor(releaseDir),
  name: "preloaded-everything",
  version: "v1.0.0"
});

const client = new HotloadClient({ installDir });
const result = await client.apply(manifest);

console.log(`Applied ${result.state.appliedVersion}`);
console.log(`Downloaded ${result.toDownload.length} changed asset(s)`);
console.log(`Installed into ${installDir}`);
