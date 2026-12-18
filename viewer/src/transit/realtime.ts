// GTFS-Realtime FeedMessage decoding (gtfs-realtime.proto, version 2.0) on pb.ts: vehicle positions, trip updates and service
// alerts, every field the spec has. Pure; the Worker (read.ts) reads Calgary Transit's three feeds with it.
import { f32, f64, fields, int, str, type Field } from "./pb.ts";

export interface TripDescriptor { trip_id?: string; route_id?: string; direction_id?: number; start_time?: string; start_date?: string; schedule_relationship?: number }
export interface VehicleDescriptor { id?: string; label?: string; license_plate?: string }
export interface Position { latitude: number; longitude: number; bearing?: number; odometer?: number; speed?: number }
export interface VehiclePosition { trip?: TripDescriptor; vehicle?: VehicleDescriptor; position?: Position; current_stop_sequence?: number;
  stop_id?: string; current_status?: number; timestamp?: number; congestion_level?: number; occupancy_status?: number; occupancy_percentage?: number }
export interface StopTimeEvent { delay?: number; time?: number; uncertainty?: number }
export interface StopTimeUpdate { stop_sequence?: number; stop_id?: string; arrival?: StopTimeEvent; departure?: StopTimeEvent; schedule_relationship?: number }
export interface TripUpdate { trip?: TripDescriptor; vehicle?: VehicleDescriptor; stop_time_update: StopTimeUpdate[]; timestamp?: number; delay?: number }
export interface EntitySelector { agency_id?: string; route_id?: string; route_type?: number; trip?: TripDescriptor; stop_id?: string; direction_id?: number }
export interface Translation { text: string; language?: string }
export interface Alert { active_period: { start?: number; end?: number }[]; informed_entity: EntitySelector[]; cause?: number; effect?: number;
  url?: Translation[]; header_text?: Translation[]; description_text?: Translation[]; severity_level?: number }
export interface FeedEntity { id: string; is_deleted?: boolean; trip_update?: TripUpdate; vehicle?: VehiclePosition; alert?: Alert }
export interface FeedMessage { header: { gtfs_realtime_version?: string; incrementality?: number; timestamp?: number }; entity: FeedEntity[] }

type Read<T> = (b: Uint8Array) => T;
/** A message reader from a table of field number -> [name, how to read it, repeated?]; unknown fields are skipped. */
function message<T>(spec: Record<number, [string, (f: Field) => unknown, boolean?]>): Read<T> {
  const lists = Object.values(spec).filter(([, , many]) => many).map(([k]) => k);
  return (b) => {
    const o: Record<string, unknown> = {};
    for (const k of lists) o[k] = [];
    for (const f of fields(b)) {
      const s = spec[f.n];
      if (!s) continue;
      const v = s[1](f);
      if (s[2]) (o[s[0]] as unknown[]).push(v);
      else o[s[0]] = v;
    }
    return o as T;
  };
}
const num = (f: Field) => f.v, s = str, bool = (f: Field) => f.v !== 0;
const sub = <T>(r: Read<T>) => (f: Field) => r(f.bytes!);

const trip = message<TripDescriptor>({ 1: ["trip_id", s], 2: ["start_time", s], 3: ["start_date", s], 4: ["schedule_relationship", num], 5: ["route_id", s], 6: ["direction_id", num] });
const vehicleDesc = message<VehicleDescriptor>({ 1: ["id", s], 2: ["label", s], 3: ["license_plate", s] });
const position = message<Position>({ 1: ["latitude", f32], 2: ["longitude", f32], 3: ["bearing", f32], 4: ["odometer", f64], 5: ["speed", f32] });
const vehicle = message<VehiclePosition>({ 1: ["trip", sub(trip)], 8: ["vehicle", sub(vehicleDesc)], 2: ["position", sub(position)],
  3: ["current_stop_sequence", num], 7: ["stop_id", s], 4: ["current_status", num], 5: ["timestamp", num], 6: ["congestion_level", num],
  9: ["occupancy_status", num], 10: ["occupancy_percentage", num] });
const event = message<StopTimeEvent>({ 1: ["delay", int], 2: ["time", num], 3: ["uncertainty", int] });
const stu = message<StopTimeUpdate>({ 1: ["stop_sequence", num], 4: ["stop_id", s], 2: ["arrival", sub(event)], 3: ["departure", sub(event)], 5: ["schedule_relationship", num] });
const tripUpdate = message<TripUpdate>({ 1: ["trip", sub(trip)], 3: ["vehicle", sub(vehicleDesc)], 2: ["stop_time_update", sub(stu), true], 4: ["timestamp", num], 5: ["delay", int] });
const range = message<{ start?: number; end?: number }>({ 1: ["start", num], 2: ["end", num] });
const selector = message<EntitySelector>({ 1: ["agency_id", s], 2: ["route_id", s], 3: ["route_type", int], 4: ["trip", sub(trip)], 5: ["stop_id", s], 6: ["direction_id", num] });
const translation = message<Translation>({ 1: ["text", s], 2: ["language", s] });
const translated = (f: Field) => message<{ t: Translation[] }>({ 1: ["t", sub(translation), true] })(f.bytes!).t;
const alert = message<Alert>({ 1: ["active_period", sub(range), true], 5: ["informed_entity", sub(selector), true], 6: ["cause", num], 7: ["effect", num],
  8: ["url", translated], 10: ["header_text", translated], 11: ["description_text", translated], 14: ["severity_level", num] });
const entity = message<FeedEntity>({ 1: ["id", s], 2: ["is_deleted", bool], 3: ["trip_update", sub(tripUpdate)], 4: ["vehicle", sub(vehicle)], 5: ["alert", sub(alert)] });
const header = message<FeedMessage["header"]>({ 1: ["gtfs_realtime_version", s], 2: ["incrementality", num], 3: ["timestamp", num] });

/** The trip an entity's bytes are about (its trip_update or vehicle), read without decoding the rest. */
function tripOf(b: Uint8Array) {
  const about = fields(b).find((f) => f.n === 3 || f.n === 4)?.bytes, t = about && fields(about, 1).find((f) => f.n === 1)?.bytes;
  return t && trip(t);
}

/** A GTFS-Realtime feed's bytes as plain objects. Throws on bytes that are not protobuf. want: entities about other trips are
 *  left out, undecoded (most of the city's are not on the map, and the Worker pays for each ms); cancelled: the feed says so. */
export function feed(b: Uint8Array, want?: (trip: string, cancelled: boolean) => boolean): FeedMessage {
  const keep = (f: Field) => {
    const t = want && f.n === 2 ? tripOf(f.bytes!) : undefined;
    return t?.trip_id === undefined || want!(t.trip_id, t.schedule_relationship === 3);
  };
  const all = fields(b).filter(keep);
  return { header: header(all.find((f) => f.n === 1)?.bytes ?? new Uint8Array()), entity: all.filter((f) => f.n === 2).map((f) => entity(f.bytes!)) };
}
