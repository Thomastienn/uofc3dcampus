// What a card shows again when Back leads to it: how far down it was, and the sections open in the route's plan.
import { useLayoutEffect, useRef, type RefObject } from "react";
import { ui } from "../store.ts";
import { scroller } from "./scroller.ts";

const tops = new WeakMap<object, number>();
/** The panel round `body` opens as far down as it was left, while it is `of` the same thing; else at its top, in a card another was scrolled in. */
export function useTop(body: RefObject<Element | null>, of: object) {
  const now = useRef(of);
  now.current = of;
  useLayoutEffect(() => {
    scroller(body.current)?.scrollTo(0, tops.get(of) ?? 0);
    return () => void tops.set(now.current, scroller(body.current)?.scrollTop ?? 0);
  }, []);
}

const open = new Set<string>();
ui.subscribe(() => ui.get().route || open.clear());
/** Props for section `id` of the plan: open again after a preview, Add stop or a place's card, until the route closes. */
export const planFold = (id: string) => ({ defaultIsOpen: open.has(id), onOpenChange: (on: boolean) => void (on ? open.add(id) : open.delete(id)) });
