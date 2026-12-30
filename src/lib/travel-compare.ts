import type { Resort } from "@/lib/resort-data";
import { hotels } from "@/lib/hotel-data";

export const MAX_HOTEL_COMPARE = 4;
export const MAX_PACKAGE_COMPARE = 3;
export const MAX_COMPARE = MAX_HOTEL_COMPARE;
export type TripSearch = {
  destination: string;
  nights: number;
  guests: number;
};
export const defaultTrip: TripSearch = {
  destination: "",
  nights: 3,
  guests: 2,
};

export function parseTripSearch(input: Record<string, unknown>): TripSearch {
  const bounded = (
    value: unknown,
    min: number,
    max: number,
    fallback: number,
  ) => {
    if (typeof value !== "string" && typeof value !== "number") return fallback;
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  };
  return {
    destination:
      typeof input["destination"] === "string"
        ? input["destination"].trim().slice(0, 80)
        : "",
    nights: bounded(input["nights"], 1, 14, 3),
    guests: bounded(input["guests"], 1, 6, 2),
  };
}

export function nightlyReference(resort: Resort): number | null {
  if (resort.id.startsWith("partner-")) return null;
  return (
    hotels.find(
      (hotel) => hotel.name.toLowerCase() === resort.name.toLowerCase(),
    )?.price ?? null
  );
}

export function stayEstimate(resort: Resort, trip: TripSearch): number | null {
  const nightly = nightlyReference(resort);
  return nightly !== null && trip.guests <= 2 ? nightly * trip.nights : null;
}

export function matchingResorts(resorts: Resort[], destination: string) {
  const term = destination.trim().toLowerCase();
  if (!term) return resorts;
  return resorts.filter((r) =>
    [r.name, r.region, r.location, ...r.tags].some((v) =>
      v.toLowerCase().includes(term),
    ),
  );
}

export function toggleCompare(
  ids: string[],
  id: string,
  limit: number = MAX_HOTEL_COMPARE,
): string[] {
  if (ids.includes(id)) return ids.filter((v) => v !== id);
  return ids.length < limit ? [...ids, id] : ids;
}
