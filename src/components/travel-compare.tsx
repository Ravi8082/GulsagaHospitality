import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronDown,
  Compass,
  GitCompareArrows,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { RoomGuestsPicker } from "@/components/room-guests-picker";
import { useHomeContent } from "@/lib/home-content";
import {
  fetchHotelAvailability,
  summarizePropertyAvailability,
  type PropertyAvailabilitySummary,
} from "@/lib/hotel-availability-client";
import { isSamplePublicResort, isVerifiedPublicResort } from "@/lib/partner-live";
import { money } from "@/lib/hotel-data";
import {
  addCalendarDays,
  formatDisplayDate,
  hotelToday,
  nightsBetween,
} from "@/lib/hotel-home-search";
import type { Resort } from "@/lib/resort-data";
import {
  legacyRoomGuests,
  occupancyLabel,
  roomTotals,
} from "@/lib/room-guests";
import { MAX_HOTEL_COMPARE, toggleCompare } from "@/lib/travel-compare";
import {
  hotelMarketDefaults,
  hotelMatchesCategory,
  marketHotelInventory,
  marketNightly,
  marketRoomEstimate,
  matchingHotels,
  parseMarketSearch,
  type MarketHotel,
  type MarketSearch,
} from "@/lib/travel-marketplace";
import "../travel.css";

const isPreview = import.meta.env.VITE_PRESENTATION_PREVIEW === "true";

function contactSearchForStay(hotelName: string, trip: MarketSearch) {
  return {
    hotel: hotelName,
    ...(trip.date ? { checkIn: trip.date } : {}),
    ...(trip.checkout ? { checkOut: trip.checkout } : {}),
    ...(trip.nights ? { nights: trip.nights } : {}),
    ...(trip.rooms ? { rooms: trip.rooms } : {}),
    ...(trip.guests ? { guests: trip.guests } : {}),
    ...(trip.occupancy?.length
      ? { occupancy: JSON.stringify(trip.occupancy) }
      : {}),
  };
}

function resortDetailSearch(trip: MarketSearch) {
  return {
    ...(trip.destination ? { destination: trip.destination } : {}),
    ...(trip.date ? { checkIn: trip.date } : {}),
    ...(trip.checkout ? { checkOut: trip.checkout } : {}),
    ...(trip.nights ? { nights: trip.nights } : {}),
    ...(trip.rooms ? { rooms: trip.rooms } : {}),
    ...(trip.guests ? { guests: trip.guests } : {}),
    ...(trip.occupancy?.length
      ? { occupancy: JSON.stringify(trip.occupancy) }
      : {}),
  };
}

function canonicalAmenity(raw: string): string {
  const clean = raw.trim();
  const key = clean.toLowerCase();
  if (key === "heater" || key === "heating") return "Heating";
  if (key === "wifi" || key === "wi-fi" || key === "free wi-fi") return "Wi-Fi";
  if (key === "ac" || key === "air conditioning") return "Air conditioning";
  if (key === "pool" || key === "pool access") return "Pool access";
  return clean;
}

function isSampleListing(r: MarketHotel): boolean {
  return isSamplePublicResort(r);
}

function isEligibleVerifiedPartner(r: MarketHotel): boolean {
  return isVerifiedPublicResort(r);
}

export function TripFinder({
  initial = hotelMarketDefaults,
}: {
  initial?: MarketSearch;
}) {
  const { destinations, resorts } = useHomeContent();
  const [trip, setTrip] = useState(initial);
  const [formError, setFormError] = useState("");
  const navigate = useNavigate();
  const today = hotelToday();
  const suggestions = Array.from(
    new Set(
      [
        ...destinations.map((d) => d.name),
        ...resorts.map((r) => r.name),
        ...resorts.map((r) => (r.location.split(",")[0] ?? r.region).trim()),
      ].filter(Boolean),
    ),
  );

  const onCheckInChange = (val: string) => {
    setFormError("");
    setTrip((prev) => {
      if (!val) return { ...prev, date: "", checkout: "" };
      const checkout =
        prev.checkout &&
        prev.checkout > val &&
        nightsBetween(val, prev.checkout) <= 14
          ? prev.checkout
          : addCalendarDays(val, prev.nights || 3);
      return {
        ...prev,
        date: val,
        checkout,
        nights: Math.min(
          14,
          Math.max(1, nightsBetween(val, checkout) || prev.nights),
        ),
      };
    });
  };

  const onCheckOutChange = (val: string) => {
    setFormError("");
    setTrip((prev) => {
      const n = prev.date && val ? nightsBetween(prev.date, val) : prev.nights;
      return {
        ...prev,
        checkout: val,
        nights: n >= 1 && n <= 14 ? n : prev.nights,
      };
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (trip.date && trip.date < today) {
      setFormError("Check-in date cannot be in the past.");
      return;
    }
    if (trip.date && trip.checkout) {
      const n = nightsBetween(trip.date, trip.checkout);
      if (n < 1) {
        setFormError("Choose a check-out date after check-in.");
        return;
      }
      if (n > 14) {
        setFormError("Choose a stay of up to 14 nights.");
        return;
      }
    }
    const next = parseMarketSearch({
      ...trip,
      nights:
        trip.date && trip.checkout
          ? nightsBetween(trip.date, trip.checkout)
          : trip.nights,
    });
    void navigate({ to: "/compare", search: next });
  };

  return (
    <form
      className="travel-finder marketplace-finder gs-compact-finder"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="travel-finder-fields market-finder-fields gs-finder-row">
        <label className="gs-finder-dest">
          <span>
            <MapPin size={15} aria-hidden="true" /> City or hotel
          </span>
          <input
            list="gulsaga-destinations"
            value={trip.destination}
            placeholder="All destinations or e.g. Goa, Juna Mahal"
            onChange={(e) => setTrip({ ...trip, destination: e.target.value })}
            maxLength={80}
          />
          <datalist id="gulsaga-destinations">
            {suggestions.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </label>
        <label>
          <span>
            <CalendarDays size={15} aria-hidden="true" /> Check-in
          </span>
          <input
            type="date"
            min={today}
            value={trip.date}
            onChange={(e) => onCheckInChange(e.target.value)}
          />
        </label>
        <label>
          <span>
            <CalendarDays size={15} aria-hidden="true" /> Check-out
          </span>
          <input
            type="date"
            min={addCalendarDays(trip.date || today, 1)}
            max={trip.date ? addCalendarDays(trip.date, 14) : undefined}
            value={trip.checkout}
            disabled={!trip.date}
            onChange={(e) => onCheckOutChange(e.target.value)}
          />
        </label>
        <div className="gs-finder-occupancy">
          <RoomGuestsPicker
            value={trip.occupancy ?? legacyRoomGuests(trip.rooms, trip.guests)}
            onChange={(occupancy) => {
              const t = roomTotals(occupancy);
              setTrip((prev) => ({
                ...prev,
                occupancy,
                rooms: t.rooms,
                guests: t.guests,
              }));
            }}
          />
        </div>
        <button className="gs-navy-btn" type="submit">
          <Search size={17} aria-hidden="true" />
          Search stays
        </button>
      </div>
      {formError ? (
        <p className="gs-finder-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" /> {formError}
        </p>
      ) : (
        <p className="travel-finder-note">
          {trip.date && trip.checkout
            ? `${formatDisplayDate(trip.date)} – ${formatDisplayDate(trip.checkout)} (${trip.nights} ${trip.nights === 1 ? "night" : "nights"}) · `
            : "Browse without dates or choose check-in & check-out to check calendar availability. "}
          {isPreview
            ? "Sample preview: live availability and enquiries are disabled."
            : "Compare up to 4 hotels and resorts, then enquire directly with Gulsaga."}
        </p>
      )}
    </form>
  );
}

function ResortImage({ resort }: { resort: Resort }) {
  return resort.media.type === "video" ? (
    <video
      muted
      playsInline
      preload="metadata"
      src={resort.media.src}
      aria-label={resort.media.name}
    />
  ) : (
    <img
      alt={resort.media.name || resort.name}
      src={resort.media.src}
      loading="lazy"
    />
  );
}

type ComparisonRow = {
  label: string;
  render: (r: MarketHotel) => string;
};

const MISSING_VALUE_LABEL = "Not listed — confirm";

function normalizeDiffValue(val: string) {
  const trimmed = val.trim().toLowerCase();
  if (!trimmed || trimmed === MISSING_VALUE_LABEL.toLowerCase())
    return "__missing__";
  return trimmed.replace(/\s+/g, " ");
}

export function CompareExplorer({ trip }: { trip: MarketSearch }) {
  const {
    resorts: originalResorts,
    catalogueError,
    catalogueSource,
    retryCatalogue,
  } = useHomeContent();
  const navigate = useNavigate();
  const resorts = useMemo(
    () => marketHotelInventory(originalResorts, isPreview),
    [originalResorts],
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<
    "recommended" | "price-asc" | "price-desc" | "name"
  >("recommended");
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(trip.category || "");
  const [amenityFilters, setAmenityFilters] = useState<string[]>([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [differencesOnly, setDifferencesOnly] = useState(false);

  useEffect(() => {
    setCategoryFilter(trip.category || "");
  }, [trip.category]);

  const [availabilityMap, setAvailabilityMap] = useState<
    Record<string, PropertyAvailabilitySummary>
  >({});
  const [availabilityState, setAvailabilityState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityRetry, setAvailabilityRetry] = useState(0);

  const hasValidDatedQuery =
    !isPreview &&
    Boolean(trip.destination.trim()) &&
    Boolean(trip.date) &&
    Boolean(trip.checkout) &&
    trip.date >= hotelToday() &&
    nightsBetween(trip.date, trip.checkout) >= 1 &&
    nightsBetween(trip.date, trip.checkout) <= 14;

  useEffect(() => {
    if (!hasValidDatedQuery) {
      setAvailabilityState("idle");
      setAvailabilityMap({});
      setAvailabilityError("");
      return;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    setAvailabilityState("loading");
    setAvailabilityError("");
    fetchHotelAvailability(
      {
        destination: trip.destination,
        checkIn: trip.date,
        checkOut: trip.checkout,
        rooms: trip.rooms,
        guests: trip.guests,
        ...(trip.occupancy ? { occupancy: trip.occupancy } : {}),
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        const next: Record<string, PropertyAvailabilitySummary> = {};
        for (const prop of res.rows) {
          const summary = summarizePropertyAvailability(
            prop,
            res.currency,
            res.rateBasis,
          );
          next[`id:${prop.id}`] = summary;
          next[`slug:${prop.slug.toLowerCase()}`] = summary;
        }
        setAvailabilityMap(next);
        setAvailabilityState("ready");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setAvailabilityError(
          err instanceof Error
            ? err.message
            : "Live availability service could not be reached. Catalogue stays are shown below.",
        );
        setAvailabilityState("error");
      })
      .finally(() => clearTimeout(timeoutId));
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    hasValidDatedQuery,
    trip.destination,
    trip.date,
    trip.checkout,
    trip.rooms,
    trip.guests,
    trip.occupancy,
    availabilityRetry,
  ]);

  const getAvailability = useCallback(
    (r: MarketHotel): PropertyAvailabilitySummary | null => {
      if (r.dbId != null && availabilityMap[`id:${r.dbId}`])
        return availabilityMap[`id:${r.dbId}`]!;
      if (r.slug && availabilityMap[`slug:${r.slug.toLowerCase()}`])
        return availabilityMap[`slug:${r.slug.toLowerCase()}`]!;
      const stripped = r.id.replace(/^partner-/, "").toLowerCase();
      return availabilityMap[`slug:${stripped}`] ?? null;
    },
    [availabilityMap],
  );

  const getEffectiveEstimate = useCallback(
    (r: MarketHotel): { amount: number | null; basis: string } => {
      const avail = getAvailability(r);
      if (avail && avail.status === "available" && avail.lowestTotal !== null) {
        return { amount: avail.lowestTotal, basis: "Calendar reference" };
      }
      const ref = marketRoomEstimate(r, trip);
      if (ref !== null) {
        return {
          amount: ref,
          basis: r.demoHotel
            ? "Sample room estimate"
            : "Indicative catalogue rate",
        };
      }
      return {
        amount: null,
        basis:
          avail?.status === "unavailable"
            ? "Unavailable for dates"
            : "Quote required",
      };
    },
    [getAvailability, trip],
  );

  const selectedResorts = useMemo(
    () => selected.flatMap((id) => resorts.find((r) => r.id === id) ?? []),
    [selected, resorts],
  );

  const destinationMatches = useMemo(
    () => matchingHotels(resorts, trip.destination),
    [resorts, trip.destination],
  );

  const regions = useMemo(
    () =>
      Array.from(
        new Set(destinationMatches.map((r) => r.region).filter(Boolean)),
      ).sort(),
    [destinationMatches],
  );
  const categories = useMemo(
    () =>
      Array.from(
        new Set(resorts.map((r) => r.detail.category).filter(Boolean)),
      ).sort(),
    [resorts],
  );
  const availableAmenities = useMemo(
    () =>
      Array.from(
        new Set(
          destinationMatches
            .flatMap((r) => r.detail.amenities)
            .filter((a) => a && !/to confirm/i.test(a))
            .map(canonicalAmenity),
        ),
      )
        .sort()
        .slice(0, 10),
    [destinationMatches],
  );

  const filtered = useMemo(() => {
    return matchingHotels(destinationMatches, query).filter((r) => {
      if (regionFilter && r.region !== regionFilter) return false;
      if (categoryFilter && !hotelMatchesCategory(r, categoryFilter))
        return false;
      if (amenityFilters.length > 0) {
        const canon = r.detail.amenities.map(canonicalAmenity);
        if (!amenityFilters.every((a) => canon.includes(a))) return false;
      }
      if (onlyAvailable && availabilityState === "ready") {
        const av = getAvailability(r);
        if (!av || av.status !== "available") return false;
      }
      return true;
    });
  }, [
    destinationMatches,
    query,
    regionFilter,
    categoryFilter,
    amenityFilters,
    onlyAvailable,
    availabilityState,
    getAvailability,
  ]);

  const visible = useMemo(() => {
    const arr = [...filtered];
    if (sort === "price-asc") {
      arr.sort((a, b) => {
        const pa = getEffectiveEstimate(a).amount;
        const pb = getEffectiveEstimate(b).amount;
        if (pa === null && pb === null) return a.name.localeCompare(b.name);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
      });
    } else if (sort === "price-desc") {
      arr.sort((a, b) => {
        const pa = getEffectiveEstimate(a).amount;
        const pb = getEffectiveEstimate(b).amount;
        if (pa === null && pb === null) return a.name.localeCompare(b.name);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pb - pa;
      });
    } else if (sort === "name") {
      arr.sort((a, b) => a.name.localeCompare(b.name));
    }
    return arr;
  }, [filtered, sort, getEffectiveEstimate]);

  const setCategory = (value: string) => {
    setCategoryFilter(value);
    void navigate({
      to: "/compare",
      search: { ...trip, category: value },
      replace: true,
    });
  };

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (regionFilter ? 1 : 0) +
    (categoryFilter ? 1 : 0) +
    amenityFilters.length +
    (onlyAvailable ? 1 : 0);

  const clearFilters = () => {
    setQuery("");
    setRegionFilter("");
    setCategory("");
    setAmenityFilters([]);
    setOnlyAvailable(false);
    setSort("recommended");
  };

  const occupancySummary = trip.occupancy
    ? occupancyLabel(trip.occupancy)
    : `${trip.rooms} ${trip.rooms === 1 ? "room" : "rooms"} · ${trip.guests} ${trip.guests === 1 ? "guest" : "guests"}`;

  const comparisonRows: ComparisonRow[] = useMemo(
    () => [
      {
        label: "Listing type",
        render: (r) =>
          isSampleListing(r)
            ? "Sample listing"
            : isEligibleVerifiedPartner(r)
              ? "Verified partner listing"
              : "Catalogue listing",
      },
      { label: "Location", render: (r) => r.location || MISSING_VALUE_LABEL },
      {
        label: "Stay style",
        render: (r) =>
          r.detail.category || r.tags.join(" · ") || MISSING_VALUE_LABEL,
      },
      {
        label: "Dates & nights",
        render: () =>
          trip.date && trip.checkout
            ? `${formatDisplayDate(trip.date)} – ${formatDisplayDate(trip.checkout)} (${trip.nights}N)`
            : "Add dates for availability",
      },
      { label: "Rooms & guests", render: () => occupancySummary },
      {
        label: "Availability status",
        render: (r) => {
          if (isPreview) return "Not checked (sample preview)";
          if (availabilityState === "loading") return "Checking calendar…";
          if (availabilityState === "error")
            return "Service unavailable — request enquiry";
          const av = getAvailability(r);
          if (!av) return "Not confirmed — request availability";
          if (av.status === "available")
            return `Available (${av.matchedRooms} room type${av.matchedRooms === 1 ? "" : "s"})`;
          if (av.status === "unavailable")
            return "Unavailable / restricted for dates";
          return "Calendar not confirmed — request availability";
        },
      },
      {
        label: "Rate basis & estimate",
        render: (r) => {
          const est = getEffectiveEstimate(r);
          return est.amount !== null
            ? `${money(est.amount)} (${est.basis})`
            : "Quote required";
        },
      },
      {
        label: "Taxes & fees",
        render: () => "Not confirmed — shown on quotation",
      },
      {
        label: "Meals",
        render: (r) =>
          r.detail.amenities.some((a) => /breakfast/i.test(a))
            ? "Breakfast listed (confirm plan)"
            : MISSING_VALUE_LABEL,
      },
      {
        label: "Listed amenities",
        render: (r) => {
          const real = r.detail.amenities.filter(
            (a) => a && !/to confirm/i.test(a),
          );
          return real.length ? real.join(" · ") : MISSING_VALUE_LABEL;
        },
      },
      { label: "Cancellation policy", render: () => MISSING_VALUE_LABEL },
    ],
    [
      trip.date,
      trip.checkout,
      trip.nights,
      occupancySummary,
      availabilityState,
      getAvailability,
      getEffectiveEstimate,
    ],
  );

  const rowsToShow = useMemo(() => {
    if (!differencesOnly || selectedResorts.length < 2) return comparisonRows;
    return comparisonRows.filter((row) => {
      const vals = selectedResorts.map((r) =>
        normalizeDiffValue(row.render(r)),
      );
      return new Set(vals).size > 1;
    });
  }, [differencesOnly, selectedResorts, comparisonRows]);

  return (
    <div className="travel-compare-body gs-compare-explorer">
      {catalogueError && !isPreview && (
        <div className="hotel-home-status hotel-home-status-error" role="alert">
          <span>
            Could not refresh live properties ({catalogueError}). Showing saved
            catalogue only.
          </span>
          <button type="button" onClick={retryCatalogue}>
            Try again
          </button>
        </div>
      )}
      {!isPreview && !catalogueError && catalogueSource === "fallback" && (
        <p className="gs-sample-notice" role="status">
          Sample catalogue preview — no published live properties are currently
          listed in the database. Rates, room categories and availability
          require written confirmation on enquiry.
        </p>
      )}

      {availabilityState === "loading" && (
        <div className="travel-info" role="status">
          <RefreshCw size={18} className="hotel-home-spin" aria-hidden="true" />
          <span>Checking room calendar availability for your dates…</span>
        </div>
      )}
      {availabilityState === "error" && (
        <div className="hotel-home-status hotel-home-status-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>
            Live availability check failed: {availabilityError}. Showing
            catalogue stays — do not treat these as sold out.
          </span>
          <button
            type="button"
            onClick={() => setAvailabilityRetry((n) => n + 1)}
          >
            Retry availability
          </button>
        </div>
      )}

      <div className="market-layout">
        <aside className="market-filters" aria-label="Filter stays">
          <div className="market-filter-heading">
            <span>
              <SlidersHorizontal size={17} aria-hidden="true" /> Filters
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </span>
            {activeFilterCount > 0 && (
              <button type="button" onClick={clearFilters}>
                Clear all
              </button>
            )}
            <button
              type="button"
              className="market-filter-toggle"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              {filtersOpen ? "Hide" : `Filter (${visible.length})`}
              <ChevronDown size={15} aria-hidden="true" />
            </button>
          </div>
          <div
            className={
              filtersOpen ? "market-filter-fields open" : "market-filter-fields"
            }
          >
            <label>
              Refine by name or area
              <input
                value={query}
                placeholder="e.g. Ranthambore, Pool"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              Stay category
              <select
                value={categoryFilter}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {[
                  "Heritage stays",
                  "Beach villas",
                  "Hill retreats",
                  "Lakeside stays",
                  ...categories.filter(
                    (c) => !/heritage|beach|villa|hill|lake/i.test(c),
                  ),
                ].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
            {regions.length > 1 && (
              <label>
                Region
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                >
                  <option value="">All regions ({regions.length})</option>
                  {regions.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {availabilityState === "ready" && (
              <fieldset>
                <legend>Availability</legend>
                <label className="market-checkline">
                  <input
                    type="checkbox"
                    checked={onlyAvailable}
                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                  />
                  Confirmed calendar availability only
                </label>
              </fieldset>
            )}
            {availableAmenities.length > 0 && (
              <fieldset>
                <legend>Listed amenities</legend>
                {availableAmenities.map((amenity) => (
                  <label className="market-checkline" key={amenity}>
                    <input
                      type="checkbox"
                      checked={amenityFilters.includes(amenity)}
                      onChange={() =>
                        setAmenityFilters((prev) =>
                          prev.includes(amenity)
                            ? prev.filter((x) => x !== amenity)
                            : [...prev, amenity],
                        )
                      }
                    />
                    {amenity}
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        </aside>

        <section
          className="market-list"
          id="travel-results"
          aria-label="Stay results"
        >
          <div className="market-list-top">
            <div>
              <h2>
                {visible.length} {visible.length === 1 ? "stay" : "stays"}
                {trip.destination ? ` for “${trip.destination}”` : ""}
              </h2>
              <p>
                {occupancySummary}
                {trip.date && trip.checkout ? ` · ${trip.nights} ${trip.nights === 1 ? "night" : "nights"}` : " · Dates flexible"} · Select 2 to{" "}
                {MAX_HOTEL_COMPARE} stays to compare side by side.
              </p>
            </div>
            <label>
              Sort by
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
              >
                <option value="recommended">Recommended</option>
                <option value="price-asc">
                  Rate: low to high (quotes last)
                </option>
                <option value="price-desc">
                  Rate: high to low (quotes last)
                </option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </div>

          {activeFilterCount > 0 && (
            <div className="gs-active-chips" aria-label="Selected filters">
              {categoryFilter && (
                <button type="button" onClick={() => setCategory("")}>
                  {categoryFilter} <X size={13} aria-hidden="true" />
                </button>
              )}
              {regionFilter && (
                <button type="button" onClick={() => setRegionFilter("")}>
                  {regionFilter} <X size={13} aria-hidden="true" />
                </button>
              )}
              {onlyAvailable && (
                <button type="button" onClick={() => setOnlyAvailable(false)}>
                  Available only <X size={13} aria-hidden="true" />
                </button>
              )}
              {amenityFilters.map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() =>
                    setAmenityFilters((prev) => prev.filter((x) => x !== a))
                  }
                >
                  {a} <X size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          <div className="travel-info gs-status-legend">
            <ShieldCheck size={19} aria-hidden="true" />
            <span>
              {isPreview
                ? "Sample catalogue & illustrative examples only. Actual room capacity, taxes, meals and availability must be confirmed via enquiry."
                : "Rates marked ‘Calendar reference’ come from room calendars; ‘Indicative catalogue’ and ‘Quote required’ listings need written confirmation."}
            </span>
          </div>

          {resorts.length === 0 ? (
            <div className="travel-empty">
              <Compass size={32} aria-hidden="true" />
              <h3>Catalogue is currently empty</h3>
              <p>
                No stays are published yet. Please check back or ask our team.
              </p>
              <Link
                className="travel-outline"
                to="/contact"
                search={contactSearchForStay("", trip)}
              >
                Send enquiry
              </Link>
            </div>
          ) : destinationMatches.length === 0 ? (
            <div className="travel-empty">
              <Compass size={32} aria-hidden="true" />
              <h3>No stays match “{trip.destination}”</h3>
              <p>
                Try a state or city such as Rajasthan, Goa, Himachal, Kerala, or
                उत्तराखंड.
              </p>
              <Link
                className="travel-outline"
                to="/compare"
                search={{ ...trip, destination: "" }}
              >
                Browse all destinations
              </Link>
            </div>
          ) : visible.length === 0 ? (
            <div className="travel-empty">
              <Compass size={32} aria-hidden="true" />
              <h3>No stays match your active filters</h3>
              <p>
                Clear one or more filters to view the{" "}
                {destinationMatches.length} matching stays.
              </p>
              <button
                type="button"
                className="travel-outline"
                onClick={clearFilters}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="gs-stay-rows">
              {visible.map((r) => {
                const checked = selected.includes(r.id);
                const est = getEffectiveEstimate(r);
                const rate = marketNightly(r);
                const atLimit =
                  !checked && selected.length >= MAX_HOTEL_COMPARE;
                const avail = getAvailability(r);
                const listedAmenities = r.detail.amenities.filter(
                  (a) => a && !/to confirm/i.test(a),
                );

                return (
                  <article className="gs-stay-row" key={r.id}>
                    <div className="gs-stay-row-media">
                      <ResortImage resort={r} />
                      <span className="gs-stay-badge">
                        {isSampleListing(r)
                          ? "Sample listing"
                          : isEligibleVerifiedPartner(r)
                            ? "Verified partner"
                            : r.region}
                      </span>
                    </div>
                    <div className="gs-stay-row-body">
                      <div className="travel-tag-row">
                        {r.tags.filter(Boolean).map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                        {avail?.status === "available" && (
                          <span className="gs-tag-ok">Calendar available</span>
                        )}
                        {avail?.status === "unavailable" && (
                          <span className="gs-tag-warn">
                            Not available for dates
                          </span>
                        )}
                      </div>
                      <h3>{r.name}</h3>
                      <p className="travel-location">
                        <MapPin size={14} aria-hidden="true" />
                        {r.location}
                      </p>
                      <p className="gs-stay-desc">{r.description}</p>
                      {listedAmenities.length > 0 ? (
                        <ul
                          className="gs-amenity-chips"
                          aria-label="Listed amenities"
                        >
                          {Array.from(
                            new Set(listedAmenities.map(canonicalAmenity)),
                          )
                            .slice(0, 5)
                            .map((a) => (
                              <li key={a}>{a}</li>
                            ))}
                        </ul>
                      ) : (
                        <p className="gs-missing-note">
                          Amenities to be confirmed on enquiry.
                        </p>
                      )}
                    </div>
                    <div className="gs-stay-row-price">
                      <div className="gs-price-meta">
                        {est.amount !== null ? (
                          <>
                            <small>{est.basis}</small>
                            <strong>{money(est.amount)}</strong>
                            <small>
                              {rate !== null && !avail
                                ? trip.date && trip.checkout
                                  ? `${money(rate)} / night · ${trip.nights}N`
                                  : `${money(rate)} / night`
                                : "Confirm taxes & child policy"}
                            </small>
                          </>
                        ) : (
                          <>
                            <strong>
                              {avail?.status === "unavailable"
                                ? "Unavailable for dates"
                                : "Rate on request"}
                            </strong>
                            <small>
                              {!trip.date
                                ? "Add dates for availability"
                                : "Confirm taxes & child policy"}
                            </small>
                          </>
                        )}
                      </div>
                      <div className="gs-row-actions">
                        <button
                          type="button"
                          className={
                            checked ? "travel-check checked" : "travel-check"
                          }
                          aria-pressed={checked}
                          disabled={atLimit}
                          title={
                            atLimit
                              ? `Maximum ${MAX_HOTEL_COMPARE} stays selected. Remove one to add another.`
                              : undefined
                          }
                          onClick={() =>
                            setSelected((ids) =>
                              toggleCompare(ids, r.id, MAX_HOTEL_COMPARE),
                            )
                          }
                        >
                          {checked ? (
                            <Check size={16} aria-hidden="true" />
                          ) : (
                            <GitCompareArrows size={16} aria-hidden="true" />
                          )}
                          {checked
                            ? "Selected"
                            : atLimit
                              ? `Max ${MAX_HOTEL_COMPARE}`
                              : "Compare"}
                        </button>
                        {r.demoHotel ? (
                          <Link
                            className="gs-navy-btn"
                            to="/contact"
                            search={contactSearchForStay(
                              `${r.name} (sample — request real alternatives)`,
                              trip,
                            )}
                          >
                            Request availability
                          </Link>
                        ) : (
                          <Link
                            className="gs-navy-btn"
                            to="/resorts/$resortId"
                            params={{ resortId: r.id }}
                            search={resortDetailSearch(trip)}
                          >
                            View stay
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section
        id="comparison"
        className="travel-comparison gs-comparison-section"
        aria-label="Side-by-side stay comparison"
      >
        <div className="travel-section-heading">
          <div>
            <p className="travel-kicker">SIDE-BY-SIDE COMPARISON</p>
            <h2>Compare stays</h2>
            <p role="status">
              {selectedResorts.length} of {MAX_HOTEL_COMPARE} stays selected
              {selectedResorts.length === MAX_HOTEL_COMPARE
                ? " (limit reached — remove one to replace)"
                : " · Pick 2 to 4 stays."}
            </p>
          </div>
          <div className="gs-compare-controls">
            {selectedResorts.length >= 2 && (
              <label className="gs-diff-toggle">
                <input
                  type="checkbox"
                  checked={differencesOnly}
                  onChange={(e) => setDifferencesOnly(e.target.checked)}
                />
                <span>Show differences only</span>
              </label>
            )}
            {selected.length > 0 && (
              <button
                type="button"
                className="travel-outline"
                onClick={() => setSelected([])}
              >
                Clear selection
              </button>
            )}
          </div>
        </div>

        {selectedResorts.length < 2 ? (
          <div className="travel-empty">
            <GitCompareArrows size={28} aria-hidden="true" />
            <p>
              Select {2 - selectedResorts.length} more{" "}
              {2 - selectedResorts.length === 1 ? "stay" : "stays"} using the
              Compare buttons above to inspect differences side by side.
            </p>
          </div>
        ) : rowsToShow.length === 0 ? (
          <div className="travel-empty">
            <Check size={28} aria-hidden="true" />
            <h3>All listed details match</h3>
            <p>
              Switch off differences-only to review the full comparison table.
            </p>
            <button
              type="button"
              className="travel-outline"
              onClick={() => setDifferencesOnly(false)}
            >
              Show all rows
            </button>
          </div>
        ) : (
          <>
            <p className="gs-scroll-cue" aria-hidden="true">
              Swipe horizontally inside the table to compare all selected stays
              →
            </p>
            <div
              className="travel-table-wrap gs-sticky-table"
              role="region"
              aria-label="Scrollable comparison table"
              tabIndex={0}
            >
              <table>
                <caption className="sr-only">
                  Side-by-side comparison of selected stays
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="gs-pinned-col">
                      Comparison detail
                    </th>
                    {selectedResorts.map((r) => (
                      <th key={r.id} scope="col">
                        <div className="gs-th-card">
                          <ResortImage resort={r} />
                          <span>{r.name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${r.name} from comparison`}
                            onClick={() =>
                              setSelected((ids) =>
                                toggleCompare(ids, r.id, MAX_HOTEL_COMPARE),
                              )
                            }
                          >
                            <X size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rowsToShow.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="gs-pinned-col">
                        {row.label}
                      </th>
                      {selectedResorts.map((r) => {
                        const value = row.render(r);
                        const isMissing = value === MISSING_VALUE_LABEL;
                        return (
                          <td
                            key={r.id}
                            className={
                              isMissing ? "gs-cell-missing" : undefined
                            }
                          >
                            {value}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="gs-pinned-col">
                      Next step
                    </th>
                    {selectedResorts.map((r) => (
                      <td key={r.id}>
                        <Link
                          className="gs-navy-btn"
                          to="/contact"
                          search={contactSearchForStay(r.name, trip)}
                        >
                          Request availability
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {selectedResorts.length > 0 && (
        <div
          className="travel-compare-tray"
          role="region"
          aria-label="Comparison tray"
        >
          <div>
            <strong>
              {selectedResorts.length} of {MAX_HOTEL_COMPARE} selected
            </strong>
            <span>{selectedResorts.map((r) => r.name).join(" · ")}</span>
          </div>
          <a
            href={
              selectedResorts.length >= 2 ? "#comparison" : "#travel-results"
            }
            className="travel-primary"
          >
            {selectedResorts.length >= 2 ? "View comparison" : "Add one more"}
          </a>
          <button
            type="button"
            aria-label="Clear all selected stays"
            onClick={() => setSelected([])}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
