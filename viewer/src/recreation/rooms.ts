// The recreation pages the Worker reads (read.ts) and the place in data/places.json each room they name is. Pure.

/** Each page by the name /api/recreation has its answer under. */
export const URLS = {
  gyms: "https://schedules.oval.ucalgary.ca/KnesGyms.aspx",
  studios: "https://schedules.oval.ucalgary.ca/KnesStudios.aspx",
  skating: "https://schedules.oval.ucalgary.ca/RecreationalSkating.aspx",
  track: "https://schedules.active-living.ucalgary.ca/KnesOpenTrackTimes.aspx",
  pool: "https://active-living.ucalgary.ca/facilities/aquatic-centre/pool-schedule-hours",
};
export type SourceId = keyof typeof URLS;
export const SOURCES = Object.keys(URLS) as SourceId[];

/** A page's name for a room, to its place id and which part of that place it is. */
export const ROOMS: Partial<Record<SourceId, Record<string, [place: string, part?: string]>>> = {
  // the gyms page groups East, Centre and West under Jack Simpson in its own filter
  gyms: {
    "Red Gym": ["red-gym-kna"], "Gold Gym": ["gold-gym-kna"], "Jack Simpson Gym": ["jack-simpson-gym-knb"],
    "JS-East": ["jack-simpson-gym-knb", "east part"], "JS-Centre": ["jack-simpson-gym-knb", "centre part"], "JS-West": ["jack-simpson-gym-knb", "west part"],
  },
  skating: { "Oval Ice": ["olympic-oval-oo", "oval ice"], "Short Track Ice": ["olympic-oval-oo", "short track ice"], "Hockey Ice": ["olympic-oval-oo", "hockey ice"] },
  // "Fitness Centre and Track: KNB 155" (sessions.ts STUDENTS); the track is its upper level (Active Living's running track page)
  track: { "KIN Track 1-2": ["fitness-centre-knb", "inside lanes 1-2"], "KIN Track 3-6": ["fitness-centre-knb", "outside lanes 3-6"] },
  pool: { "Aquatic Centre": ["aquatic-centre-kna"] },
};

/** The page a place's drop-in times are on; undefined for a place with none. */
export const sourceOf = (place: string): SourceId | undefined => SOURCES.find((s) => Object.values(ROOMS[s] ?? {}).some(([id]) => id === place));
