/** The whole px a sheet's stop takes for a height read off the screen. Drawn heights are off by some 0.00003 px, more or less as the sheet
 *  moves: 642.00003 rounded up to 643 moved the sheet, which then read 642, and so on without end (the page froze and ran out of memory). */
export const sheetStop = (drawn: number) => Math.ceil(drawn - 0.01); // layout itself goes by 1/64 px

/** What a card shows, its panel first: two with the same are the same card. */
export type Shows = unknown[];
export const isSame = (a: Shows, b: Shows) => a.every((x, i) => x === b[i]);
/** The cards left with the sheet raised, once `was` gave way to `now`: Back to one raises the sheet again. None once nothing is open, or as the same card is put down. */
export const leftRaised = (raised: Shows[], was: Shows, now: Shows, isRaised: boolean): Shows[] =>
  !now[0] ? [] : [...raised.filter((x) => !isSame(x, was)), ...(isRaised && !isSame(was, now) ? [was] : [])];
