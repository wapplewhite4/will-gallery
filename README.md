# willapplewhite.com

Portfolio site for William Applewhite. Built with [Astro](https://astro.build/), stored
on GitHub (`wapplewhite4/will-gallery`), and deployed by Netlify automatically whenever
`main` changes.

- [Adding new pieces](#adding-new-pieces) (the thing you'll do most)
- [Editing or removing a piece](#editing-or-removing-a-piece)
- [Previewing changes before they go live](#previewing-changes-before-they-go-live)
- [How images are handled](#how-images-are-handled)
- [The exhibition page](#the-exhibition-page)
- [Where things live](#where-things-live)
- [Troubleshooting](#troubleshooting)

> **Note for zsh (the Mac default shell):** the command blocks below have no `#`
> comments on purpose. Unless `setopt interactive_comments` is in `~/.zshrc`, zsh
> passes `# anything` to the command as arguments and it fails.

---

## One-time setup

Only needed on a new computer.

1. Install [Node.js](https://nodejs.org/) (LTS version), then pnpm:

   ```sh
   npm install -g pnpm
   ```

2. Clone with SSH (not the `https://` address, which asks for a password):

   ```sh
   cd ~/dev
   git clone git@github.com:wapplewhite4/will-gallery.git will-gallery-git
   cd will-gallery-git
   pnpm install
   ```

3. Use GitHub's private noreply address for commits. GitHub rejects pushes that
   would publish your real email (error `GH007`). The address is shown at
   https://github.com/settings/emails.

   ```sh
   git config user.email "24532600+wapplewhite4@users.noreply.github.com"
   git config user.name "Will Applewhite"
   ```

4. Create the staging folder where raw scans and photos go before they're prepared:

   ```sh
   mkdir -p ~/Pictures/portfolio_site_image_staging/originals_done
   ```

Always work in this cloned folder. Don't upload files through GitHub's website, or your
local copy and GitHub drift apart.

---

## Adding new pieces

### 1. Start from an up-to-date copy

```sh
cd ~/dev/will-gallery-git
git switch main
git pull
```

### 2. Put your scans or photos in the staging folder

New images always go in **`/Users/will/Pictures/portfolio_site_image_staging`**
(`~/Pictures/portfolio_site_image_staging` in commands). Put them directly in that folder, not in a subfolder:
`pnpm images` reads only the top level, and the `originals_done/` subfolder holds raw
originals you've already added (see step 7).

How the folders fit together:

| Folder | What's in it |
| --- | --- |
| `~/Pictures/portfolio_site_image_staging/` | Raw scans/photos waiting to be prepared (input) |
| `~/dev/will-gallery-git/src/images/` | Finished, web-ready JPEGs made by `pnpm images` (output, committed to the repo) |
| `~/Pictures/portfolio_site_image_staging/originals_done/` | Raw originals moved aside after they've been added |

**Good scans/photos:** straight-on, evenly lit, cropped to the board or to the board
plus a little margin, colours checked against the real piece. Higher resolution is
fine; the next step shrinks it.

**iPhone photos (.heic) must be converted first.** The image tool can't read HEIC.
Either set Camera → Formats → "Most Compatible" on the phone, or convert on the Mac:

```sh
cd ~/Pictures/portfolio_site_image_staging
find . -maxdepth 1 -iname '*.heic' -exec sh -c 'sips -s format jpeg "$1" --out "${1%.*}.jpg"' _ {} \;
```

Then move the .heic originals out of the way so the next step doesn't try to read them:

```sh
find ~/Pictures/portfolio_site_image_staging -maxdepth 1 -iname '*.heic' -exec mv {} ~/Pictures/portfolio_site_image_staging/originals_done/ \;
```

### 3. Prepare the images

This reads the raw files from the staging folder and writes the finished JPEGs into
the repo's `src/images/` folder.

```sh
cd ~/dev/will-gallery-git
pnpm images ~/Pictures/portfolio_site_image_staging
```

For each image this:

- caps the longest side at 4000 px (never enlarges smaller ones)
- rotates it upright using the camera's orientation data
- converts colours to sRGB so they look the same in every browser
- saves a high-quality JPEG into `src/images/` (a 46 MB PNG scan became 2.4 MB)
- renames it to lower-case with hyphens: `Orange Lime.PNG` → `orange-lime.jpg`

Your originals aren't touched. Keep full-resolution masters somewhere else (external
drive, cloud storage); the repo is for web-ready copies only. The script won't
overwrite a file that already exists, so it's safe to run twice.

Options:

```sh
pnpm images ~/Pictures/portfolio_site_image_staging/one-piece.png
pnpm images ~/Pictures/portfolio_site_image_staging --max 3000
pnpm images ~/Pictures/portfolio_site_image_staging --out src/images/exhibition
```

**Why bother?** Every file committed stays in the repo's history forever. Raw scans
are 10–60 MB each; this keeps the repo (already ~650 MB) from ballooning.

**Where files go decides where they show:**

| Location | Shown in the portfolio grid? |
| --- | --- |
| `src/images/` (top level) | Yes |
| `src/images/exhibition/` or any subfolder | No (available to other pages only) |

### 4. Add titles and details (optional but recommended)

Open `src/data/artwork-details.json` and add an entry for each new file. The key is
the file name exactly as it appears in `src/images/`:

```json
{
  "10jan_final.jpg": {
    "title": "Orange-Lime",
    "year": "2025",
    "date": "2026-01-10",
    "medium": "Tea, Gouache, Charcoal, & Pen on Board",
    "size": "11x11 in"
  },
  "orange-lime-study.jpg": {
    "title": "Orange-Lime Study",
    "year": "2026",
    "date": "2026-03",
    "medium": "Gouache & Pen on Board",
    "size": "8x10 in",
    "alt": "Green and orange geometric shapes radiating from a central circle"
  }
}
```

All fields are optional:

| Field | What it does |
| --- | --- |
| `title` | Lightbox caption line 1, with the year: "Orange-Lime Study, 2026" |
| `year` | Shown after the title |
| `medium` | Lightbox caption line 2, with the size |
| `size` | Shown after the medium |
| `alt` | Description read by screen readers. If left out, it's "*Title* by William Applewhite" |
| `date` | When it was finished, for ordering only (not shown): `"2025"`, `"2025-07"` or `"2025-07-18"`. If left out, `year` is used |
| `order` | Pins a piece to the top of the grid, above the dated ones; lower numbers first |

A piece with no entry still appears in the grid, with no caption.

**JSON is strict:** every entry except the last needs a comma after its closing `}`;
no comma after the last one; all text in double quotes. If you get it wrong, the build
fails with an error pointing at the line (see [Troubleshooting](#troubleshooting)).

**How the grid is ordered:**

1. Pieces with an `order` number, lowest first. Use this to pin a few favourites to
   the top; leave it out otherwise.
2. Pieces with a `date` (or, failing that, a `year`), **newest first**.
3. Pieces with neither, A–Z by file name, at the end.

Use the most precise date you know. Pieces with only a year sort after the pieces
from that year with fuller dates; pieces with the same date fall back to file-name
order. A date in the wrong format (like `"July 2025"`) stops the build with a message
naming the file. To show oldest work first instead, set `NEWEST_FIRST = false` in
`src/lib/artworks.ts`.

`date` is only for ordering; the caption still shows `year`, so a piece finished in
January 2026 that you consider a 2025 work can have `"year": "2025"` and
`"date": "2026-01-10"`.

### 5. Check it locally

```sh
pnpm dev
```

Open http://localhost:4321, check that the new pieces appear, then click them to check
the captions. Press `Ctrl+C` in the terminal to stop.

For a full production check (same as what Netlify runs), use `pnpm build`. It also
type-checks the code and catches JSON mistakes.

### 6. Commit and publish

```sh
git add src/images src/data/artwork-details.json
git status
git commit -m "Add new pieces: Orange-Lime Study"
git push
```

`git status` lets you confirm only the files you expect are included. The commit runs
a quick lint check automatically. Pushing to `main` deploys the live site in a few
minutes; the build converts only the new images.

To preview before going live instead, see
[Previewing changes](#previewing-changes-before-they-go-live).

### 7. Clear the staging folder

Once the pieces are live, move the raw originals into `originals_done/` so the staging
folder is empty for next time:

```sh
find ~/Pictures/portfolio_site_image_staging -maxdepth 1 -type f ! -name '.DS_Store' -exec mv {} ~/Pictures/portfolio_site_image_staging/originals_done/ \;
```

The finished versions are already in the repo, so `originals_done/` is just the raw
files. It isn't a backup: keep full-resolution masters backed up separately, and empty
`originals_done/` whenever you like.

---

## Editing or removing a piece

**Change a title or details:** edit `src/data/artwork-details.json`, then commit and
push.

**Replace an image with a better scan:** prepare the new one with `pnpm images`
(it won't overwrite, so either delete the old file first or use a new name). If the
file name changes, rename its key in `artwork-details.json` too.

**Remove a piece from the site:**

```sh
git rm src/images/old-piece.jpg
git commit -m "Remove old-piece"
git push
```

Also delete its entry in `artwork-details.json` (leftover entries are harmless, but
tidy). If the piece is listed in `src/data/exhibition-artworks.json`, the build will
fail until it's removed there too.

**Hide a piece without deleting it:** move it into a subfolder, e.g.
`git mv src/images/old-piece.jpg src/images/archive/`.

---

## Previewing changes before they go live

For bigger changes, use a branch so Netlify builds a test copy:

```sh
git switch -c my-change
git add -A
git commit -m "Describe the change"
git push -u origin my-change
```

Git prints a link to create a pull request. Open it and click **Create pull request**
(don't merge yet). Netlify adds a **Deploy Preview** link to the pull request after a
few minutes. When it looks right, click **Merge pull request** to publish, then
sync your copy:

```sh
git switch main
git pull
git branch -d my-change
```

---

## How images are handled

Nothing in the repo is converted in place. During each build, Astro uses the `sharp`
image library to make web versions:

| Where | What gets made |
| --- | --- |
| Portfolio grid | WebP at 320, 480, 720, 960 and 1280 px wide (quality 82). The browser downloads only the size that fits the screen. |
| Lightbox | One WebP, longest side 2400 px (quality 85) |
| Exhibition page | WebP at 360, 560 and 800 px (quality 80) |
| Link previews (sharing the site) | One 1200 px JPEG of the first titled piece |

Generated files get a content fingerprint in their name, so browsers can cache them
forever and a replaced image always gets a new URL. Converted images are cached
between builds, so only new or changed images add build time.

These settings live in `src/pages/index.astro` and `src/pages/exhibition.astro`.

---

## The exhibition page

`/exhibition` is currently an **archive**: works with title, year, medium and size, no
prices or buy buttons. It's linked from the footer ("Past exhibition") and hidden from
search engines.

To run a new show with online sales:

1. Put the show's images in `src/images/exhibition/` (or use pieces already in
   `src/images/`).
2. Make sure each has title/medium/size in `src/data/artwork-details.json`.
3. Edit `src/data/exhibition-artworks.json`: one entry per piece with the image file
   name, price, Stripe Payment Link, and `"status": "available"`.
4. In `src/data/exhibition.ts`, set `isOpen: true` and update the text.
5. In `astro.config.mjs`, delete the `filter` line under `sitemap(` so the page can
   be found by search engines.
6. Optionally add an "Exhibition" link to the header: edit the `nav` list in
   `src/layouts/BaseLayout.astro`.

During the show, mark a sold piece with `"status": "sold"` and push; its buy button
becomes "Sold". When it ends, set `isOpen: false`, restore the sitemap filter, and
deactivate the Payment Links in the Stripe dashboard (they keep working for anyone who
has the URL, even after they're removed from the site).

---

## Where things live

| Path | What it is |
| --- | --- |
| `src/images/` | Artwork images (top level = portfolio grid) |
| `src/data/artwork-details.json` | Titles, years, media, sizes, alt text, order |
| `src/data/exhibition-artworks.json` | Exhibition pieces: prices, status, Stripe links |
| `src/data/exhibition.ts` | Exhibition on/off switch and page text |
| `src/lib/artworks.ts` | Code that joins images with their details |
| `src/pages/` | One file per page: `index` (portfolio), `about`, `contact`, `exhibition` |
| `src/layouts/BaseLayout.astro` | Header, navigation, footer, page metadata |
| `src/components/Boids.astro` | The flocking animation behind the portfolio |
| `src/styles/base.css` | Colours, type sizes, spacing, the drafting frame |
| `src/styles/lightbox.css` | Lightbox look and captions |
| `scripts/prepare-images.mjs` | The `pnpm images` tool |
| `public/` | Files served as-is (favicon, Netlify `_redirects`) |
| `astro.config.mjs` | Site address, sitemap settings |

Text edits to About or Contact go straight into `src/pages/about.astro` or
`src/pages/contact.astro`.

---

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Local site at http://localhost:4321, refreshes as you edit |
| `pnpm build` | Full production build into `dist/` (type-checks first) |
| `pnpm preview` | Serves the last build at http://localhost:4321 |
| `pnpm images <folder>` | Prepares new scans (see above) |
| `pnpm check` | Type-check and lint |
| `pnpm stylelint` | CSS lint |

---

## Troubleshooting

**`git push` asks for a username/password.** The repo is using the `https://`
address. Switch it to SSH:

```sh
git remote set-url origin git@github.com:wapplewhite4/will-gallery.git
```

**`GH007: Your push would publish a private email address`.** Set the noreply address
(see [One-time setup](#one-time-setup)), then fix the commit and push again:

```sh
git commit --amend --reset-author --no-edit --no-verify
git push
```

If there are several unpushed commits, ask for help rather than amending.

**`warning: File ... is larger than ... 50.00 MB`.** A warning only; GitHub's hard
limit is 100 MB. Use `pnpm images` on new files to stay well under it.

**`rejected ... (fetch first)` or `non-fast-forward` on push.** GitHub has changes
you don't. Run `git pull --rebase`, then `git push`.

**Build fails with a JSON error.** Usually a missing or extra comma in
`artwork-details.json` or `exhibition-artworks.json`. The error gives the line number.

**Build fails with `Artwork image "..." not found anywhere under src/images/`.** A
file name in `exhibition-artworks.json` doesn't match a real file. Check spelling and
capitals (`Scan.PNG` ≠ `Scan.png`).

**`pnpm images` fails on a file.** Usually an iPhone .heic file; convert it to JPEG
first (see step 2).

**A new piece doesn't show up.** Check that it's directly in `src/images/` (not a
subfolder) and has one of these extensions: `.jpg .jpeg .png .webp .avif`.

**Netlify build failed.** In the Netlify dashboard, open the failed deploy and scroll
to the first red error line. The live site keeps running the last good version until
a build succeeds.

---

## Credits

- CSS-only justified gallery layout from [Helmut Wandl](https://medium.com/@ehtmlu/css-image-grid-gallery-4ec8824560a1) and [SmolCSS](https://smolcss.dev/#smol-aspect-ratio-gallery)
- [PhotoSwipe](https://photoswipe.com/) lightbox (MIT)
- [Archivo](https://fonts.google.com/specimen/Archivo) typeface (OFL), via Fontsource
- Started from the Astro Photo Grid template ([demo](https://astro-photo-grid.netlify.app/))
