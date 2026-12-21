/**
 * exhibition.ts — settings for the /exhibition page.
 *
 * The page has two modes, chosen by `isOpen`:
 * - false (archive): shows the works with title, year, medium and size only.
 *   No prices, no buy buttons, no Stripe links in the page. Search engines are asked
 *   not to index it, and it's linked only from the footer ("Past exhibition").
 * - true (open): shows prices, availability, the purchase information block, and
 *   "Buy via Stripe" buttons, as during the original show.
 *
 * The artworks, prices and payment links themselves live in exhibition-artworks.json;
 * titles/medium/size come from artwork-details.json, shared with the portfolio.
 */
export const exhibition = {
  isOpen: false,
  title: "Exhibition",
  /** Shown under the heading in archive mode. */
  archiveNote:
    "This exhibition has closed. The works shown are listed below for reference.",
  /** Shown under the heading in open mode. */
  openNote:
    "Original works available for purchase. Purchased pieces remain on display until the end of the exhibition. Pickup (or delivery coordination) will happen after the show concludes.",
};
