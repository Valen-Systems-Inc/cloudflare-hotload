import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

export async function writeJson(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}

export async function sha256File(filePath) {
  const hash = createHash("sha256");
  await new Promise((resolve, reject) => {
    createReadStream(filePath)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", resolve);
  });
  return hash.digest("hex");
}

export async function sha256Buffer(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

export async function walkFiles(rootDir) {
  const output = [];

  async function visit(currentDir) {
    const entries = await readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === ".DS_Store") continue;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await visit(fullPath);
      } else if (entry.isFile()) {
        output.push(fullPath);
      }
    }
  }

  await visit(rootDir);
  return output.sort((a, b) => a.localeCompare(b));
}

export function toPosixPath(filePath) {
  return filePath.split(path.sep).join("/");
}

export function joinUrl(baseUrl, relativePath) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const encodedPath = relativePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${cleanBase}/${encodedPath}`;
}

export function urlOrPathToFilePath(value) {
  if (value.startsWith("file://")) {
    return fileURLToPath(value);
  }
  if (!/^https?:\/\//.test(value)) {
    return path.resolve(value);
  }
  return null;
}

export function fileUrlFor(filePath) {
  return pathToFileURL(path.resolve(filePath)).href;
}
