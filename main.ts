// MOONKEY HEIST — Six Galleries
// Entry builder: copies the static game and its screenshots into the
// make.fun output directory and writes dossier.json through the
// vendored buildDossier helper with this bounty's caps.
import { cp, mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

async function copyTree(name: string): Promise<void> {
  const from = join(here, name);
  const to = join(outputDir, name);
  await cp(from, to, { recursive: true, force: true });
  console.log(`copied ${name}/ -> ${to}`);
}

async function listFiles(dir: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...(await listFiles(join(dir, entry.name), rel)));
    } else {
      files.push(rel);
    }
  }
  return files.sort();
}

async function writeFallbackDossier(): Promise<void> {
  const gameFiles = await listFiles(join(outputDir, "game"));
  const screenshots = await listFiles(join(outputDir, "screenshots"));
  let gameBytes = 0;
  for (const file of gameFiles) {
    gameBytes += (await stat(join(outputDir, "game", file))).size;
  }
  const dossier = {
    game: "MOONKEY HEIST — Six Galleries",
    entry: "game/index.html",
    screenshots: screenshots.map((name) => `screenshots/${name}`),
    game_files: gameFiles,
    game_file_count: gameFiles.length,
    game_bytes: gameBytes,
    caps,
  };
  await writeFile(
    join(outputDir, "dossier.json"),
    JSON.stringify(dossier, null, 2) + "\n",
    "utf8",
  );
  console.log("wrote fallback dossier.json");
}

async function buildWithVendor(): Promise<boolean> {
  const dossierPath = join(outputDir, "dossier.json");
  try {
    const dossier = await (
      buildDossier as (...args: unknown[]) => Promise<unknown>
    )(outputDir, caps);
    if (existsSync(dossierPath)) {
      console.log("dossier.json written by buildDossier");
      return true;
    }
    if (dossier instanceof Uint8Array) {
      await writeFile(dossierPath, dossier);
      console.log(`dossier.json written (${dossier.byteLength} bytes)`);
      return true;
    }
    if (typeof dossier === "string" && dossier.trim().length > 0) {
      await writeFile(
        dossierPath,
        dossier.endsWith("\n") ? dossier : dossier + "\n",
        "utf8",
      );
      console.log("dossier.json written from buildDossier text");
      return true;
    }
    if (dossier && typeof dossier === "object") {
      await writeFile(dossierPath, JSON.stringify(dossier, null, 2) + "\n", "utf8");
      console.log("dossier.json written from buildDossier object");
      return true;
    }
  } catch (error) {
    console.warn("buildDossier failed:", String(error));
  }
  return false;
}

async function main(): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  await copyTree("game");
  await copyTree("screenshots");
  const built = await buildWithVendor();
  if (!built) {
    await writeFallbackDossier();
  }
  const gameFiles = await listFiles(join(outputDir, "game"));
  const screenshots = await listFiles(join(outputDir, "screenshots"));
  console.log(
    `MOONKEY HEIST packaged: ${gameFiles.length} game files, ` +
      `${screenshots.length} screenshots -> ${outputDir}`,
  );
}

await main();
