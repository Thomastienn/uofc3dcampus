// How a card shows findings: one on its own as name, number, date, chart and note; those of one kind (alike.ts) as a table or as bars
// under one heading, which says once what they share.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Popover } from "@astryxdesign/core/Popover";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { CSSProperties, ReactNode } from "react";
import { said } from "../found";
import { listOf, shares, tints, type Aside as Said, type Figure, type Row, type Run } from "./alike";
import { SeriesChart } from "./SeriesChart";
import { charts } from "./series";
import "./figures.css";

/** What each tag means (GLOSSARY.md), for whoever taps it. */
const MEANS = {
  Signal: "A count that hints at something it does not state.",
  Guess: "Worked out from the sources. None of them states it.",
};
const Mark = ({ mark }: { mark: keyof typeof MEANS }) => (
  <Popover label={mark} width="16rem" content={
    <VStack gap={1}>
      <Text weight="semibold">{mark}</Text>
      <Text>{MEANS[mark]}</Text>
      <Text type="supporting">How it was worked out is under Sources, at the end of this card.</Text>
    </VStack>
  }>
    <Token size="sm" label={mark} className="ui-tap" />
  </Popover>
);

/** A heading, or a figure's name or number, with its tag and date beside it and its notes below. */
export function Aside({ name, mark, asOf, notes }: Said & { name?: ReactNode }) {
  if (!name && !mark && !asOf && !notes.length) return null;
  return (
    <VStack gap={0.5}>
      {(name || mark || asOf) && (
        <HStack gap={2} vAlign="center" wrap="wrap">
          {name}
          {mark && <Mark mark={mark} />}
          {asOf && <Text type="supporting" hasTabularNumbers>{asOf}</Text>}
        </HStack>
      )}
      {notes.length > 0 && <Text type="supporting">{notes.join(" ")}</Text>}
    </VStack>
  );
}

const Charts = ({ figure: { f, name } }: { figure: Figure }) => charts(f.series ?? [], f.unit).map((c, i) => <SeriesChart key={i} label={name} {...c} />);

/** Which of the notes under the rows are this one's. */
const Refs = ({ refs }: { refs: number[] }) => (refs.length ? <sup className="figure-ref">{refs.join(" ")}</sup> : null);

/** A name and a figure a line, tinted as far as its share; plain lines where there is none. */
const Bars = ({ rows }: { rows: (Row & { asOf?: string; notes?: string[]; refs?: number[] })[] }) => (
  <ul className={rows.some((r) => r.share !== undefined) ? "figure-bars" : "figure-bars figure-lines"}>
    {rows.map((r, i) => (
      <li key={i} style={{ "--share": r.share ?? 0 } as CSSProperties}>
        <HStack className="figure-bar" gap={3} hAlign="between">
          <StackItem size="fill"><Text>{r.name}<Refs refs={r.refs ?? []} /></Text></StackItem>
          <Text weight="semibold" hasTabularNumbers justify="end" textWrap={r.share === undefined ? undefined : "nowrap"}>{r.say}{r.more && <Text type="supporting" color="primary" textWrap="nowrap">{` ${r.more}`}</Text>}</Text>
        </HStack>
        {(r.asOf || !!r.notes?.length) && <Text type="supporting" display="block" hasTabularNumbers>{[r.asOf, r.notes?.join(" ")].filter(Boolean).join(" · ")}</Text>}
      </li>
    ))}
  </ul>
);

export function Single({ figure }: { figure: Figure }) {
  const { f, name, notes, ...aside } = figure, list = listOf(f), drawn = !!f.series?.length, long = typeof f.value === "string" && f.value.length > 40;
  const label = <Text type="supporting">{name}</Text>, below = list || drawn; // its notes go last, close to the number where nothing is between
  return (
    <VStack gap={2}>
      {list ? <Aside name={label} {...aside} notes={[]} /> : (
        <VStack gap={0}>
          {label}
          {long && <Text>{said(f)}</Text>}
          <Aside {...aside} notes={below ? [] : notes} name={long ? undefined
            : <Text type="large" weight="semibold" color={f.value === null ? "secondary" : undefined} hasTabularNumbers>{said(f)}</Text>} />
        </VStack>
      )}
      {list && <Bars rows={list} />}
      <Charts figure={figure} />
      {below && notes.length > 0 && <Text type="supporting">{notes.join(" ")}</Text>}
    </VStack>
  );
}

/** Several figures under one heading: a table for values of several parts, bars for one number each, else each as it is. */
export function Alike({ run: { title, cells, figures, ...aside } }: { run: Run }) {
  if (!cells) {
    return (
      <VStack gap={4}>
        <Aside name={<Text type="supporting" weight="semibold">{`The next ${figures.length} figures`}</Text>} {...aside} />
        {figures.map((x, i) => <Single key={i} figure={x} />)}
      </VStack>
    );
  }
  const wide = cells[0].length > 1, all = figures.flatMap((x) => x.notes);
  const foot = [...new Set(all.filter((n) => wide || all.indexOf(n) !== all.lastIndexOf(n)))]; // said once under the rows
  const refs = (x: Figure) => x.notes.filter((n) => foot.includes(n)).map((n) => foot.indexOf(n) + 1);
  const bars = wide ? [] : shares(cells.map(([c]) => c)), drawn = figures.filter((x) => x.f.series?.some((s) => s.points.length > 1));
  return (
    <VStack gap={2}>
      <Aside name={<Text type="supporting">{title}</Text>} {...aside} />
      {wide ? <Heat title={title!} cells={cells} figures={figures} refs={refs} />
        : <Bars rows={figures.map((x, i) => ({ name: x.name, say: cells[i][0].say, share: bars[i], asOf: x.asOf, notes: x.notes.filter((n) => !foot.includes(n)), refs: refs(x) }))} />}
      {foot.map((n, i) => <Text key={n} type="supporting"><Refs refs={[i + 1]} /> {n}</Text>)}
      {drawn.length > 0 && (
        <Collapsible defaultIsOpen={false} trigger={<Text type="supporting">Year by year</Text>}>
          <VStack gap={4} paddingBlock={2}>
            {drawn.map((x, i) => <VStack key={i} gap={2}><Text>{x.name}</Text><Charts figure={x} /></VStack>)}
          </VStack>
        </Collapsible>
      )}
    </VStack>
  );
}

/** A table, its cells tinted from low to high. */
function Heat({ title, cells, figures, refs }: { title: string; cells: NonNullable<Run["cells"]>; figures: Figure[]; refs: (x: Figure) => number[] }) {
  const level = tints(cells);
  return (
    <table className="figure-table">
      <caption>{title}</caption>
      <thead>
        <tr><td />{cells[0].map((c) => <th key={c.col} scope="col">{c.col}</th>)}</tr>
      </thead>
      <tbody>
        {figures.map((x, i) => (
          <tr key={i}>
            <th scope="row">{x.name}<Refs refs={refs(x)} />{x.asOf && <Text type="supporting" display="block" hasTabularNumbers>{x.asOf}</Text>}</th>
            {cells[i].map((c, k) => <td key={k} data-none={c.n === null || undefined} style={{ "--level": level[i][k] } as CSSProperties}>{c.say}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
