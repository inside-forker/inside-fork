/**
 * SQL condition that limits rows to one city: `ld.city_id = 1`.
 *
 * The id comes from the cities table (lib/cities), never from user text, and
 * is checked to be a positive integer here, so it's inlined rather than passed
 * as a parameter. That keeps it a one-line addition to queries that already
 * number their parameters.
 */
export function citySql(alias: string | null, cityId: number): string {
  const id = Number(cityId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(`citySql: invalid city id ${String(cityId)}`);
  }
  return `${alias ? `${alias}.` : ""}city_id = ${id}`;
}
