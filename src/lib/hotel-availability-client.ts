import { apiRequest } from "@/lib/experience-api";
import type { ConfirmedRoomGuests } from "@/lib/room-guests";

export type RoomAvailability = {
  id: number | string;
  name: string;
  imageUrl?: string | null;
  capacity: number;
  amenities: string[];
  available: boolean | null;
  reason: string;
  estimatedTotal: number | null;
};

export type PropertyAvailability = {
  id: number;
  name: string;
  slug: string;
  location: string;
  category: string | null;
  imageUrl: string | null;
  city: string | null;
  state: string | null;
  rooms: RoomAvailability[];
};

export type AvailabilityResponse = {
  rows: PropertyAvailability[];
  currency: string;
  rateBasis: string;
  destination: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  guests: number;
};

export type PropertyAvailabilitySummary = {
  status: "available" | "unavailable" | "unknown";
  lowestTotal: number | null;
  currency: string;
  reason: string;
  rateBasis: string;
  matchedRooms: number;
};

export async function fetchHotelAvailability(
  params: {
    destination: string;
    checkIn: string;
    checkOut: string;
    rooms: number;
    guests: number;
    occupancy?: ConfirmedRoomGuests[];
  },
  signal?: AbortSignal,
): Promise<AvailabilityResponse> {
  const qs = new URLSearchParams({
    destination: params.destination.trim(),
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    rooms: String(params.rooms),
    guests: String(params.guests),
  });
  if (params.occupancy?.length) {
    qs.set("occupancy", JSON.stringify(params.occupancy));
  }
  const { data } = await apiRequest<AvailabilityResponse>(
    `public/hotel-availability?${qs.toString()}`,
    {
      ...(signal ? { signal } : {}),
    },
  );
  if (!data || !Array.isArray(data.rows)) {
    throw new Error("Availability response was incomplete.");
  }
  return data;
}

export function summarizePropertyAvailability(
  property: PropertyAvailability,
  currency: string,
  rateBasis: string,
): PropertyAvailabilitySummary {
  const rooms = Array.isArray(property.rooms) ? property.rooms : [];
  if (!rooms.length) {
    return {
      status: "unknown",
      lowestTotal: null,
      currency,
      reason: "No rooms configured for calendar check",
      rateBasis,
      matchedRooms: 0,
    };
  }
  const availableRooms = rooms.filter((r) => r.available === true);
  if (availableRooms.length > 0) {
    const totals = availableRooms
      .map((r) => r.estimatedTotal)
      .filter(
        (v): v is number =>
          typeof v === "number" && Number.isFinite(v) && v > 0,
      );
    const validCurrency = currency === "INR";
    return {
      status: "available",
      lowestTotal:
        validCurrency && totals.length > 0 ? Math.min(...totals) : null,
      currency,
      reason: availableRooms[0]?.reason || "Calendar reference only",
      rateBasis,
      matchedRooms: availableRooms.length,
    };
  }
  const unknownRoom = rooms.find((r) => r.available === null);
  if (unknownRoom) {
    return {
      status: "unknown",
      lowestTotal: null,
      currency,
      reason: unknownRoom.reason || "Calendar not confirmed",
      rateBasis,
      matchedRooms: rooms.length,
    };
  }
  return {
    status: "unavailable",
    lowestTotal: null,
    currency,
    reason: rooms[0]?.reason || "Availability or stay restrictions",
    rateBasis,
    matchedRooms: rooms.length,
  };
}
