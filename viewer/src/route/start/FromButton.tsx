// "From …" under a panel's title: where its walks start, and the tap that changes it.
import { Button } from "@astryxdesign/core/Button";
import { ChevronDown } from "lucide-react";
import { size } from "../../ui/Header";
import { spotName, type Spot } from "../../ui/store";
import "../route.css";

/** A spot as the words after "From". */
export const fromName = (x: Spot) => ("kind" in x && x.kind === "here" ? "your location" : spotName(x));

export const FromButton = ({ name, more = "", onClick }: { name: string; more?: string; onClick: () => void }) => (
  <Button size={size} label={`From ${name}${more}. Change start`} variant="ghost" className="ui-from" endContent={<ChevronDown size={16} />} onClick={onClick}>
    {`From ${name}${more}`}
  </Button>
);
