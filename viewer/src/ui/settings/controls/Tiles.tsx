// A choice made by looking: a picture per option, its name under it.
import { Text } from "@astryxdesign/core/Text";
import { useId, type ReactNode } from "react";
import "./controls.css";

export interface Tile<K extends string> { value: K; label: string; picture: ReactNode }

/** Native radios, so the arrow keys move the choice. big: two a row on a phone, where four would hide what sets them apart. off: nothing can be picked now. */
export function Tiles<K extends string>({ label, of, value, onChange, big, off }: { label: string; of: Tile<K>[]; value: K; onChange: (v: K) => void; big?: boolean; off?: boolean }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={off} className="ui-tiles" data-big={big || undefined}>
      {of.map((t) => (
        <label key={t.value} className="ui-tile">
          <input type="radio" name={name} checked={t.value === value} aria-disabled={off} onChange={() => off || onChange(t.value)} />
          <span className="ui-tile-picture">{t.picture}</span>
          <Text weight={t.value === value ? "semibold" : "medium"} color={t.value === value ? undefined : "secondary"}>{t.label}</Text>
        </label>
      ))}
    </div>
  );
}
