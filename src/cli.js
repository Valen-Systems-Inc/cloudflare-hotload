import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { HotloadClient } from "./client.js";
import { cloudflareChecklist } from "./cloudflare.js";
import { createManifest } from "./manifest.js";
import { writeJson } from "./fs.js";

export async function runCli(argv) {
  const [command, ...rest] = argv;

  if (!command || command === "help" || command === "--help" || command === "-h") {
    console.log(helpText());
    return;
  }

  if (command === "init") {
    await initProject(parseFlags(rest));
    return;
  }

  if (command === "manifest") {
    await manifestCommand(rest);
    return;
  }

  if (command === "plan") {
    await planOrApplyCommand(rest, { dryRun: true });
    return;
  }

  if (command === "apply") {
    await planOrApplyCommand(rest, { dryRun: false });
    return;
  }

  if (command === "cloudflare") {
    console.log(cloudflareChecklist(parseFlags(rest)));
    return;
  }

  throw new Error(`Unknown command: ${command}\n\n${helpText()}`);
}

async function initProject(flags) {
  const dir = path.resolve(flags.dir ?? ".");
  await mkdir(path.join(dir, "releases"), { recursive: true });
  await writeJson(path.join(dir, "hotload.config.json"), {
    name: flags.name ?? "my-hotload-app",
    channel: "stable",
    domain: flags.domain ?? "updates.example.com",
    bucket: flags.bucket ?? "my-hotload-releases",
    releaseRoot: "releases"
  });
  await writeFile(
    path.join(dir, "releases", ".gitkeep"),
    "",
    "utf8"
  );
  console.log(`initialized ${dir}`);
}

async function manifestCommand(args) {
  const [releaseDir, ...flagArgs] = args;
  const flags = parseFlags(flagArgs);

  if (!releaseDir) throw new Error("Usage: hotload manifest <release-dir> --base-url <url> --version <version> [--out manifest.json]");

  const manifest = await createManifest({
    releaseDir: path.resolve(releaseDir),
    baseUrl: flags.baseUrl ?? flags["base-url"],
    name: flags.name,
    version: flags.version,
    channel: flags.channel ?? "stable"
  });

  if (flags.out) {
    await writeJson(path.resolve(flags.out), manifest);
    console.log(`wrote ${flags.out}`);
  } else {
    console.log(JSON.stringify(manifest, null, 2));
  }
}

async function planOrApplyCommand(args, { dryRun }) {
  const [manifestUrlOrPath, ...flagArgs] = args;
  const flags = parseFlags(flagArgs);
  if (!manifestUrlOrPath) {
    throw new Error(`Usage: hotload ${dryRun ? "plan" : "apply"} <manifest-url-or-file> [--dir .hotload]`);
  }

  const client = new HotloadClient({
    installDir: flags.dir ?? ".hotload"
  });
  const result = await client.apply(manifestUrlOrPath, { dryRun });

  console.log(JSON.stringify({
    currentVersion: result.currentVersion,
    nextVersion: result.nextVersion,
    downloadCount: result.toDownload.length,
    currentCount: result.current.length,
    assets: result.toDownload.map((asset) => ({
      id: asset.id,
      kind: asset.kind,
      bytes: asset.bytes
    }))
  }, null, 2));
}

function parseFlags(args) {
  const flags = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg.startsWith("--")) continue;
    const key = camelCase(arg.slice(2));
    const next = args[index + 1];
    if (!next || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      index += 1;
    }
  }
  return flags;
}

function camelCase(value) {
  return value.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}

function helpText() {
  return `cloudflare-hotload

Ship hot-loadable releases through Cloudflare CDN/R2.

Commands:
  hotload init [--dir .] [--domain updates.example.com] [--bucket my-hotload-releases]
  hotload manifest <release-dir> --base-url <url> --version <version> [--name app] [--channel stable] [--out manifest.json]
  hotload plan <manifest-url-or-file> [--dir .hotload]
  hotload apply <manifest-url-or-file> [--dir .hotload]
  hotload cloudflare [--domain updates.example.com] [--bucket my-hotload-releases] [--release v1.0.0]

The dumb-simple model:
  manifest.json says what exists.
  Files are immutable and cached forever.
  The client downloads only changed files and verifies sha256 before using them.
`;
}
