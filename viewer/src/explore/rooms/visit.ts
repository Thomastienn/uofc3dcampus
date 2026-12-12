import { roomKit } from "./kit";
import { library } from "./library";
import { atrium } from "./atrium";
import { hall } from "./hall";
import { taylor } from "./taylor";

const create = { TFDL: library, ENG: atrium, MSC: hall, TI: taylor };
export type Interior = keyof typeof create;

/** Local, interpretive photo studies. They do not supply coordinates to campus routing. */
export function visit(code: Interior) {
  const kit = roomKit();
  const start = create[code](kit);
  return { code, start, scene: kit.finish(), dispose: kit.dispose, world: kit.world };
}
