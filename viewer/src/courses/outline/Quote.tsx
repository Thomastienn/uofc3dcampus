// Words as an outline prints them: short ones as they are, long ones in quotes and cut short until tapped.
import { Text } from "@astryxdesign/core/Text";
import { useState } from "react";
import { cut } from "./grading";
import "./outline.css";

/** room: about how many letters show before a tap. */
export function Quote({ text, room = 130, quiet }: { text: string; room?: number; quiet?: boolean }) {
  const [all, setAll] = useState(false), short = cut(text, room), look = quiet ? { type: "supporting" as const, color: "secondary" as const } : {};
  if (short === text) return <Text {...look} className="outline-words">{text}</Text>;
  return (
    <button type="button" className="outline-quote" aria-expanded={all} onClick={() => setAll(!all)}>
      <Text {...look} className="outline-words">{all ? `“${text}” ` : `“${short}…” `}<Text type="inherit" color="primary" weight="semibold" textWrap="nowrap">{all ? "Less" : "More"}</Text></Text>
    </button>
  );
}
