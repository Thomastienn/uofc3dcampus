-- Anonymous usage events from src/worker.ts. No IP and no raw GPS; rows older than 90 days are dropped daily.
CREATE TABLE events (
  ts INTEGER NOT NULL,     -- server time, ms since epoch (UTC)
  device TEXT NOT NULL,    -- random id per browser (localStorage), not tied to a person
  name TEXT NOT NULL,      -- open, search, pick, route, prefs, locate, fix
  data TEXT NOT NULL,      -- the event's fields as JSON
  mobile INTEGER NOT NULL, -- 1 for a touch screen
  country TEXT             -- from Cloudflare, by IP
);
CREATE INDEX events_ts ON events (ts);
