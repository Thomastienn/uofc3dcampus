// How to move in Explore 3D with a keyboard and a mouse, drawn: the keys as they lie, and a mouse with the part to use in orange. A drag looks around whether the mouse is held by the game or free.
import { Grid } from "@astryxdesign/core/Grid";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { ReactNode } from "react";

/** What the mouse does, as a screen reader says it, and the part drawn in orange. */
const USES = { click: "Click", drag: "Drag", scroll: "Scroll" };
const Mouse = ({ use }: { use: keyof typeof USES }) => (
  <svg role="img" aria-label={USES[use]} width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="var(--color-icon-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {use !== "scroll" && <path d="M18 17V14a10 10 0 0 1 10-10v13Z" fill="var(--color-accent)" stroke="none" />}
    <rect x="18" y="4" width="20" height="34" rx="10" />
    <path d={use === "scroll" ? "M28 4v3M18 19h20" : "M28 4v13M18 17h20"} />
    {use === "scroll" && <path d="M28 10v6M46 14l4-4 4 4M46 28l4 4 4-4M50 11v20" stroke="var(--color-accent)" />}
    {use === "drag" && <path d="M7 17l-5 4 5 4M2 21h10M49 17l5 4-5 4M54 21H44" stroke="var(--color-accent)" />}
  </svg>
);

const MOVES: [picture: ReactNode, does: string][] = [
  [<span className="explore-wasd"><Kbd keys="w" /><Kbd keys="a" /><Kbd keys="s" /><Kbd keys="d" /></span>, "Walk, stairs too"],
  [<Kbd keys="shift" />, "Run"],
  [<Kbd keys="space" />, "Jump"],
  [<Mouse use="click" />, "Go there"],
  [<Mouse use="drag" />, "Look around"],
  [<Mouse use="scroll" />, "Zoom"],
];

export const Help = () => (
  <VStack gap={3}>
    <Grid columns={3} gap={3}>
      {MOVES.map(([picture, does]) => (
        <VStack key={does} gap={1} hAlign="center">
          <span className="explore-move">{picture}</span>
          <Text type="supporting" justify="center">{does}</Text>
        </VStack>
      ))}
    </Grid>
    <Text type="supporting" color="secondary"><Kbd keys="esc" /> frees the mouse, then goes back to the map</Text>
  </VStack>
);
