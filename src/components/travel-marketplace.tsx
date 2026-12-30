import { ShieldCheck } from "lucide-react";
import { CompareExplorer } from "@/components/travel-compare";
import { formatDisplayDate } from "@/lib/hotel-home-search";
import { occupancyLabel } from "@/lib/room-guests";
import type { MarketSearch } from "@/lib/travel-marketplace";

const previewMode = import.meta.env.VITE_PRESENTATION_PREVIEW === "true";

export function TravelMarketplace({ trip }: { trip: MarketSearch }) {
  return (
    <div className="market-shell">
      <div className="gs-result-summary-bar">
        <p>
          {trip.destination.trim() || "All destinations"}
          {trip.category ? ` · ${trip.category}` : ""} ·{" "}
          {trip.date && trip.checkout
            ? `${formatDisplayDate(trip.date)} – ${formatDisplayDate(trip.checkout)} · ${trip.nights} ${trip.nights === 1 ? "night" : "nights"}`
            : trip.date
              ? `${formatDisplayDate(trip.date)} · ${trip.nights} ${trip.nights === 1 ? "night" : "nights"}`
              : "Flexible dates"} ·{" "}
          {trip.occupancy
            ? occupancyLabel(trip.occupancy)
            : `${trip.guests} guests`}
        </p>
        <div className="market-demo-tag">
          <ShieldCheck size={16} aria-hidden="true" />
          {previewMode
            ? "Sample preview · illustrative listings"
            : "Direct Gulsaga stay catalogue"}
        </div>
      </div>
      <CompareExplorer
        key={`${trip.destination}|${trip.category}`}
        trip={trip}
      />
    </div>
  );
}
