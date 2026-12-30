import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Compass,
  Crown,
  Flower2,
  Headphones,
  HeartHandshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import fallback from "@/assets/destinations/juna-mahal.webp";
import beachVillaImg from "@/assets/destinations/destination-goa.jpg";
import hillRetreatImg from "@/assets/destinations/destination-himachal.jpg";
import lakeStayImg from "@/assets/resort-river.jpg";
import weddingImg from "@/assets/resort-pool.jpg";
import { HotelHomeSearch } from "@/components/hotel-home-search";
import { Layout } from "@/components/hotel-layout";
import {
  initialHomeContent,
  useHomeContent,
  type HomeMedia,
} from "@/lib/home-content";
import { isSamplePublicResort, isVerifiedPublicResort } from "@/lib/partner-live";
import { pageHead } from "@/lib/hotel-data";
import { defaultMembershipPlans } from "@/lib/membership-data";
import {
  hotelMarketDefaults,
  hotelMatchesCategory,
} from "@/lib/travel-marketplace";
import "../hotel-home.css";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Hotels, Resorts & Holiday Membership in India",
      "Compare hotels and resorts across India, enquire directly for your dates, or explore Gulsaga holiday membership plans.",
    ),
  component: Index,
});

const isPreview = import.meta.env.VITE_PRESENTATION_PREVIEW === "true";

function Photo({
  media,
  alt,
  className,
  priority = false,
}: {
  media: HomeMedia;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [src, setSrc] = useState(media.src);
  useEffect(() => setSrc(media.src), [media.src]);
  if (media.type === "video") {
    return (
      <video
        className={className}
        src={media.src}
        aria-label={alt}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      />
    );
  }
  return (
    <img
      src={src}
      className={className}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      onError={() => setSrc((prev) => (prev === fallback ? prev : fallback))}
    />
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="hotel-home-section-heading">
      <div>
        <p className="hotel-home-kicker">{eyebrow}</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

function Index() {
  const {
    content,
    destinations,
    resorts,
    membershipPageContent,
    contentLoaded,
    catalogueError,
    retryCatalogue,
    isHidden,
  } = useHomeContent();
  const { hero, network, about, featured, invitation } = content;
  const hasCatalogueError =
    contentLoaded && Boolean(catalogueError) && !isPreview;
  const canSearch = !isHidden("/compare");
  const showMembership =
    !isHidden("home:membership") && !isHidden("/membership");
  const plans = membershipPageContent.tiers ?? defaultMembershipPlans;

  const heroEyebrow = hero.hotelEyebrow?.trim() || "Gulsaga Hospitality";
  const heroTitle =
    hero.hotelTitle?.trim() ||
    initialHomeContent.hero.hotelTitle ||
    "Where will you wake up?";
  const heroDescription =
    hero.hotelDescription?.trim() ||
    "Compare hotels and resorts across India. Ask us about your dates.";
  const heroPrimaryLabel =
    hero.hotelPrimaryLabel?.trim() ||
    initialHomeContent.hero.hotelPrimaryLabel ||
    "Search stays";
  const heroMedia = hero.image?.src
    ? hero.image
    : { src: fallback, type: "image" as const, name: "Juna Mahal" };

  // Build stay categories strictly from supported catalogue properties
  const categorySeeds = [
    {
      key: "Heritage stays",
      subtitle: "Palaces & storied retreats",
      fallbackImg: fallback,
    },
    {
      key: "Beach villas",
      subtitle: "Coastal gardens & villas",
      fallbackImg: beachVillaImg,
    },
    {
      key: "Hill retreats",
      subtitle: "Valley air & nature trails",
      fallbackImg: hillRetreatImg,
    },
    {
      key: "Lakeside stays",
      subtitle: "Backwaters & wellness",
      fallbackImg: lakeStayImg,
    },
  ]
    .map((cat) => {
      const matches = resorts.filter((r) => hotelMatchesCategory(r, cat.key));
      return {
        ...cat,
        count: matches.length,
        media: cat.key === "Lakeside stays"
          ? { src: cat.fallbackImg, type: "image" as const, name: cat.key }
          : (matches[0]?.media ?? {
              src: cat.fallbackImg,
              type: "image" as const,
              name: cat.key,
            }),
      };
    })
    .filter((cat) => cat.count > 0);

  return (
    <Layout hotelHome>
      <div className="hotel-homepage">
        {!isHidden("home:hero") && (
          <section className="gs-split-hero-wrap" aria-label="Find a stay">
            <div className="gs-split-hero">
              <div className="gs-split-hero-copy">
                <svg
                  className="gs-hero-arch"
                  viewBox="0 0 280 380"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M20 380V145C20 85 75 40 140 12C205 40 260 85 260 145V380"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <path
                    d="M38 380V152C38 100 84 60 140 34C196 60 242 100 242 152V380"
                    stroke="currentColor"
                    strokeWidth="0.6"
                  />
                </svg>
                <p className="gs-hero-eyebrow">{heroEyebrow}</p>
                <h1>{heroTitle}</h1>
                <p className="gs-hero-description">{heroDescription}</p>
                <div className="gs-hero-links">
                  {canSearch && (
                    <Link
                      to="/compare"
                      search={hotelMarketDefaults}
                      className="gs-hero-inline-link"
                    >
                      Browse all stays{" "}
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  )}
                  <span className="gs-hero-note">
                    Search and compare stays without joining
                  </span>
                </div>
              </div>
              <div className="gs-split-hero-media">
                <Photo
                  media={heroMedia}
                  alt={heroMedia.name || "Juna Mahal heritage resort"}
                  className="gs-split-hero-image"
                  priority
                />
              </div>
            </div>
            {canSearch ? (
              <div className="hotel-home-container gs-hero-search-overlap">
                <HotelHomeSearch primaryLabel={heroPrimaryLabel} />
              </div>
            ) : (
              <div className="hotel-home-container gs-hero-search-overlap">
                <div className="hotel-home-status" role="status">
                  Hotel comparison is currently unavailable.{" "}
                  <Link to="/resorts">Explore our resorts</Link>.
                </div>
              </div>
            )}
          </section>
        )}

        {isHidden("home:hero") && canSearch && (
          <section className="hotel-home-container hotel-home-search-only">
            <h1>{heroTitle}</h1>
            <HotelHomeSearch primaryLabel={heroPrimaryLabel} />
          </section>
        )}

        {/* Slim ivory membership invitation immediately below search */}
        {showMembership && (
          <section
            className="hotel-home-container gs-member-strip-wrap"
            aria-label="Gulsaga membership invitation"
          >
            <div className="gs-member-strip">
              <div className="gs-mini-card" aria-hidden="true">
                <Crown size={14} />
                <span>GULSAGA</span>
                <small>MEMBERSHIP</small>
              </div>
              <div className="gs-member-strip-copy">
                <strong>Explore Gulsaga Membership</strong>
                <p>
                  {plans.map((p) => p.name).join(" · ")} — review approved plan
                  inclusions, validity and terms separately from direct stays.
                </p>
              </div>
              <div className="gs-member-strip-actions">
                <a href="/membership#choose-plan" className="gs-navy-btn">
                  Compare plans <ArrowRight size={15} aria-hidden="true" />
                </a>
                <Link
                  to="/login"
                  search={{ redirect: "/dashboard" }}
                  className="hotel-home-text-link"
                >
                  Member sign in
                </Link>
              </div>
            </div>
          </section>
        )}

        <div className="hotel-home-container hotel-home-content">
          {hasCatalogueError && (
            <div
              className="hotel-home-status hotel-home-status-error"
              role="alert"
            >
              <span>
                We could not refresh live property listings ({catalogueError}).
                Showing saved catalogue details for planning.
              </span>
              <button type="button" onClick={retryCatalogue}>
                Try again
              </button>
            </div>
          )}

          {!contentLoaded && (
            <div role="status" className="hotel-home-status hotel-home-loading">
              <span aria-hidden="true" />
              Loading destinations and stay listings…
            </div>
          )}

          {/* Find your kind of stay — real filterable categories */}
          {contentLoaded && canSearch && categorySeeds.length > 0 && (
            <section
              className="hotel-home-section"
              aria-label="Find your kind of stay"
            >
              <SectionHeading
                eyebrow="BY SETTING & STYLE"
                title="Find your kind of stay"
                description="Choose a style to filter hotels and resorts across India. Mountain views and every other category are in All stays."
              >
                <Link
                  className="hotel-home-text-link"
                  to="/compare"
                  search={hotelMarketDefaults}
                >
                  All stays <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </SectionHeading>
              <div className="hotel-home-destination-grid">
                {categorySeeds.map((cat) => (
                  <Link
                    key={cat.key}
                    to="/compare"
                    search={{ ...hotelMarketDefaults, category: cat.key }}
                    className="hotel-home-destination-card"
                  >
                    <Photo media={cat.media} alt={cat.key} />
                    <div>
                      <h3>{cat.key}</h3>
                      <span>
                        {cat.subtitle} · {cat.count}{" "}
                        {cat.count === 1 ? "stay" : "stays"}
                      </span>
                    </div>
                    <span className="hotel-home-dest-link" aria-hidden="true">
                      <ArrowRight size={17} />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Published destinations */}
          {contentLoaded && canSearch && (
            <section
              aria-label="Explore destinations"
              className="hotel-home-section"
            >
              <SectionHeading
                eyebrow="EXPLORE INDIA"
                title="Destinations"
                description="Choose a region to discover verified property stories and compare stays side by side."
              >
                <Link className="hotel-home-text-link" to="/destinations">
                  All destinations <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </SectionHeading>
              <div
                id="popular-destinations"
                className="hotel-home-destination-grid"
              >
                {destinations.slice(0, 4).map((d) => (
                  <Link
                    to="/destinations/$destinationId"
                    params={{ destinationId: d.slug || d.id }}
                    key={d.id}
                    className="hotel-home-destination-card"
                  >
                    <Photo media={d.media} alt={d.name} />
                    <div>
                      <h3>{d.name}</h3>
                      <span>{d.subtitle}</span>
                    </div>
                    <span className="hotel-home-dest-link" aria-hidden="true">
                      <ArrowRight size={17} />
                    </span>
                  </Link>
                ))}
              </div>
              {destinations.length === 0 && (
                <div className="hotel-home-empty">
                  <Compass size={26} aria-hidden="true" />
                  <p>No destinations are published yet.</p>
                  <Link to="/contact" search={{ hotel: "" }}>
                    Ask our team
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* Featured stays */}
          {contentLoaded &&
            !isHidden("home:featured") &&
            !isHidden("/resorts") && (
              <section
                className="hotel-home-section"
                aria-label="Featured stays"
              >
                <SectionHeading
                  eyebrow="THE GULSAGA COLLECTION"
                  title="Selected stays"
                  description={
                    isPreview || hasCatalogueError
                      ? "Sample catalogue listings. Confirm current room options, rates and availability before booking."
                      : "Explore rooms, facilities and locations directly before sending an availability enquiry."
                  }
                >
                  <Link to="/resorts" className="hotel-home-text-link">
                    View all {resorts.length} stays{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </SectionHeading>
                <div className="hotel-home-property-grid">
                  {resorts.slice(0, 3).map((r) => (
                    <article key={r.id} className="hotel-home-property-card">
                      <div className="hotel-home-property-image">
                        <Photo media={r.media} alt={r.name} />
                        {(isPreview || hasCatalogueError) && (
                          <span className="hotel-home-sample">
                            Catalogue listing
                          </span>
                        )}
                      </div>
                      <div className="hotel-home-property-copy">
                        <p className="hotel-home-property-location">
                          <MapPin size={14} aria-hidden="true" />
                          {r.location}
                        </p>
                        <h3>{r.name}</h3>
                        <p>{r.description}</p>
                        <div className="hotel-home-property-tags">
                          {r.tags.filter(Boolean).map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                        <div className="hotel-home-property-action">
                          <Link
                            to="/resorts/$resortId"
                            params={{ resortId: r.id }}
                            className="hotel-home-text-link"
                          >
                            View stay{" "}
                            <ArrowRight size={15} aria-hidden="true" />
                          </Link>
                          <span>
                            {isVerifiedPublicResort(r)
                              ? "Verified partner"
                              : isSamplePublicResort(r)
                                ? "Sample listing"
                                : "Rate on enquiry"}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
                {resorts.length === 0 && (
                  <div className="hotel-home-empty">
                    <Building2 size={26} aria-hidden="true" />
                    <p>No stays are currently listed.</p>
                    <Link to="/contact" search={{ hotel: "" }}>
                      Request assistance
                    </Link>
                  </div>
                )}
              </section>
            )}

          {/* Distinct Experiences: Art Residencies & Destination Weddings */}
          <section
            className="hotel-home-section gs-pillars-section"
            aria-label="Art residencies and celebrations"
          >
            <SectionHeading
              eyebrow="BEYOND A STAY"
              title="Experiences &amp; celebrations"
              description="Distinct hospitality programmes shaped around creativity, community and meaningful gatherings."
            />
            <div className="gs-pillars-grid">
              <article className="gs-pillar-card">
                <div className="gs-pillar-media">
                  <Photo
                    media={featured.media}
                    alt="Art residency retreats at Gulsaga"
                  />
                </div>
                <div className="gs-pillar-body">
                  <p className="hotel-home-kicker">
                    <Flower2 size={14} aria-hidden="true" /> ART RESIDENCIES
                  </p>
                  <h3>Stay, create and showcase</h3>
                  <p>
                    Explore creative residencies and authentic member stories
                    from stays across India.
                  </p>
                  <Link to="/experiences" className="hotel-home-text-link">
                    Explore experiences{" "}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
              <article className="gs-pillar-card">
                <div className="gs-pillar-media">
                  <img
                    src={weddingImg}
                    alt="Destination wedding venues"
                    loading="lazy"
                  />
                </div>
                <div className="gs-pillar-body">
                  <p className="hotel-home-kicker">
                    <HeartHandshake size={14} aria-hidden="true" /> CELEBRATIONS
                    &amp; WEDDINGS
                  </p>
                  <h3>Destination weddings</h3>
                  <p>
                    Ask our team about property venues, family room blocks and
                    celebration dates.
                  </p>
                  <Link
                    to="/contact"
                    search={{ hotel: "Destination wedding enquiry" }}
                    className="hotel-home-text-link"
                  >
                    Enquire about weddings{" "}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </div>
          </section>

          {/* More from Gulsaga (clean, zero agent/package clutter) */}
          <section
            className="hotel-home-section hotel-home-discover"
            aria-label="More from Gulsaga"
          >
            <SectionHeading
              eyebrow="MORE FROM GULSAGA"
              title="Explore the Gulsaga network"
              description="Learn about our hospitality partners, story and direct support."
            />
            <div className="hotel-home-more-grid">
              {!isHidden("home:network") && !isHidden("/network") && (
                <Link to="/network" id="hospitality-network">
                  <Building2 size={22} aria-hidden="true" />
                  <div>
                    <strong>{network.heading}</strong>
                    <p>Explore partner properties</p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              {!isHidden("home:about") && !isHidden("/about") && (
                <Link to="/about">
                  <ShieldCheck size={22} aria-hidden="true" />
                  <div>
                    <strong>{about.heading}</strong>
                    <p>Our story &amp; values</p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              {!isHidden("/experiences") && (
                <Link to="/experiences">
                  <CalendarDays size={22} aria-hidden="true" />
                  <div>
                    <strong>Member stories</strong>
                    <p>Reviews &amp; shared stays</p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              {!isHidden("home:invitation") && !isHidden("/contact") && (
                <Link to="/contact" search={{ hotel: "" }}>
                  <Headphones size={22} aria-hidden="true" />
                  <div>
                    <strong>{invitation.heading}</strong>
                    <p>Enquire directly with our team</p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
