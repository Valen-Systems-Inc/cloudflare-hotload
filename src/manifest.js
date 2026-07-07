import { stat } from "node:fs/promises";
import path from "node:path";
import {
  joinUrl,
  sha256File,
  toPosixPath,
  walkFiles
} from "./fs.js";

const MANIFEST_SCHEMA =
  "https://raw.githubusercontent.com/Valen-Systems-Inc/cloudflare-hotload/main/schema/hotload-manifest.schema.json";

export const KNOWN_KINDS = [
  "frontend",
  "wasm",
  "plugin",
  "config",
  "model",
  "vm-image",
  "runtime",
  "migration",
  "binary",
  "app-release",
  "other"
];

export function inferKind(relativePath) {
  const lower = relativePath.toLowerCase();
  if (lower.includes("frontend/") || lower.endsWith(".css") || lower.endsWith(".html")) return "frontend";
  if (lower.endsWith(".wasm") || lower.includes("wasm/")) return "wasm";
  if (lower.includes("plugin") || lower.endsWith(".plugin.js")) return "plugin";
  if (lower.includes("app-release") || lower.endsWith(".dmg") || lower.endsWith(".pkg") || lower.endsWith(".app.zip")) return "app-release";
  if (lower.includes("model") || lower.endsWith(".onnx") || lower.endsWith(".gguf") || lower.endsWith(".safetensors")) return "model";
  if (lower.includes("vm-image") || lower.endsWith(".qcow2") || lower.endsWith(".vmdk") || lower.endsWith(".img")) return "vm-image";
  if (lower.includes("runtime/")) return "runtime";
  if (lower.includes("migration") || lower.endsWith(".sql")) return "migration";
  if (lower.includes("config/") || lower.endsWith(".json") || lower.endsWith(".toml") || lower.endsWith(".yaml") || lower.endsWith(".yml")) return "config";
  if (lower.includes("bin/") || lower.includes("binary") || lower.endsWith(".exe")) return "binary";
  return "other";
}

export function inferContentType(relativePath) {
  const ext = path.extname(relativePath).toLowerCase();
  const known = {
    ".css": "text/css; charset=utf-8",
    ".dmg": "application/x-apple-diskimage",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".onnx": "application/octet-stream",
    ".pkg": "application/octet-stream",
    ".sql": "application/sql; charset=utf-8",
    ".toml": "application/toml; charset=utf-8",
    ".wasm": "application/wasm",
    ".yaml": "application/yaml; charset=utf-8",
    ".yml": "application/yaml; charset=utf-8",
    ".zip": "application/zip"
  };
  return known[ext] ?? "application/octet-stream";
}

export function inferCacheControl(relativePath) {
  const lower = relativePath.toLowerCase();
  if (lower.endsWith("manifest.json")) {
    return "public, max-age=30, must-revalidate";
  }
  return "public, max-age=31536000, immutable";
}

export async function createManifest({
  releaseDir,
  baseUrl,
  name = "cloudflare-hotload-release",
  version,
  channel = "stable",
  notes = {}
}) {
  if (!releaseDir) throw new Error("releaseDir is required");
  if (!baseUrl) throw new Error("baseUrl is required");
  if (!version) throw new Error("version is required");

  const files = await walkFiles(releaseDir);
  const assets = [];

  for (const filePath of files) {
    const relativePath = toPosixPath(path.relative(releaseDir, filePath));
    if (relativePath === "manifest.json") continue;
    const fileStat = await stat(filePath);
    const kind = inferKind(relativePath);
    assets.push({
      id: relativePath,
      kind,
      path: relativePath,
      url: joinUrl(baseUrl, relativePath),
      sha256: await sha256File(filePath),
      bytes: fileStat.size,
      contentType: inferContentType(relativePath),
      cacheControl: inferCacheControl(relativePath),
      apply: defaultApplyFor(kind, relativePath)
    });
  }

  return {
    $schema: MANIFEST_SCHEMA,
    manifestVersion: 1,
    name,
    channel,
    version,
    createdAt: new Date().toISOString(),
    baseUrl,
    rollout: {
      strategy: "all"
    },
    assets,
    notes
  };
}

export function defaultApplyFor(kind, relativePath) {
  if (kind === "migration") {
    return {
      mode: "manual",
      target: relativePath,
      warning: "Migrations are delivered and verified, but your app must decide when to run them."
    };
  }
  if (kind === "app-release") {
    return {
      mode: "manual",
      target: relativePath,
      warning: "Signed and notarized apps are delivered as release artifacts. Validate trust locally before installing."
    };
  }
  return {
    mode: "download",
    target: relativePath
  };
}
