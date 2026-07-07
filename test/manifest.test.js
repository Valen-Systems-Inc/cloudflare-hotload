import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createManifest, inferKind } from "../src/index.js";

test("inferKind classifies the supported release shapes", () => {
  assert.equal(inferKind("frontend/app.js"), "frontend");
  assert.equal(inferKind("wasm/engine.wasm"), "wasm");
  assert.equal(inferKind("plugins/hello.plugin.js"), "plugin");
  assert.equal(inferKind("config/settings.json"), "config");
  assert.equal(inferKind("models/tiny-model.json"), "model");
  assert.equal(inferKind("vm-images/appliance.qcow2"), "vm-image");
  assert.equal(inferKind("runtime/policy.json"), "runtime");
  assert.equal(inferKind("migrations/001.sql"), "migration");
  assert.equal(inferKind("binaries/tool.exe"), "binary");
  assert.equal(inferKind("app-release/MyApp.dmg"), "app-release");
});

test("createManifest records file metadata and hashes", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "hotload-manifest-"));
  await writeFile(path.join(dir, "settings.json"), "{\"ok\":true}\n", "utf8");

  const manifest = await createManifest({
    releaseDir: dir,
    baseUrl: "https://updates.example.com/releases/v1",
    version: "v1",
    name: "test-release"
  });

  assert.equal(manifest.manifestVersion, 1);
  assert.equal(manifest.name, "test-release");
  assert.equal(manifest.assets.length, 1);
  assert.equal(manifest.assets[0].id, "settings.json");
  assert.equal(manifest.assets[0].kind, "config");
  assert.match(manifest.assets[0].sha256, /^[a-f0-9]{64}$/);
  assert.equal(manifest.assets[0].url, "https://updates.example.com/releases/v1/settings.json");
});
