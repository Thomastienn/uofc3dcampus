/** Whether the phone sheet goes to its full height. `above`: how far (px) it stands over the height it opened at, less than 0 for
 *  under it. `low`: it has not been raised yet, so it has no stop above and springs back by itself. */
export const raises = (on: "release" | "scroll" | "tap", above: number, low: boolean): boolean =>
  on === "release" ? low && above > 8 : above < 1; // a raised sheet settles on its own stops; a tap or a scroll at full height is the card's
