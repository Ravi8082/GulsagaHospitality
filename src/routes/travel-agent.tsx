import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BedDouble, Crown, Headphones } from "lucide-react";
import { Layout } from "@/components/hotel-layout";
import { pageHead } from "@/lib/hotel-data";
import { hotelMarketDefaults } from "@/lib/travel-marketplace";

export const Route = createFileRoute("/travel-agent")({
  head: () =>
    pageHead(
      "Service retired",
      "The travel-agent portal has been retired. Explore hotels, resorts and membership directly with Gulsaga Hospitality.",
      { robots: "noindex, nofollow" },
    ),
  component: RetiredTravelAgent,
});

function RetiredTravelAgent() {
  return (
    <Layout>
      <section
        className="content-section"
        style={{ maxWidth: 760, textAlign: "center", paddingBlock: 72 }}
      >
        <p className="eyebrow">SERVICE UPDATE</p>
        <h1 style={{ marginBottom: 14 }}>This portal has been retired.</h1>
        <p style={{ color: "#4f6171", marginBottom: 28 }}>
          Gulsaga Hospitality now works directly with travellers, hotel partners
          and members. Hotel partner registration and management remain active.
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
            <BedDouble size={16} aria-hidden="true" /> Find a stay{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to="/membership" className="travel-outline">
            <Crown size={16} aria-hidden="true" /> Explore membership
          </Link>
          <Link to="/support" className="travel-outline">
            <Headphones size={16} aria-hidden="true" /> Contact support
          </Link>
        </div>
        <p style={{ marginTop: 28, fontSize: 14, color: "#4f6171" }}>
          Managing a hotel or resort?{" "}
          <Link
            to="/login"
            search={{ redirect: "/partner" }}
            style={{
              textDecoration: "underline",
              fontWeight: 700,
              color: "#0b2339",
            }}
          >
            Sign in to the Hotel Partner portal
          </Link>
          .
        </p>
      </section>
    </Layout>
  );
}
