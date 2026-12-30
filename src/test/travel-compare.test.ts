import { describe, expect, it } from "vitest";
import { initialResorts } from "@/lib/resort-data";
import {
  MAX_HOTEL_COMPARE,
  MAX_PACKAGE_COMPARE,
  matchingResorts,
  parseTripSearch,
  stayEstimate,
  toggleCompare,
} from "@/lib/travel-compare";

describe("Travel comparison", () => {
  it("sanitises invalid query parameters", () =>
    expect(parseTripSearch({ destination: 42, nights: -1, guests: 7 })).toEqual({
      destination: "",
      nights: 3,
      guests: 2,
    }));

  it("matches destination and resort name", () => {
    expect(matchingResorts(initialResorts, "Goa").map((r) => r.id)).toEqual(["raht-aashyana"]);
    expect(matchingResorts(initialResorts, "Juna").map((r) => r.id)).toEqual(["juna-mahal"]);
  });

  it("computes only catalogue reference estimates", () => {
    const r = initialResorts.find((x) => x.id === "juna-mahal")!;
    expect(stayEstimate(r, { destination: "", nights: 3, guests: 2 })).toBe(25500);
    expect(stayEstimate(r, { destination: "", nights: 3, guests: 3 })).toBeNull();
    expect(
      stayEstimate(initialResorts.find((x) => x.id === "raht-aashyana")!, {
        destination: "",
        nights: 3,
        guests: 2,
      }),
    ).toBeNull();
  });

  it("allows up to four unique hotel selections, blocks a fifth, and supports removal", () => {
    expect(MAX_HOTEL_COMPARE).toBe(4);
    expect(toggleCompare(["a", "b", "c"], "d")).toEqual(["a", "b", "c", "d"]);
    expect(toggleCompare(["a", "b", "c", "d"], "e")).toEqual(["a", "b", "c", "d"]);
    expect(toggleCompare(["a", "b", "c"], "b")).toEqual(["a", "c"]);
  });

  it("retains a limit of three for packages", () => {
    expect(MAX_PACKAGE_COMPARE).toBe(3);
    expect(toggleCompare(["p1", "p2", "p3"], "p4", MAX_PACKAGE_COMPARE)).toEqual(["p1", "p2", "p3"]);
  });
});
