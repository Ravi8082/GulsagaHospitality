import {
  defaultTrip,
  nightlyReference,
  parseTripSearch,
  type TripSearch,
} from "@/lib/travel-compare";
import { addCalendarDays } from "@/lib/hotel-home-search";
import type { Resort } from "@/lib/resort-data";
import {
  parseRoomGuests,
  roomTotals,
  type ConfirmedRoomGuests,
} from "@/lib/room-guests";

export type MarketKind = "hotels";
export type MarketSearch = TripSearch & {
  kind?: MarketKind;
  destination: string;
  date: string;
  rooms: number;
  checkout: string;
  category: string;
  occupancy?: ConfirmedRoomGuests[];
};

export const hotelMarketDefaults: MarketSearch = {
  ...defaultTrip,
  kind: "hotels",
  date: "",
  rooms: 1,
  checkout: "",
  category: "",
};
export const defaultMarket: MarketSearch = hotelMarketDefaults;

export function normalizePlace(value: string) {
  // Preserve Unicode letters, combining marks (Devanagari matras etc.), and digits
  return value
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/हिमाचल\s+प्रदेश|हिमाचल/gu, "himachal")
    .replace(/राजस्थान/gu, "rajasthan")
    .replace(/गोवा/gu, "goa")
    .replace(/केरल/gu, "kerala")
    .replace(/उत्तराखंड|उत्तराखण्ड/gu, "uttarakhand")
    .replace(/रणथंभौर|रणथम्बोर|सवाई\s+माधोपुर/gu, "ranthambore")
    .replace(/जूना\s+महल/gu, "juna mahal")
    .replace(/जयपुर/gu, "jaipur")
    .replace(/उदयपुर/gu, "udaipur")
    .replace(/मनाली/gu, "manali")
    .replace(/नैनीताल/gu, "nainital")
    .replace(/\b(?:rajathan|rajsthan|rajasthan)\b/g, "rajasthan")
    .replace(
      /\b(?:ranthambhor|ranthambore|ranthambhore|sawai madhopur)\b/g,
      "ranthambore",
    )
    .replace(/\b(?:himanchal|himachal pradesh)\b/g, "himachal");
}

export function placeMatches(query: string, candidates: string[]) {
  const raw = query.trim();
  if (!raw) return true;
  const terms = normalizePlace(raw).split(" ").filter(Boolean);
  if (terms.length === 0) return false;
  const hay = normalizePlace(candidates.join(" "));
  return terms.every((t) => hay.includes(t));
}

export function parseMarketSearch(
  input: Record<string, unknown>,
): MarketSearch {
  const trip = parseTripSearch(input);
  const proposedDate = typeof input["date"] === "string" ? input["date"] : "";
  const parsed = new Date(proposedDate + "T00:00:00Z");
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(proposedDate) &&
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === proposedDate
      ? proposedDate
      : "";
  const proposedRooms = Number(input["rooms"]);
  const rooms =
    Number.isInteger(proposedRooms) && proposedRooms >= 1 && proposedRooms <= 3
      ? Math.min(proposedRooms, trip.guests)
      : 1;
  const checkout = date ? addCalendarDays(date, trip.nights) : "";
  const occupancy = parseRoomGuests(input["occupancy"]);
  const groups = occupancy ? roomTotals(occupancy) : null;
  const category =
    typeof input["category"] === "string"
      ? input["category"].trim().slice(0, 60)
      : "";

  // Retired kind/offerId/agentId values are intentionally ignored and normalized to hotels.
  return {
    ...trip,
    kind: "hotels",
    date,
    rooms: groups?.rooms ?? rooms,
    guests: groups?.guests ?? trip.guests,
    checkout,
    category,
    ...(occupancy ? { occupancy } : {}),
  };
}

export type MarketHotel = Resort & { demoHotel?: true; demoRate?: number };

const sampleHotelSeeds = [
  {
    id: "demo-jaipur-heritage",
    name: "Jaipur Heritage Stay (sample)",
    region: "Rajasthan",
    city: "Jaipur",
    style: "Heritage Stay",
    rate: 4800,
    features: ["Breakfast", "Wi-Fi", "Family rooms", "Restaurant"],
  },
  {
    id: "demo-ranthambore-lodge",
    name: "Ranthambore Nature Lodge (sample)",
    region: "Rajasthan",
    city: "Ranthambore",
    style: "Hill Retreat",
    rate: 6200,
    features: ["Breakfast", "Restaurant", "Safari assistance", "Parking"],
  },
  {
    id: "demo-udaipur-lake",
    name: "Udaipur Lakeside Retreat (sample)",
    region: "Rajasthan",
    city: "Udaipur",
    style: "Lakeside Stay",
    rate: 7400,
    features: ["Breakfast", "Pool", "Restaurant", "Wi-Fi"],
  },
  {
    id: "demo-goa-villa",
    name: "Goa Garden Villa (sample)",
    region: "Goa",
    city: "Candolim",
    style: "Private Villas",
    rate: 4900,
    features: ["Wi-Fi", "Pool", "Parking"],
  },
  {
    id: "demo-manali-retreat",
    name: "Manali Valley Inn (sample)",
    region: "Himachal",
    city: "Manali",
    style: "Mountain View",
    rate: 5300,
    features: ["Breakfast", "Wi-Fi", "Restaurant"],
  },
  {
    id: "demo-kerala-resort",
    name: "Kumarakom Garden Stay (sample)",
    region: "Kerala",
    city: "Kumarakom",
    style: "Wellness & Spa",
    rate: 6800,
    features: ["Breakfast", "Pool", "Wellness & Spa"],
  },
  {
    id: "demo-nainital-hotel",
    name: "Nainital Pine Lodge (sample)",
    region: "Uttarakhand",
    city: "Nainital",
    style: "Hill Retreat",
    rate: 4300,
    features: ["Breakfast", "Wi-Fi", "Parking"],
  },
];

export function marketHotelInventory(
  resorts: Resort[],
  includeDemo: boolean,
): MarketHotel[] {
  if (!includeDemo) return resorts;
  const demo = sampleHotelSeeds.flatMap((h): MarketHotel[] => {
    const base = resorts.find(
      (r) => r.region.toLowerCase() === h.region.toLowerCase(),
    );
    if (!base) return [];
    return [
      {
        id: h.id,
        name: h.name,
        region: h.region,
        location: `${h.city}, ${h.region}`,
        description:
          "Sample property listing for comparing stays. Photograph is illustrative destination scenery.",
        tags: [h.style, "Sample listing"],
        media: base.media,
        detail: {
          category: h.style,
          longDescription:
            "Sample listing only; confirm real property availability with Gulsaga.",
          gallery: [base.media],
          video: null,
          verifiedPartner: false,
          rooms: [],
          amenities: h.features,
          experiences: ["Local sightseeing"],
          nearbyAttractions: [],
          howToReach: "Confirm transport after receiving a written quote.",
          membershipBenefits: [],
        },
        demoHotel: true,
        demoRate: h.rate,
      },
    ];
  });
  return [...resorts, ...demo];
}

export function matchingHotels<T extends Resort>(
  resorts: T[],
  query: string,
): T[] {
  return resorts.filter((r) =>
    placeMatches(query, [
      r.name,
      r.location,
      r.region,
      r.detail.category,
      ...r.tags,
    ]),
  );
}

export function marketNightly(h: MarketHotel) {
  return h.demoHotel ? (h.demoRate ?? null) : nightlyReference(h);
}

export function marketRoomEstimate(
  h: MarketHotel,
  trip: TripSearch & { rooms?: number; occupancy?: ConfirmedRoomGuests[] },
) {
  const rate = marketNightly(h);
  return rate !== null &&
    trip.guests <= 2 &&
    (trip.rooms ?? 1) === 1 &&
    !trip.occupancy?.some((r) => r.childAges.length > 0)
    ? rate * trip.nights
    : null;
}

export function hotelMatchesCategory(
  resort: Resort,
  category: string,
): boolean {
  const needle = category.trim().toLowerCase();
  if (!needle) return true;
  const hay = [resort.detail.category, ...resort.tags, resort.description]
    .join(" ")
    .toLowerCase();
  if (needle.includes("heritage"))
    return hay.includes("heritage") || hay.includes("royal");
  if (needle.includes("beach") || needle.includes("villa"))
    return hay.includes("beach") || hay.includes("villa");
  if (needle.includes("hill") || needle.includes("mountain"))
    return hay.includes("hill") || hay.includes("mountain");
  if (needle.includes("lake") || needle.includes("wellness"))
    return (
      hay.includes("lake") ||
      hay.includes("wellness") ||
      hay.includes("backwater")
    );
  return hay.includes(needle);
}
