// The faculties as a grid of icons, like search's topics: the first page of the programs and of the courses.
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Disc } from "../../ui/card/Disc";
import { FACULTIES, OTHER } from "./faculties";
import "./programs.css";

/** codes: the faculties to show, in FACULTIES' order whatever theirs, so one stands at the same place in both lists. peek: a phone's sheet opens down to the row of this tile. */
export const FacultyTiles = ({ codes, peek, onPick }: { codes: string[]; peek: number; onPick: (code: string) => void }) => (
  <Grid className="faculty-tiles" columns={4} columnGap={0.5} rowGap={1} align="start">
    {[...FACULTIES, OTHER].filter((f) => codes.includes(f.code)).map(({ code, label, icon, hue }, i) => (
      <Button key={code} data-peek={i === peek ? "open" : undefined} variant="ghost" label={label} className="ui-topic" icon={<Disc icon={icon} hue={hue} size="lg" />} onClick={() => onPick(code)} />
    ))}
  </Grid>
);
