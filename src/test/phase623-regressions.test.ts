import { describe, expect, it } from "vitest";
import { initialLabelForCategory, resolveLegacyCategory } from "@/routes/contact";
import type { ContactInquiryCategory } from "@/lib/home-content";

const sampleCategories: ContactInquiryCategory[] = [
  { label: "Resort Bookings", description: "Stays", icon: "bed" },
  { label: "Membership Inquiry", description: "Plans", icon: "crown" },
  { label: "Destination Weddings", description: "Weddings", icon: "rings" },
  { label: "Partnerships", description: "Hotels", icon: "handshake" },
];

describe("Phase 6.2.3 Art Residency enquiry routing regression", () => {
  it("never matches 'Partnerships' for legacy Art Residency Enquiry URL", () => {
    const resolved = resolveLegacyCategory({ hotel: "Art Residency Enquiry" });
    expect(resolved.category).toBe("art-residency");
    expect(resolved.realHotel).toBe("");
    const label = initialLabelForCategory(resolved.category, sampleCategories);
    expect(label).toBe("Art Residency");
    expect(label).not.toBe("Partnerships");
  });

  it("matches 'Destination Weddings' for legacy wedding URL", () => {
    const resolved = resolveLegacyCategory({ hotel: "Destination wedding enquiry" });
    expect(resolved.category).toBe("destination-weddings");
    expect(initialLabelForCategory(resolved.category, sampleCategories)).toBe("Destination Weddings");
  });

  it("preserves real hotel name and routes to Resort Bookings", () => {
    const resolved = resolveLegacyCategory({ hotel: "Juna Mahal" });
    expect(resolved.category).toBe("stay");
    expect(resolved.realHotel).toBe("Juna Mahal");
    expect(initialLabelForCategory(resolved.category, sampleCategories)).toBe("Resort Bookings");
  });
});
