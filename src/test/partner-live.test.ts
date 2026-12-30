import { describe, expect, it } from "vitest";
import { initialDestinations } from "@/lib/destination-data";
import { defaultMembershipPlans } from "@/lib/membership-data";
import { mergeLive, mergePlans } from "@/lib/partner-live";
import { initialResorts } from "@/lib/resort-data";

describe("mergeLive & mergePlans DB synchronization", () => {
  it("preserves all 5 existing properties when the first DB record is added", () => {
    const merged = mergeLive(
      { resorts: initialResorts, destinations: initialDestinations, partners: [] },
      [
        {
          id: 99,
          slug: "new-udaipur-haveli",
          name: "Udaipur Haveli (DB)",
          location: "Udaipur, Rajasthan",
          category: "Heritage Stay",
          description: "Live DB record.",
          imageUrl: "/api/public/media/11111111-1111-4111-8111-111111111111",
          logoUrl: null,
          tagline: null,
          city: "Udaipur",
          state: "Rajasthan",
          partner: true,
          rooms: [
            {
              name: "Lake Suite",
              capacity: 3,
              baseRate: 16500,
              description: "Suite with balcony",
              amenities: ["Wi-Fi", "Breakfast"],
              imageUrl: "/api/public/media/22222222-2222-4222-8222-222222222222",
            },
          ],
        },
      ],
      {
        resorts: [
          {
            id: 99,
            slug: "new-udaipur-haveli",
            name: "Udaipur Haveli (DB)",
            location: "Udaipur, Rajasthan",
            category: "Heritage Stay",
            description: "Live DB record.",
            stars: null,
            image_url: "/api/public/media/11111111-1111-4111-8111-111111111111",
          },
        ],
        destinations: [],
        network_partners: [],
      },
    );

    expect(merged.resorts).toHaveLength(6);
    expect(merged.destinations).toHaveLength(5);
    expect(merged.resorts[0]?.name).toBe("Udaipur Haveli (DB)");
    expect(merged.resorts[0]?.detail.rooms[0]?.baseRate).toBe(16500);
    expect(merged.resorts[0]?.detail.verifiedPartner).toBe(true);
    for (const orig of initialResorts) {
      expect(merged.resorts.some((r) => r.name === orig.name)).toBe(true);
    }
  });

  it("replaces a matching resort slug without duplicating it when edited in DB", () => {
    const merged = mergeLive(
      { resorts: initialResorts, destinations: initialDestinations, partners: [] },
      [],
      {
        resorts: [
          {
            id: 1,
            slug: "juna-mahal",
            name: "Juna Mahal Renamed",
            location: "Ranthambore, Rajasthan",
            category: "Heritage Stay",
            description: "Updated in Admin.",
            stars: null,
            image_url: "/api/public/media/33333333-3333-4333-8333-333333333333",
          },
        ],
        destinations: [],
        network_partners: [],
      },
    );

    expect(merged.resorts).toHaveLength(5);
    const updated = merged.resorts.find((r) => r.slug === "juna-mahal");
    expect(updated?.name).toBe("Juna Mahal Renamed");
    expect(updated?.media.src).toContain("/api/public/media/33333333-3333-4333-8333-333333333333");
  });

  it("merges DB membership plans and features cleanly and reports database source", () => {
    const result = mergePlans(defaultMembershipPlans, {
      resorts: [],
      destinations: [],
      network_partners: [],
      plans: [
        { id: 10, code: "platinum", name: "Platinum Plus", subtitle: "5 Years", price: "375000.00", badge: "Updated", featured: true },
      ],
      plan_features: [
        { id: 1, plan_id: 10, label: "Stay allowance", value: "22 stays", included: true },
        { id: 2, plan_id: 10, label: "Excluded item", value: "No", included: false },
      ],
    });

    expect(result.source).toBe("database");
    expect(result.plans[0]?.name).toBe("Platinum Plus");
    expect(result.plans[0]?.priceInr).toBe(375000);
    expect(result.plans[0]?.badge).toBe("Updated");
    expect(result.plans[0]?.features).toEqual(["Stay allowance: 22 stays"]);
  });

  it("falls back cleanly to default plans when DB returns empty", () => {
    const result = mergePlans(defaultMembershipPlans, {
      resorts: [],
      destinations: [],
      network_partners: [],
      plans: [],
    });
    expect(result.source).toBe("fallback");
    expect(result.plans).toEqual(defaultMembershipPlans);
  });
});
