// How to move in Explore 3D with a keyboard and a mouse, drawn: the keys as they lie, and a mouse with the part to use in orange.
import { Grid } from "@astryxdesign/core/Grid";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { ReactNode } from "react";

type Part = "button" | "wheel" | "whole";
const Mouse = ({ use }: { use: Part }) => (
  <svg width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="var(--color-icon-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {use === "button" && <path d="M18 17V14a10 10 0 0 1 10-10v13Z" fill="var(--color-accent)" stroke="none" />}
    <rect x="18" y="4" width="20" height="34" rx="10" />
    <path d={use === "wheel" ? "M28 4v3M18 19h20" : "M28 4v13M18 17h20"} />
    {use === "wheel" && <path d="M28 10v6M46 14l4-4 4 4M46 28l4 4 4-4M50 11v20" stroke="var(--color-accent)" />}
    {use === "whole" && <path d="M7 17l-5 4 5 4M2 21h10M49 17l5 4-5 4M54 21H44" stroke="var(--color-accent)" />}
  </svg>
);

const MOVES: [picture: ReactNode, does: string][] = [
  [<span className="explore-wasd"><Kbd keys="w" /><Kbd keys="a" /><Kbd keys="s" /><Kbd keys="d" /></span>, "Walk"],
  [<Kbd keys="shift" />, "Run"],
  [<Kbd keys="space" />, "Jump"],
  [<Mouse use="button" />, "Go there"],
  [<Mouse use="whole" />, "Look around"],
  [<Mouse use="wheel" />, "Zoom"],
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
