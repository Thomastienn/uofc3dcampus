/** A row's second line and, where it has one, the distance search put in it (map/places/amenities.ts away), for the row's end; not what it is
 *  from ("35 m from ICT"), which the list says once. */
export function cutAway(sub: string): { sub: string; away?: string } {
  const m = /(?:^| · )(\d+ m)(?: from [^·]+)?(?= · |$)/.exec(sub);
  return m ? { sub: sub.slice(0, m.index) + sub.slice(m.index + m[0].length), away: m[1] } : { sub };
}
