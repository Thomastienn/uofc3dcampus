// The About tab: whose app it is, a way to say what is wrong, what it sends, where its data is from, and the pages without the map.
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChartColumn, Code, ExternalLink, FileText, Flag, MapIcon, MapPin, Search, Send, ShieldCheck, WifiOff, type LucideIcon } from "lucide-react";
import icon from "../../../../icon.svg";
import { OSM, PLANS } from "../../../campus/facts/placeSources";
import type { Credit } from "../../../map/places/amenities";
import { report } from "../../../report/live";
import { size } from "../../Header";
import type { UIState } from "../../store";
import { Details } from "../controls/rows";

/** Sources whose content the map shows; amenity and place credits come with amenities.json and places.json. */
const MAP_CREDITS: Credit[] = [
  PLANS,
  OSM,
  { what: "Ground heights", source: "NRCan HRDEM, LiDAR Calgary West 2020 (Open Government Licence – Canada)", url: "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b" },
  { what: "Building heights", source: "City of Calgary Open Data, 3D Buildings – Citywide (Open Government Licence – City of Calgary)", url: "https://data.calgary.ca/d/cchr-krqg" },
  { what: "Tree species", source: "City of Calgary Open Data, Public Trees (Open Data Terms of Use)", url: "https://data.calgary.ca/d/tfs4-3wwa" },
  { what: "Tree bark", source: "Poly Haven, Charlotte Baglioni and Dimitrios Savva (CC0)", url: "https://polyhaven.com/textures/bark" },
  { what: "Concrete, pebbles and gravel on walls and roofs", source: "Poly Haven, Charlotte Baglioni, Dario Barresi, Dimitrios Savva and Jenelle van Heerden (CC0)", url: "https://polyhaven.com/textures" },
  { what: "Rain stains on walls", source: "ambientCG, Leaking 001, 004 and 008 (CC0). Where stains, dried ponds and mended spots lie on walls and roofs is made up", url: "https://ambientcg.com/list?q=leaking" },
  { what: "Clouds", source: "Poly Haven, Greg Zaal and Jarod Guest (CC0)", url: "https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky" },
  { what: "Track, road paint and street furniture: places", source: "City of Calgary aerial photos, 2025 and Sep 2026; looks after Google Street View by UC Geospatial, 2026. Small things such as vents, lids and parked bikes are mostly placed by guess", url: "https://maps.calgary.ca/" },
  { what: "When the buses and CTrains on the map run", source: "City of Calgary Open Data, Calgary Transit Scheduling Data (Open Data Terms of Use)", url: "https://data.calgary.ca/d/npk7-z3bj" },
  { what: "Satellite imagery", source: "Esri, Maxar, Earthstar Geographics, and the GIS User Community", url: "https://www.esri.com/en-us/legal/terms/data-attributions" },
  { what: "Stars", source: "Bright Star Catalogue, 5th Revised Ed. (Hoffleit and Warren, 1991)", url: "http://tdc-www.harvard.edu/catalogs/bsc5.html" },
  { what: "Weather: snow on the ground, clouds, wind, and routes in the cold", source: "Weather data by Open-Meteo.com (CC BY 4.0)", url: "https://open-meteo.com/" },
  { what: "Weather warnings and air quality", source: "Environment Canada", url: "https://weather.gc.ca/" },
  { what: "Air quality near campus", source: "City of Calgary Open Data (Open Data Terms of Use)", url: "https://data.calgary.ca/d/g9s5-qhu5" },
  { what: "What words mean, for search", source: "Minish Lab, potion-base-32M, distilled from BAAI bge-base-en-v1.5 (MIT)", url: "https://huggingface.co/minishlab/potion-base-32M" },
  { what: "The most common English words, for search", source: "wordfreq, Robyn Speer (CC BY-SA 4.0)", url: "https://github.com/rspeer/wordfreq" },
];
/** What each thing on the map is from: a tap on a row opens its source. */
const Credits = ({ of }: { of: Credit[] }) => (
  <List density="compact" edge="flush">
    {of.map((c) => <ListItem key={`${c.what} ${c.url}`} href={c.url} target="_blank" rel="noopener noreferrer" label={<Text>{c.what}</Text>}
      description={<Text type="supporting" color="secondary">{c.source}</Text>} endContent={<ExternalLink size={16} aria-hidden />} />)}
  </List>
);
/** What leaves the device and what does not (../../../../../PRODUCT.md, Privacy). */
const PRIVACY: [LucideIcon, string][] = [
  [Search, "Searches and routes are worked out on your device. We never keep them."],
  [Send, "Reports, notes, room bookings and a shared location go out only when you send them."],
  [ChartColumn, "Cloudflare counts visits and browsers, without cookies. Weather comes straight from Open-Meteo, which sees your IP address."],
  [WifiOff, "Works offline: download the whole campus in Settings, Map. Live things, like events and weather, need a connection."],
];

export const AboutTab = ({ s }: { s: UIState }) => (
  <>
    <VStack gap={3} paddingBlockStart={2} paddingBlockEnd={3}>
      <HStack gap={3} vAlign="center">
        <img src={icon} alt="" width={48} height={48} />
        <StackItem size="fill"><VStack>
          <Text weight="semibold">UofC Map</Text>
          <Text color="secondary">A student project independent of the University of Calgary. The university does not endorse it.</Text>
        </VStack></StackItem>
      </HStack>
      <Button size={size} label="Report a problem or idea" icon={<Flag size={16} />} onClick={() => report.open()} />
    </VStack>
    <Divider />
    <Details title="Privacy" icon={ShieldCheck}>
      {PRIVACY.map(([Icon, say]) => (
        <HStack key={say} gap={3} vAlign="start">
          <Icon size={20} aria-hidden className="ui-fold-icon" />
          <StackItem size="fill"><Text>{say}</Text></StackItem>
        </HStack>
      ))}
      <List density="compact" edge="flush">
        <ListItem href="https://github.com/Thomastienn/uofc3dcampus" target="_blank" rel="noopener noreferrer" label={<HStack gap={3} vAlign="center"><Code size={20} aria-hidden className="ui-fold-icon" /><Text>Open source: check the code yourself</Text></HStack>}
          endContent={<ExternalLink size={16} aria-hidden />} />
      </List>
    </Details>
    <Divider />
    <Details title="Map data" hint={`${MAP_CREDITS.length} sources`} icon={MapIcon}><Credits of={MAP_CREDITS} /></Details>
    {s.credits.length > 0 && <>
      <Divider />
      <Details title="Buildings and places" hint={`${s.credits.length} sources`} icon={MapPin}><Credits of={s.credits} /></Details>
    </>}
    <Divider />
    <List density="balanced" edge="flush">
      <ListItem href="/buildings/" label={<HStack gap={3} vAlign="center"><FileText size={20} aria-hidden className="ui-fold-icon" /><Text weight="medium">Without the map</Text></HStack>}
        endContent={<HStack gap={2} vAlign="center"><Text color="secondary">Plain pages</Text><ExternalLink size={16} aria-hidden /></HStack>} />
    </List>
  </>
);
