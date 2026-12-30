import { describe, expect, it } from "vitest";
import { initialResorts } from "@/lib/resort-data";
import { summarizePropertyAvailability } from "@/lib/hotel-availability-client";
import { mergeLive } from "@/lib/partner-live";
import {
  hotelMatchesCategory,
  marketHotelInventory,
  marketRoomEstimate,
  matchingHotels,
  normalizePlace,
  parseMarketSearch,
  placeMatches,
} from "@/lib/travel-marketplace";

describe("Gulsaga hotel-only discovery & retired travel agent redirects", () => {
  it("preserves all five default resort records and their categories", () => {
    expect(initialResorts.map((r) => r.id)).toEqual([
      "palace-belvedere",
      "raht-aashyana",
      "juna-mahal",
      "manuallaya",
      "kumarakom-lake-resort",
    ]);
    expect(hotelMatchesCategory(initialResorts[2]!, "Heritage stays")).toBe(true);
    expect(hotelMatchesCategory(initialResorts[1]!, "Beach villas")).toBe(true);
    expect(hotelMatchesCategory(initialResorts[3]!, "Hill retreats")).toBe(true);
    expect(hotelMatchesCategory(initialResorts[4]!, "Lakeside stays")).toBe(true);
    expect(hotelMatchesCategory(initialResorts[0]!, "Mountain View")).toBe(true);
  });

  it("normalizes retired kind/offerId/agentId search params safely to hotels", () => {
    const fromAgents = parseMarketSearch({
      kind: "agents",
      destination: "Goa",
      date: "2027-01-10",
      offerId: "old-offer-123",
      agentId: "old-agent-456",
    });
    expect(fromAgents.kind).toBe("hotels");
    expect(fromAgents.destination).toBe("Goa");
    expect(fromAgents.date).toBe("2027-01-10");
    expect("offerId" in fromAgents).toBe(false);
    expect("agentId" in fromAgents).toBe(false);
  });

  it("preserves Unicode scripts and supports Hindi place queries without matching everything", () => {
    expect(normalizePlace("हिमाचल")).toBe("himachal");
    expect(matchingHotels(initialResorts, "हिमाचल").map((r) => r.id)).toEqual(["manuallaya"]);
    expect(matchingHotels(initialResorts, "राज्स्थान").length).toBe(0);
    expect(matchingHotels(initialResorts, "Rajsthan").map((r) => r.id)).toEqual(["juna-mahal"]);
    expect(matchingHotels(initialResorts, "आसाम")).toEqual([]);
    expect(placeMatches("!!!", ["Goa", "Rajasthan"])).toBe(false);
    expect(placeMatches("   ", ["Goa"])).toBe(true);
  });

  it("does not invent available dates and validates multi-room child ages including 0", () => {
    expect(parseMarketSearch({ kind: "packages", date: "2026-02-31", guests: 80 })).toMatchObject({
      kind: "hotels",
      date: "",
      guests: 2,
    });
    const occ = [
      { adults: 2, childAges: [0] },
      { adults: 2, childAges: [9] },
      { adults: 2, childAges: [] },
    ];
    const parsed = parseMarketSearch({ destination: "Rajasthan", category: "Heritage stays", occupancy: occ });
    expect(parsed.rooms).toBe(3);
    expect(parsed.guests).toBe(8);
    expect(parsed.category).toBe("Heritage stays");
    expect(parsed.occupancy).toEqual(occ);
  });

  it("includes clearly marked sample hotels only in preview mode", () => {
    const real = matchingHotels(marketHotelInventory(initialResorts, false), "Rajasthan");
    const demo = matchingHotels(marketHotelInventory(initialResorts, true), "Rajasthan");
    expect(real).toHaveLength(1);
    expect(demo).toHaveLength(4);
    expect(demo.filter((d) => d.demoHotel)).toHaveLength(3);
    expect(
      marketRoomEstimate(demo.find((d) => d.id === "demo-jaipur-heritage")!, {
        destination: "",
        nights: 3,
        guests: 2,
      }),
    ).toBe(14400);
  });

  it("distinguishes available, unavailable, unknown calendar and currency mismatch", () => {
    const base = {
      id: 1,
      name: "Test Stay",
      slug: "test-stay",
      location: "Goa",
      category: "Resort",
      imageUrl: null,
      city: "Goa",
      state: "Goa",
    };
    expect(
      summarizePropertyAvailability(
        { ...base, rooms: [{ id: 1, name: "Deluxe", capacity: 2, amenities: [], available: true, reason: "", estimatedTotal: 15000 }] },
        "INR",
        "Calendar reference",
      ),
    ).toMatchObject({ status: "available", lowestTotal: 15000 });
    expect(
      summarizePropertyAvailability(
        { ...base, rooms: [{ id: 1, name: "Deluxe", capacity: 2, amenities: [], available: true, reason: "", estimatedTotal: 15000 }] },
        "USD",
        "Calendar reference",
      ),
    ).toMatchObject({ status: "available", lowestTotal: null });
    expect(
      summarizePropertyAvailability(
        { ...base, rooms: [{ id: 1, name: "Deluxe", capacity: 2, amenities: [], available: null, reason: "Unknown", estimatedTotal: null }] },
        "INR",
        "Calendar reference",
      ).status,
    ).toBe("unknown");
    expect(
      summarizePropertyAvailability(
        { ...base, rooms: [{ id: 1, name: "Deluxe", capacity: 2, amenities: [], available: false, reason: "Stop sell", estimatedTotal: null }] },
        "INR",
        "Calendar reference",
      ).status,
    ).toBe("unavailable");
  });

  it("does not falsely verify partner listings when partner flag is absent", () => {
    const out = mergeLive(
      { resorts: [], destinations: [], partners: [] },
      [
        {
          id: 99,
          name: "Unverified Sample",
          slug: "unverified-sample",
          location: "Jaipur, Rajasthan",
          category: "Hotel",
          description: null,
          imageUrl: null,
          logoUrl: null,
          tagline: "Verified stay",
          city: "Jaipur",
          state: "Rajasthan",
        },
      ],
    );
    expect(out.resorts[0]?.detail.verifiedPartner).toBe(false);
  });
});
