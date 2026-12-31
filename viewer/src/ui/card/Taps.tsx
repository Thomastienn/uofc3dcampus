// The buttons to tap one after another, each drawn as its own icon with its name: for steps outside this app, or on another card of it.
import { Text } from "@astryxdesign/core/Text";
import { ChevronRight, type LucideIcon } from "lucide-react";
import "./card.css";

export const Taps = ({ of }: { of: [icon: LucideIcon, name: string][] }) => (
  <ol role="list" className="ui-taps">
    {of.map(([Icon, name], i) => (
      <li key={name}>
        {i > 0 && <ChevronRight size={16} aria-hidden color="var(--color-icon-secondary)" />}
        <Icon size={18} aria-hidden />
        <Text weight="medium">{name}</Text>
      </li>
    ))}
  </ol>
);
