import { cp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ensureDir,
  readJson,
  sha256Buffer,
  urlOrPathToFilePath,
  writeJson
} from "./fs.js";

export class HotloadClient {
  constructor({
    installDir = ".hotload",
    stateFile = path.join(installDir, "state.json"),
    fetchImpl = globalThis.fetch,
    logger = console
  } = {}) {
    this.installDir = installDir;
    this.stateFile = stateFile;
    this.fetch = fetchImpl;
    this.logger = logger;
  }

  async readManifest(manifestUrlOrPath) {
    const filePath = urlOrPathToFilePath(manifestUrlOrPath);
    if (filePath) return readJson(filePath);

    if (!this.fetch) {
      throw new Error("No fetch implementation is available for HTTP manifests");
    }

    const response = await this.fetch(manifestUrlOrPath, {
      headers: {
        accept: "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`Manifest request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async readState() {
    try {
      return await readJson(this.stateFile);
    } catch (error) {
      if (error.code === "ENOENT") {
        return {
          appliedVersion: null,
          assets: {}
        };
      }
      throw error;
    }
  }

  async plan(manifestUrlOrObject) {
    const manifest =
      typeof manifestUrlOrObject === "string"
        ? await this.readManifest(manifestUrlOrObject)
        : manifestUrlOrObject;
    const state = await this.readState();
    const toDownload = [];
    const current = [];

    for (const asset of manifest.assets ?? []) {
      if (state.assets?.[asset.id]?.sha256 === asset.sha256) {
        current.push(asset);
      } else {
        toDownload.push(asset);
      }
    }

    return {
      manifest,
      current,
      toDownload,
      nextVersion: manifest.version,
      currentVersion: state.appliedVersion
    };
  }

  async apply(manifestUrlOrObject, { dryRun = false } = {}) {
    const plan = await this.plan(manifestUrlOrObject);
    const releaseDir = path.join(this.installDir, "releases", plan.manifest.version);

    if (dryRun) return plan;

    await ensureDir(releaseDir);
    const appliedAssets = {};

    for (const asset of plan.current) {
      appliedAssets[asset.id] = {
        sha256: asset.sha256,
        path: path.join(releaseDir, asset.path),
        kind: asset.kind
      };
    }

    for (const asset of plan.toDownload) {
      const targetPath = path.join(releaseDir, asset.path);
      const bytes = await this.downloadAsset(asset);
      const actualHash = await sha256Buffer(bytes);
      if (actualHash !== asset.sha256) {
        throw new Error(`Hash mismatch for ${asset.id}: expected ${asset.sha256}, got ${actualHash}`);
      }
      await ensureDir(path.dirname(targetPath));
      await writeFile(targetPath, bytes);
      appliedAssets[asset.id] = {
        sha256: asset.sha256,
        path: targetPath,
        kind: asset.kind
      };
      this.logger?.log?.(`downloaded ${asset.id}`);
    }

    const state = {
      appliedVersion: plan.manifest.version,
      appliedAt: new Date().toISOString(),
      manifest: {
        name: plan.manifest.name,
        channel: plan.manifest.channel,
        version: plan.manifest.version
      },
      assets: appliedAssets
    };

    await writeJson(this.stateFile, state);
    return {
      ...plan,
      state
    };
  }

  async downloadAsset(asset) {
    const filePath = urlOrPathToFilePath(asset.url);
    if (filePath) return readFile(filePath);

    if (!this.fetch) {
      throw new Error(`No fetch implementation is available for ${asset.url}`);
    }

    const response = await this.fetch(asset.url);
    if (!response.ok) {
      throw new Error(`Asset request failed for ${asset.id}: ${response.status} ${response.statusText}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  async installPreloadedRelease(sourceDir, version) {
    if (!version) throw new Error("version is required");
    const targetDir = path.join(this.installDir, "releases", version);
    await ensureDir(path.dirname(targetDir));
    await cp(sourceDir, targetDir, { recursive: true });
    return targetDir;
  }
}
