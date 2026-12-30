import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/hotel-layout";
import { TripFinder } from "@/components/travel-compare";
import { TravelMarketplace } from "@/components/travel-marketplace";
import { pageHead } from "@/lib/hotel-data";
import { parseMarketSearch } from "@/lib/travel-marketplace";

export const Route = createFileRoute("/compare")({
  validateSearch: parseMarketSearch,
  head: () =>
    pageHead(
      "Compare Hotels and Resorts in India",
      "Search and compare Gulsaga hotels and resorts side by side. Filter by category, destination, amenities and dates, then enquire directly.",
    ),
  component: ComparePage,
});

function ComparePage() {
  const trip = Route.useSearch();
  const title = trip.category
    ? `${trip.category}${trip.destination ? ` in ${trip.destination}` : ""}`
    : trip.destination
      ? `Compare stays in ${trip.destination}`
      : "Compare hotels and resorts";
  return (
    <Layout>
      <div className="travel-compare-page">
        <section className="gs-compare-top" aria-label="Search stays">
          <div className="gs-compare-top-inner">
            <p className="gs-compare-eyebrow">Gulsaga Hospitality</p>
            <h1>{title}</h1>
            <TripFinder key={JSON.stringify(trip)} initial={trip} />
          </div>
        </section>
        <TravelMarketplace trip={trip} />
      </div>
    </Layout>
  );
}
