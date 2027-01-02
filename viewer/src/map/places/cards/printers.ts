// The printers students may use (data/printers.json, scripts/fetch_printers.py) in a card's words. Each spot is a place of data/places.json too, kind
// "printer". Pure but for the fetch.
import type { Credit } from "../amenities.ts";

/** near: where in it, in the list's own words; guess: why we think it is on that floor, where the list does not say which; why: what kept it off the map. */
export interface PrinterSpot { id: string; name: string; title: string; b: string | null; floorId: string | null; room: string | null; near?: string; guess?: string; why?: string }
/** blackWhite, colour: dollars a printed side; setup: adds the printer to a phone; account: adds money; book: a library computer for a visitor;
 *  send, collect, copy, load, guest: how to, a line each. */
export interface Printers {
  formatVersion: 1; read: string; credits: Credit[]; blackWhite: number; colour: number; email: string; setup: string; account: string; book: string;
  send: string[]; collect: string[]; copy: string[]; load: string[]; guest: string[]; spots: PrinterSpot[];
}

let loading: Promise<Printers> | undefined;
/** data/printers.json, fetched once; rejects without it. */
export const loadPrinters = () => (loading ??= fetch("/printers.json").then((r) => r.json() as Promise<Printers>).catch((e) => { loading = undefined; throw e; }));

const cents = (dollars: number) => `${Math.round(dollars * 100)}¢`;
/** "8¢ a side, 20¢ in colour". */
export const sidePrice = ({ blackWhite, colour }: Pick<Printers, "blackWhite" | "colour">) => `${cents(blackWhite)} a side, ${cents(colour)} in colour`;
/** Where in its building a printer is: the list's words, else what we lack. A room says it already. */
export const spotSay = ({ near, room, floorId, guess }: PrinterSpot) => near ?? (guess ? "Likely on this floor" : room ? undefined : floorId ? "Somewhere on this floor" : "Not listed");
