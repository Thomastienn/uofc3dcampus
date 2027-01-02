// Which of the open terms a card shows: buttons side by side, or a menu from four on, whose names do not fit across a phone.
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { size } from "../ui/Header";
import type { Term } from "./courses";

const ACROSS = 3;
/** Nothing with fewer than two to pick from. value: a term's id. */
export function TermPick({ terms, value, onChange }: { terms: Term[]; value: string; onChange: (id: string) => void }) {
  if (terms.length < 2) return null;
  if (terms.length > ACROSS) return <Selector size={size} label="Term" isLabelHidden value={value} onChange={(id) => id && onChange(id)} options={terms.map((t) => ({ value: t.id, label: t.name }))} />;
  return (
    <SegmentedControl label="Term" layout="fill" size={size} value={value} onChange={onChange}>
      {terms.map((t) => <SegmentedControlItem key={t.id} value={t.id} label={t.name} />)}
    </SegmentedControl>
  );
}
