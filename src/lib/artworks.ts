/**
 * artworks.ts — single source of truth for artwork images and their details.
 *
 * How it fits together:
 * - Image files live in src/images/. Anything directly in that folder appears in the
 *   portfolio grid. Files in subfolders (e.g. src/images/exhibition/) are available to
 *   other pages but are NOT shown in the portfolio grid.
 * - Optional details (title, year, medium, size, alt, order) live in
 *   src/data/artwork-details.json, keyed by the image's file name. A new image with no
 *   entry still works: it just has no caption and gets generic alt text.
 * - Pages call getPortfolio() or getArtwork(fileName) instead of globbing images
 *   themselves, so captions and alt text stay consistent everywhere.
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
  /** Lower numbers show first in the portfolio. Unordered images follow, A–Z by file name. */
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
  const d = details[fileName] ?? {};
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

/** Portfolio grid images: top level of src/images only, in display order. */
export function getPortfolio(): Artwork[] {
  return (
    Object.entries(allImages)
      // "../images/foo.png" has exactly one slash after "images"; subfolders have more.
      .filter(([path]) => path.split("/").length === 3)
      .map(([path, mod]) => toArtwork(path, mod))
      .sort((a, b) => {
        // Explicitly ordered pieces first, then alphabetical by file name.
        const ao = a.order ?? Number.POSITIVE_INFINITY;
        const bo = b.order ?? Number.POSITIVE_INFINITY;
        return ao !== bo ? ao - bo : a.fileName.localeCompare(b.fileName);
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
