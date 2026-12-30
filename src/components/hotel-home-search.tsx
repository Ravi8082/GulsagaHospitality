import { useNavigate } from "@tanstack/react-router";
import { AlertCircle, CalendarDays, LoaderCircle, MapPin, Search } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { RoomGuestsPicker } from "@/components/room-guests-picker";
import { useHomeContent } from "@/lib/home-content";
import {
  addCalendarDays,
  emptyHotelHomeSearch,
  formatDisplayDate,
  hotelToday,
  nightsBetween,
  validateHotelHomeSearch,
  type HotelHomeErrors,
  type HotelHomeInput,
} from "@/lib/hotel-home-search";
import { legacyRoomGuests, roomTotals } from "@/lib/room-guests";
import { hotelMarketDefaults, parseMarketSearch } from "@/lib/travel-marketplace";

const isPreview = import.meta.env.VITE_PRESENTATION_PREVIEW === "true";

export function HotelHomeSearch({
  primaryLabel = "Search stays",
  initialInput,
}: {
  primaryLabel?: string;
  initialInput?: Partial<HotelHomeInput>;
}) {
  const { destinations, resorts } = useHomeContent();
  const [input, setInput] = useState<HotelHomeInput>(() => ({
    ...emptyHotelHomeSearch,
    ...initialInput,
    occupancy: initialInput?.occupancy ?? legacyRoomGuests(initialInput?.rooms ?? 1, initialInput?.guests ?? 2),
  }));
  const [errors, setErrors] = useState<HotelHomeErrors>({});
  const [pending, setPending] = useState(false);
  const [navigationError, setNavigationError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const navigate = useNavigate();
  const today = hotelToday();
  const suggestions = Array.from(
    new Set([
      ...destinations.map((d) => d.name),
      ...resorts.map((r) => r.name),
      ...resorts.map((r) => (r.location.split(",")[0] ?? r.region).trim()),
    ].filter(Boolean)),
  );
  const update = <K extends keyof HotelHomeInput>(key: K, value: HotelHomeInput[K]) => {
    setInput((prev) => {
      const next = { ...prev, [key]: value };
      if (
        key === "checkIn" &&
        next.checkOut &&
        (next.checkOut <= next.checkIn || nightsBetween(next.checkIn, next.checkOut) > 14)
      ) {
        next.checkOut = "";
      }
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      if (key === "checkIn") delete next.checkOut;
      return next;
    });
    setNavigationError("");
  };
  const fieldError = (key: keyof HotelHomeInput) =>
    errors[key] ? (
      <small className="hotel-home-field-error" id={`hotel-error-${key}`}>
        {errors[key]}
      </small>
    ) : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = validateHotelHomeSearch(input, today);
    setErrors(next);
    setNavigationError("");
    const first = Object.keys(next)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setPending(true);
    try {
      await navigate({
        to: "/compare",
        search: parseMarketSearch({
          ...hotelMarketDefaults,
          destination: input.city.trim(),
          date: input.checkIn,
          checkout: input.checkOut,
          nights: nightsBetween(input.checkIn, input.checkOut),
          rooms: input.rooms,
          guests: input.guests,
          occupancy: input.occupancy,
        }),
      });
    } catch {
      setNavigationError("Could not open search results. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const nightCount = nightsBetween(input.checkIn, input.checkOut);
  const invalid = (key: keyof HotelHomeInput) => ({
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `hotel-error-${key}` : undefined,
  });

  return (
    <form
      ref={formRef}
      className="hotel-home-search"
      noValidate
      onSubmit={submit}
      aria-label="Search stays"
    >
      <div className="hotel-home-search-grid">
        <label className="hotel-home-input hotel-home-city">
          <span>
            <MapPin size={16} aria-hidden="true" /> City or hotel
          </span>
          <input
            name="city"
            aria-label="City or hotel"
            list="hotel-home-destinations"
            placeholder="e.g. Rajasthan, Goa, Juna Mahal"
            autoComplete="off"
            maxLength={80}
            value={input.city}
            required
            {...invalid("city")}
            onChange={(e) => update("city", e.target.value)}
          />
          <datalist id="hotel-home-destinations">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          {fieldError("city")}
        </label>
        <label className="hotel-home-input">
          <span>
            <CalendarDays size={16} aria-hidden="true" /> Check-in
          </span>
          <input
            name="checkIn"
            aria-label="Check-in"
            type="date"
            min={today}
            value={input.checkIn}
            required
            {...invalid("checkIn")}
            onChange={(e) => update("checkIn", e.target.value)}
          />
          {fieldError("checkIn")}
        </label>
        <label className="hotel-home-input">
          <span>
            <CalendarDays size={16} aria-hidden="true" /> Check-out
          </span>
          <input
            name="checkOut"
            aria-label="Check-out"
            type="date"
            min={addCalendarDays(input.checkIn || today, 1)}
            max={input.checkIn ? addCalendarDays(input.checkIn, 14) : undefined}
            value={input.checkOut}
            disabled={!input.checkIn}
            required
            {...invalid("checkOut")}
            onChange={(e) => update("checkOut", e.target.value)}
          />
          {fieldError("checkOut")}
        </label>
        <div className="hotel-home-occupancy">
          <RoomGuestsPicker
            value={input.occupancy ?? legacyRoomGuests(input.rooms, input.guests)}
            error={errors.guests ?? errors.rooms ?? ""}
            onChange={(occupancy) => {
              const t = roomTotals(occupancy);
              setInput((prev) => ({ ...prev, rooms: t.rooms, guests: t.guests, occupancy }));
              setErrors((prev) => {
                const next = { ...prev };
                delete next.rooms;
                delete next.guests;
                return next;
              });
              setNavigationError("");
            }}
          />
        </div>
        <button type="submit" className="hotel-home-search-btn" disabled={pending}>
          {pending ? (
            <LoaderCircle className="hotel-home-spin" size={19} aria-hidden="true" />
          ) : (
            <Search size={19} aria-hidden="true" />
          )}
          <span>{pending ? "Searching…" : primaryLabel}</span>
        </button>
      </div>
      {Object.keys(errors).length > 0 ? (
        <div role="alert" className="hotel-home-search-alert">
          <AlertCircle size={16} aria-hidden="true" />
          Please check the highlighted fields above.
        </div>
      ) : navigationError ? (
        <div role="alert" className="hotel-home-search-alert">
          <AlertCircle size={16} aria-hidden="true" />
          {navigationError}
        </div>
      ) : (
        <p className="hotel-home-search-note">
          {nightCount > 0 ? (
            <>
              <strong>
                {formatDisplayDate(input.checkIn)} – {formatDisplayDate(input.checkOut)}
              </strong>{" "}
              ({nightCount} {nightCount === 1 ? "night" : "nights"}) ·{" "}
            </>
          ) : null}
          {isPreview
            ? "Compare stays side by side and request a quote. Live availability is disabled in this sample preview."
            : "Compare stays side by side, inspect differences, then send an enquiry or request a quote."}
        </p>
      )}
    </form>
  );
}
