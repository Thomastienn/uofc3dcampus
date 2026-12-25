import { WHO } from "./live";
import "./meet.css";

/** A person's number, in their colour: the same on the question, in the rows and on the map. */
export const Who = ({ i }: { i: number }) => <span className="ui-who" style={{ background: WHO[i] }}>{i + 1}</span>;
