import { letter } from "./dots";
import { colour } from "./live";
import type { Someone } from "./talk";
import "./meet.css";

/** A person's disc, in their colour: the same on the question, in the rows and on the map. */
export const Who = ({ p }: { p: Pick<Someone, "n" | "name"> }) => <span className="ui-who" aria-hidden style={{ background: colour(p.n) }}>{letter(p)}</span>;
