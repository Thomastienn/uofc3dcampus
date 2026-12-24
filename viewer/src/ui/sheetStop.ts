/** The whole px a sheet's stop takes for a height read off the screen. Drawn heights are off by some 0.00003 px, more or less as the sheet
 *  moves: 642.00003 rounded up to 643 moved the sheet, which then read 642, and so on without end (the page froze and ran out of memory). */
export const sheetStop = (drawn: number) => Math.ceil(drawn - 0.01); // layout itself goes by 1/64 px
