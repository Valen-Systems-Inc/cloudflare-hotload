import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { HotloadClient, createManifest } from "../src/index.js";
import { fileUrlFor, writeJson } from "../src/fs.js";

test("HotloadClient applies a local manifest and verifies downloaded files", async () => {
  const releaseDir = await mkdtemp(path.join(os.tmpdir(), "hotload-release-"));
  const installDir = await mkdtemp(path.join(os.tmpdir(), "hotload-install-"));
  await writeFile(path.join(releaseDir, "plugins.example.plugin.js"), "export default 1;\n", "utf8");

  const manifest = await createManifest({
    releaseDir,
    baseUrl: fileUrlFor(releaseDir),
    version: "v1.0.0",
    name: "local-test"
  });

  const manifestPath = path.join(releaseDir, "manifest.json");
  await writeJson(manifestPath, manifest);

  const client = new HotloadClient({ installDir, logger: null });
  const result = await client.apply(manifestPath);

  assert.equal(result.state.appliedVersion, "v1.0.0");
  assert.equal(result.toDownload.length, 1);

  const installed = await readFile(
    path.join(installDir, "releases/v1.0.0/plugins.example.plugin.js"),
    "utf8"
  );
  assert.equal(installed, "export default 1;\n");

  const secondRun = await client.apply(manifestPath);
  assert.equal(secondRun.toDownload.length, 0);
  assert.equal(secondRun.current.length, 1);
});

test("HotloadClient refuses a file with a bad hash", async () => {
  const releaseDir = await mkdtemp(path.join(os.tmpdir(), "hotload-release-"));
  const installDir = await mkdtemp(path.join(os.tmpdir(), "hotload-install-"));
  await writeFile(path.join(releaseDir, "config.json"), "{\"ok\":true}\n", "utf8");

  const manifest = await createManifest({
    releaseDir,
    baseUrl: fileUrlFor(releaseDir),
    version: "v1.0.0",
    name: "bad-hash-test"
  });
  manifest.assets[0].sha256 = "0".repeat(64);

  const client = new HotloadClient({ installDir, logger: null });
  await assert.rejects(
    () => client.apply(manifest),
    /Hash mismatch/
  );
});
