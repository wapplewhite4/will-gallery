/**
 * prepare-images.mjs — get new artwork scans/photos ready to commit.
 *
 * Why: the site only ever serves images up to ~2400px wide, but raw scans are often
 * 6000px+ PNGs of 10–50 MB. Committing those makes the repo huge (it's already
 * ~650 MB) and slows every Netlify build. This script makes a web-ready master:
 *   - longest edge capped at MAX_EDGE (4000px by default, leaving room for future
 *     high-DPI use); smaller images are never enlarged
 *   - rotated upright using the camera's EXIF orientation
 *   - saved as high-quality JPEG (quality 92, full-resolution colour, mozjpeg)
 *   - colour profile converted to sRGB so colours look the same in every browser
 * Your originals are never modified. Keep your full-resolution masters elsewhere.
 *
 * Usage (from the repo root):
 *   pnpm images <file-or-folder> [...more]            → writes into src/images/
 *   pnpm images ~/Scans/new --out src/images/exhibition
 *   pnpm images ~/Scans/new --max 3000
 *
 * Output file names are lower-case with spaces replaced by hyphens, ending in .jpg.
 * It refuses to overwrite an existing file, so re-running is safe.
 */
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import sharp from "sharp";

const INPUT_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".tif",
  ".tiff",
  ".webp",
  ".heic",
  ".heif",
]);

// ---- Parse arguments: inputs, plus optional --out DIR and --max PX ----
const args = process.argv.slice(2);
let outDir = "src/images";
let maxEdge = 4000;
const inputs = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out") outDir = args[++i];
  else if (args[i] === "--max") maxEdge = Number(args[++i]);
  else inputs.push(args[i]);
}

if (inputs.length === 0 || !Number.isFinite(maxEdge) || maxEdge < 500) {
  console.error(
    "Usage: pnpm images <file-or-folder> [...] [--out DIR] [--max PX]",
  );
  process.exit(1);
}

// ---- Expand folders into their image files (one level deep) ----
const files = inputs.flatMap((p) => {
  const full = resolve(p);
  if (!existsSync(full)) {
    console.warn(`skip: ${p} does not exist`);
    return [];
  }
  if (statSync(full).isDirectory()) {
    return readdirSync(full)
      .filter((f) => INPUT_EXT.has(extname(f).toLowerCase()))
      .map((f) => join(full, f));
  }
  return [full];
});

mkdirSync(outDir, { recursive: true });

// ---- Convert each file ----
let done = 0;
for (const file of files) {
  // "My Scan 22 May.PNG" -> "my-scan-22-may.jpg"
  const name = `${basename(file, extname(file)).trim().toLowerCase().replace(/\s+/g, "-")}.jpg`;
  const target = join(outDir, name);
  if (existsSync(target)) {
    console.warn(`skip: ${target} already exists`);
    continue;
  }

  const before = statSync(file).size;
  const info = await sharp(file, { limitInputPixels: false })
    .rotate() // apply EXIF orientation, then drop it
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .toColourspace("srgb")
    .flatten({ background: "#ffffff" }) // JPEG has no transparency; fill with white
    .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toFile(target);

  const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
  console.log(
    `${basename(file)} → ${target}  ${info.width}×${info.height}  ${mb(before)} → ${mb(info.size)}`,
  );
  done++;
}

console.log(
  `\n${done} image(s) written to ${outDir}. Add titles in src/data/artwork-details.json.`,
);
