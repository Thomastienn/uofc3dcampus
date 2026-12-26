// What only a search needs waits here until someone searches: the field gets the focus, or text without it (a link's lost place, a topic on a phone).
const waiting: (() => void)[] = [];
let used = false;
export const whenSearched = (load: () => void) => void (used ? load() : waiting.push(load));
export function searchUsed() {
  used = true;
  for (const load of waiting.splice(0)) load();
}
