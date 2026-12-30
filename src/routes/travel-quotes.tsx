import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BedDouble, Crown, Headphones } from "lucide-react";
import { Layout } from "@/components/hotel-layout";
import { pageHead } from "@/lib/hotel-data";
import { hotelMarketDefaults } from "@/lib/travel-marketplace";

export const Route = createFileRoute("/travel-quotes")({
  head: () =>
    pageHead(
      "Service retired",
      "The third-party quotation desk has been retired. Request hotel availability directly with Gulsaga Hospitality.",
      { robots: "noindex, nofollow" },
    ),
  component: RetiredTravelQuotes,
});

function RetiredTravelQuotes() {
  return (
    <Layout>
      <section
        className="content-section"
        style={{ maxWidth: 760, textAlign: "center", paddingBlock: 72 }}
      >
        <p className="eyebrow">SERVICE UPDATE</p>
        <h1 style={{ marginBottom: 14 }}>New quotation requests are closed.</h1>
        <p style={{ color: "#4f6171", marginBottom: 28 }}>
          The third-party travel-agent quotation service has been retired. For a
          past request, please contact our support team with your reference
          number. For new stays, compare properties and enquire directly with
          Gulsaga.
        </p>
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link
            to="/compare"
            search={hotelMarketDefaults}
            className="gs-navy-btn"
          >
            <BedDouble size={16} aria-hidden="true" /> Compare stays{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to="/membership" className="travel-outline">
            <Crown size={16} aria-hidden="true" /> Explore membership
          </Link>
          <Link to="/contact" search={{ hotel: "" }} className="travel-outline">
            <Headphones size={16} aria-hidden="true" /> Contact support
          </Link>
        </div>
      </section>
    </Layout>
  );
}
