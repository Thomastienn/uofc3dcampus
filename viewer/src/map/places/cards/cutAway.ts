/** A row's second line and, where it has one, the distance search put in it (map/places/amenities.ts away), for the row's end. from: what it is
 *  measured from, where that is said ("35 m from ICT"): the list says it once. */
export function cutAway(sub: string): { sub: string; away?: string; from?: string } {
  const m = /(?:^| · )(\d+ m)(?: from ([^·]+?))?(?= · |$)/.exec(sub);
  return m ? { sub: sub.slice(0, m.index) + sub.slice(m.index + m[0].length), away: m[1], ...(m[2] && { from: m[2] }) } : { sub };
}
