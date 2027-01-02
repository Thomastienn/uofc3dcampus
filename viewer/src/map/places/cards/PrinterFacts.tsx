// What a printer's card says, from the university's help pages (printers.ts).
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, Copy, IdCard, MapPin, Printer, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Fact, Fold } from "../../../ui/card/Fold";
import { size } from "../../../ui/Header";
import type { Spot } from "../../../ui/store";
import { loadPrinters, sidePrice, spotSay, type Printers } from "./printers";

/** The file once it is in, for a printer; null for any other place. */
export function usePrinters(place: Spot): Printers | null {
  const [file, setFile] = useState<Printers | null>(null), asked = "kind" in place && place.kind === "printer";
  useEffect(() => { if (asked) loadPrinters().then(setFile, (e) => console.warn("no printers.json", e)); }, [asked]);
  return asked ? file : null;
}

const Lines = ({ of, steps }: { of: string[]; steps?: boolean }) => <List listStyle={steps ? "decimal" : "disc"} density="compact">{of.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>;
const Page = ({ label, href }: { label: string; href: string }) => <Button size={size} variant="secondary" label={label} href={href} target="_blank" rel="noreferrer" />;

/** IT says only to walk up to a printer, so how one works is from the library. */
const LIBRARY = <Text type="supporting" color="secondary">These steps are the library’s, for its own printers.</Text>;

/** A line each for where it is, what a side costs, and how to print, copy, add money and print without a Unicard, among the card's closed sections. */
export function PrinterLines({ place }: { place: Spot }) {
  const file = usePrinters(place), spot = file?.spots.find((s) => "kind" in place && s.id === place.placeId);
  if (!file || !spot) return null;
  const where = spotSay(spot);
  return <>
    {where && <Fact data-peek="open" icon={MapPin} title="Where" hint={where} />}
    <Fact data-peek="open" icon={Banknote} title="Price" hint={sidePrice(file)} />
    <Fold value="print" data-peek="open" icon={Printer} title="How to print" hint="Email, phone or computer">
      <VStack gap={2}>
        <Text weight="medium">Send it, one way</Text>
        <Lines of={file.send} />
        <Page label="Printer setup page" href={file.setup} />
        <Text weight="medium">Then, at any of these printers</Text>
        <Lines of={file.collect} steps />
        {LIBRARY}
      </VStack>
    </Fold>
    <Fold value="copy" icon={Copy} title="Copying" hint="Same price"><VStack gap={2}><Lines of={file.copy} />{LIBRARY}</VStack></Fold>
    <Fold value="load" icon={Wallet} title="Add money" hint="Online, cash or card">
      <VStack gap={2}><Lines of={file.load} /><Page label="My Account" href={file.account} /></VStack>
    </Fold>
    <Fold value="guest" icon={IdCard} title="Without a Unicard" hint="Only in TFDL">
      <VStack gap={2}><Lines of={file.guest} steps /><Page label="Book a library computer" href={file.book} /></VStack>
    </Fold>
  </>;
}
