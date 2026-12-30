import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { GitCompareArrows, Search } from "lucide-react";
import { Layout } from "@/components/hotel-layout";
import { HotelCard } from "@/components/hotel-card";
import { useHomeContent } from "@/lib/home-content";
import { pageHead } from "@/lib/hotel-data";
import { hotelMarketDefaults, matchingHotels } from "@/lib/travel-marketplace";

export const Route = createFileRoute("/hotels")({
  head: () =>
    pageHead(
      "Our Stays",
      "Explore Gulsaga's collection of resorts, heritage hotels and mountain retreats across India.",
    ),
  component: Hotels,
});

function Hotels() {
  const [search, setSearch] = useState("");
  const { resorts, contentLoaded } = useHomeContent();
  const filtered = matchingHotels(resorts, search);
  return (
    <Layout>
      <section className="page-intro">
        <p className="eyebrow">THE GULSAGA COLLECTION</p>
        <h1>Explore stays across India</h1>
        <p>Browse the collection, or compare up to four stays side by side for your dates.</p>
      </section>
      <section className="content-section">
        <div className="collection-toolbar">
          <span>
            {contentLoaded
              ? `${filtered.length} ${filtered.length === 1 ? "stay" : "stays"}`
              : "Loading stays…"}
          </span>
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="Search stays"
              placeholder="City, region or hotel"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <Link
            className="gs-navy-btn"
            to="/compare"
            search={{ ...hotelMarketDefaults, destination: search.trim() }}
          >
            <GitCompareArrows size={16} aria-hidden="true" /> Compare stays
          </Link>
        </div>
        <div className="stay-grid">
          {filtered.map((h) => (
            <HotelCard key={h.id} hotel={h} />
          ))}
        </div>
        {contentLoaded && filtered.length === 0 && (
          <div className="empty-state">
            <p>No stays found for “{search}”.</p>
            <button type="button" className="travel-outline" onClick={() => setSearch("")}>
              Clear search
            </button>
          </div>
        )}
      </section>
    </Layout>
  );
}
