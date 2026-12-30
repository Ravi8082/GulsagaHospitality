import { describe, expect, it } from "vitest";
import { isSamplePublicResort, isVerifiedPublicResort } from "@/lib/partner-live";
import { hotelMarketDefaults, parseMarketSearch } from "@/lib/travel-marketplace";

function formatSummaryBar(trip: ReturnType<typeof parseMarketSearch>) {
  const datePart =
    trip.date && trip.checkout
      ? `${trip.date} – ${trip.checkout} · ${trip.nights} ${trip.nights === 1 ? "night" : "nights"}`
      : "Flexible dates";
  return `${trip.destination.trim() || "All destinations"} · ${datePart} · ${trip.guests} guests`;
}

describe("Phase 6.2.2 undated summary & shared verification regression tests", () => {
  it("never infers '3 nights' when dates are unset", () => {
    const trip = parseMarketSearch({});
    expect(trip.date).toBe("");
    expect(trip.checkout).toBe("");
    const summary = formatSummaryBar(trip);
    expect(summary).toBe("All destinations · Flexible dates · 2 guests");
    expect(summary).not.toMatch(/3\s+nights/i);
  });

  it("uses hotelMarketDefaults without pre-filled dates", () => {
    expect(hotelMarketDefaults.date).toBe("");
    expect(hotelMarketDefaults.checkout).toBe("");
  });

  it("computes 2 nights accurately when valid dates are supplied", () => {
    const trip = parseMarketSearch({ date: "2027-01-10", nights: 2, guests: 4, rooms: 2 });
    expect(trip.date).toBe("2027-01-10");
    expect(trip.checkout).toBe("2027-01-12");
    expect(formatSummaryBar(trip)).toContain("2 nights");
  });

  it("never marks [SAMPLE] or previewOnly properties as verified", () => {
    const sample = {
      name: "Juna Mahal",
      description: "[SAMPLE] Heritage courtyard stay",
      detail: {
        category: "Heritage",
        longDescription: "Sample details",
        gallery: [],
        video: null,
        verifiedPartner: true,
        rooms: [],
        amenities: [],
        experiences: [],
        nearbyAttractions: [],
        howToReach: "",
        membershipBenefits: [],
      },
    };
    expect(isSamplePublicResort(sample)).toBe(true);
    expect(isVerifiedPublicResort(sample)).toBe(false);
  });

  it("allows a verified non-sample property fixture", () => {
    const verified = {
      name: "Verified Heritage Stay",
      description: "Published partner property with confirmed facilities",
      detail: {
        category: "Heritage",
        longDescription: "Confirmed details",
        gallery: [],
        video: null,
        verifiedPartner: true,
        rooms: [{ name: "Suite", capacity: "2", description: "", amenities: [], previewOnly: false, image: { src: "", name: "", type: "image" as const } }],
        amenities: [],
        experiences: [],
        nearbyAttractions: [],
        howToReach: "",
        membershipBenefits: [],
      },
    };
    expect(isSamplePublicResort(verified)).toBe(false);
    expect(isVerifiedPublicResort(verified)).toBe(true);
  });
});
