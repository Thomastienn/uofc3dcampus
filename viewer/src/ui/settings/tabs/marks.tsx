// What stands for each kind on the pills of Settings: a label's own mark on the map (campus/tags.css), an icon for a model.
import { Armchair, Bird, Building, Building2, Bus, Car, Palette, Signpost, Sofa, Squirrel, StickyNote, Toilet, TrainFront, Trees, Trophy, Warehouse, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { HUES, ICONS } from "../../../map/places/cards/SpotItem";
import type { Hue } from "../../card/Disc";
import type { LabelKind } from "../labels";
import type { ModelKind } from "../models";

const pin = (Icon: LucideIcon, hue: Hue) => <span className="ui-mark" aria-hidden style={{ background: `var(--color-icon-${hue})` }}><Icon size={12} strokeWidth={2.5} /></span>;
const spot = (k: keyof typeof ICONS) => pin(ICONS[k], HUES[k]);
const sample = (text: string) => <b className="ui-mark-sample" aria-hidden>{text}</b>;
export const LABEL_MARKS: Record<LabelKind, ReactNode> = {
  building: sample("MS"), room: sample("204"), washroom: pin(Toilet, "purple"), water: spot("water"), microwave: spot("microwave"), place: spot("food"), residence: spot("residence"),
  stop: spot("stop"), station: spot("station"), lot: spot("lot"), note: pin(StickyNote, "orange"),
};

const model = (Icon: LucideIcon) => <Icon size={16} aria-hidden />;
export const MODEL_MARKS: Record<ModelKind, ReactNode> = {
  buildings: model(Building2), surroundings: model(Building), art: model(Palette), structures: model(Warehouse), sports: model(Trophy), indoor: model(Sofa), trees: model(Trees), cars: model(Car), traffic: model(Car),
  trains: model(TrainFront), stops: model(Bus), furniture: model(Armchair), signals: model(Signpost), birds: model(Bird), animals: model(Squirrel),
};
