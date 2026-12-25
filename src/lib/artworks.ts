/**
 * artworks.ts — single source of truth for artwork images and their details.
 *
 * How it fits together:
 * - Image files live in src/images/. Anything directly in that folder appears in the
 *   portfolio grid. Files in subfolders (e.g. src/images/exhibition/) are available to
 *   other pages but are NOT shown in the portfolio grid.
 * - Optional details (title, year, date, medium, size, alt, order) live in
 *   src/data/artwork-details.json, keyed by the image's file name. A new image with no
 *   entry still works: it just has no caption and gets generic alt text.
 * - Pages call getPortfolio() or getArtwork(fileName) instead of globbing images
 *   themselves, so captions and alt text stay consistent everywhere.
 *
 * Portfolio order (see getPortfolio):
 *   1. Pieces with an `order` number, lowest first (pins favourites to the top).
 *   2. Pieces with a `date` (or just a `year`), newest first.
 *   3. Pieces with neither, A–Z by file name.
 */
import type { ImageMetadata } from "astro";
import detailsJson from "~/data/artwork-details.json";

/** Optional per-image metadata; every field may be omitted. */
export interface ArtworkDetails {
  title?: string;
  year?: string;
  medium?: string;
  size?: string;
  /** Description for screen readers. Falls back to the title, then a generic phrase. */
  alt?: string;
  /**
   * When the piece was finished, used for ordering only (never displayed):
   * "2025", "2025-07", or "2025-07-18". If omitted, `year` is used instead.
   */
  date?: string;
  /** Pins a piece above the dated ones; lower numbers show first. */
  order?: number;
}

export interface Artwork extends ArtworkDetails {
  fileName: string;
  image: ImageMetadata;
  /** Alt text, always filled in. */
  altText: string;
  /** "Title, 2025" style caption line, or "" when there is no title. */
  caption: string;
}

// Eagerly import every image under src/images (any depth) so we can look them up by name.
// Astro still optimizes them at build time; this only gives us their metadata objects.
const allImages = import.meta.glob<{ default: ImageMetadata }>(
  "../images/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}",
  { eager: true },
);

const details = detailsJson as Record<string, ArtworkDetails>;

/** Turn one glob entry into a fully populated Artwork. */
function toArtwork(path: string, mod: { default: ImageMetadata }): Artwork {
  const fileName = path.split("/").pop() ?? path;
  // Drop blank fields ("" or spaces) so unfilled placeholders in the JSON behave
  // exactly as if the field were left out: no caption text, default alt text, and
  // no effect on ordering.
  const d = Object.fromEntries(
    Object.entries(details[fileName] ?? {}).filter(
      ([, v]) => !(typeof v === "string" && v.trim() === ""),
    ),
  ) as ArtworkDetails;
  const caption = d.title ? [d.title, d.year].filter(Boolean).join(", ") : "";
  return {
    ...d,
    fileName,
    image: mod.default,
    altText:
      d.alt ??
      (d.title
        ? `${d.title} by William Applewhite`
        : "Artwork by William Applewhite"),
    caption,
  };
}

/** Set to false to show oldest work first instead. */
const NEWEST_FIRST = true;

/** Accepted date formats: "2025", "2025-07", "2025-07-18". */
const DATE_PATTERN = /^\d{4}(-\d{2}(-\d{2})?)?$/;

/**
 * The date string a piece is sorted by: `date`, else `year`, else undefined.
 * A typo fails the build with the file name, rather than silently mis-sorting.
 */
function sortDate(a: Artwork): string | undefined {
  const d = a.date ?? a.year;
  if (d === undefined) return undefined;
  if (!DATE_PATTERN.test(d)) {
    throw new Error(
      `Date "${d}" for ${a.fileName} in artwork-details.json should look like 2025, 2025-07 or 2025-07-18`,
    );
  }
  return d;
}

/** Portfolio grid images: top level of src/images only, in display order. */
export function getPortfolio(): Artwork[] {
  return (
    Object.entries(allImages)
      // "../images/foo.png" has exactly one slash after "images"; subfolders have more.
      .filter(([path]) => path.split("/").length === 3)
      .map(([path, mod]) => toArtwork(path, mod))
      .sort((a, b) => {
        // 1. Pinned pieces (with an `order` number) first, lowest number first.
        const ao = a.order ?? Number.POSITIVE_INFINITY;
        const bo = b.order ?? Number.POSITIVE_INFINITY;
        if (ao !== bo) return ao - bo;

        // 2. Dated pieces before undated ones, compared as text. "2025-07-18" style
        //    strings sort correctly as text; a year-only "2025" sorts just before
        //    all "2025-..." dates, so with newest first it lands after them.
        const ad = sortDate(a);
        const bd = sortDate(b);
        if (ad !== bd) {
          if (ad === undefined) return 1;
          if (bd === undefined) return -1;
          const cmp = ad < bd ? -1 : 1;
          return NEWEST_FIRST ? -cmp : cmp;
        }

        // 3. Ties and undated pieces: alphabetical by file name.
        return a.fileName.localeCompare(b.fileName);
      })
  );
}

/** Look up any image (top level or subfolder) by file name. Throws so typos fail the build. */
export function getArtwork(fileName: string): Artwork {
  const hit = Object.entries(allImages).find(([path]) =>
    path.endsWith(`/${fileName}`),
  );
  if (!hit) {
    throw new Error(
      `Artwork image "${fileName}" not found anywhere under src/images/`,
    );
  }
  return toArtwork(hit[0], hit[1]);
}
