import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  CirclePlay,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  Star,
  UsersRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/hotel-layout";
import { DestinationPitch } from "@/components/destination-pitch";
import { PreviewImage } from "@/components/preview-image";
import { RoomGuestsPicker } from "@/components/room-guests-picker";
import { useHomeContent, type HomeMedia } from "@/lib/home-content";
import { isSamplePublicResort, isVerifiedPublicResort } from "@/lib/partner-live";
import { pageHead } from "@/lib/hotel-data";
import { addCalendarDays, formatDisplayDate, hotelToday, nightsBetween } from "@/lib/hotel-home-search";
import { legacyRoomGuests, occupancyLabel, parseRoomGuests, roomTotals } from "@/lib/room-guests";
import { hotelMarketDefaults } from "@/lib/travel-marketplace";

type ResortDetailSearch = {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  nights?: number;
  rooms?: number;
  guests?: number;
  occupancy?: string;
};

export const Route = createFileRoute("/resorts/$resortId")({
  validateSearch: (search: Record<string, unknown>): ResortDetailSearch => {
    const out: ResortDetailSearch = {};
    if (typeof search["destination"] === "string" && search["destination"].trim()) {
      out.destination = search["destination"].trim().slice(0, 80);
    }
    if (typeof search["checkIn"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search["checkIn"])) {
      out.checkIn = search["checkIn"];
    }
    if (typeof search["checkOut"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search["checkOut"])) {
      out.checkOut = search["checkOut"];
    }
    const nights = Number(search["nights"]);
    if (Number.isInteger(nights) && nights >= 1 && nights <= 14) out.nights = nights;
    const rooms = Number(search["rooms"]);
    if (Number.isInteger(rooms) && rooms >= 1 && rooms <= 3) out.rooms = rooms;
    const guests = Number(search["guests"]);
    if (Number.isInteger(guests) && guests >= 1 && guests <= 18) out.guests = guests;
    if (typeof search["occupancy"] === "string" && search["occupancy"].length <= 500) {
      if (parseRoomGuests(search["occupancy"])) out.occupancy = search["occupancy"];
    }
    return out;
  },
  head: () => pageHead("Stay details – Rooms and Facilities", "Explore rooms, facilities, location details and send an enquiry for your stay."),
  component: ResortDetails,
});

function ResortDetails() {
  const { resortId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { resorts, contentLoaded, footerContent } = useHomeContent();
  const resort = resorts.find((item) => item.id === resortId || item.id === "partner-" + resortId);
  const [selectedMedia, setSelectedMedia] = useState<HomeMedia | null>(null);
  const [checkIn, setCheckIn] = useState(search.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(search.checkOut ?? "");
  const [occupancy, setOccupancy] = useState(
    () => parseRoomGuests(search.occupancy) ?? legacyRoomGuests(search.rooms ?? 1, search.guests ?? 2),
  );
  const [formError, setFormError] = useState("");
  const today = hotelToday();
  const totals = roomTotals(occupancy);

  if (!contentLoaded) {
    return (
      <Layout resortMode>
        <section className="resort-detail-not-found" role="status">
          <p className="eyebrow">LOADING STAY</p>
          <h1>Loading property details…</h1>
        </section>
      </Layout>
    );
  }

  if (!resort) {
    return (
      <Layout resortMode>
        <section className="resort-detail-not-found">
          <p className="eyebrow">STAY NOT FOUND</p>
          <h1>This stay is not in the catalogue.</h1>
          <Button variant="outline" asChild>
            <Link to="/compare" search={hotelMarketDefaults}>
              <ArrowLeft /> Back to stays
            </Link>
          </Button>
        </section>
      </Layout>
    );
  }

  const backSearch = {
    ...hotelMarketDefaults,
    ...(search.destination ? { destination: search.destination } : {}),
    ...(checkIn ? { date: checkIn } : {}),
    ...(checkOut ? { checkout: checkOut } : {}),
    nights: checkIn && checkOut ? Math.max(1, Math.min(14, nightsBetween(checkIn, checkOut) || 3)) : (search.nights ?? 3),
    rooms: totals.rooms,
    guests: totals.guests,
    occupancy,
  };

  const contactSearch = {
    hotel: resort.name,
    ...(checkIn ? { checkIn } : {}),
    ...(checkOut ? { checkOut } : {}),
    ...(checkIn && checkOut ? { nights: nightsBetween(checkIn, checkOut) } : search.nights ? { nights: search.nights } : {}),
    rooms: totals.rooms,
    guests: totals.guests,
    occupancy: JSON.stringify(occupancy),
  };

  const detail = resort.detail;
  const heroMedia =
    detail.gallery.find((media) => media.src === selectedMedia?.src) ??
    (detail.video?.src === selectedMedia?.src ? detail.video : null) ??
    detail.gallery[0] ??
    resort.media;
  const imageAlt = heroMedia.name || `${resort.name}, ${resort.location}`;
  const mapQuery = encodeURIComponent(`${resort.name}, ${resort.location}`);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  const handleAvailabilityEnquiry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    if (checkIn && checkIn < today) {
      setFormError("Check-in date cannot be in the past.");
      return;
    }
    if (checkIn && checkOut) {
      const nights = nightsBetween(checkIn, checkOut);
      if (nights < 1) {
        setFormError("Choose a check-out date after check-in.");
        return;
      }
      if (nights > 14) {
        setFormError("Choose a stay of up to 14 nights.");
        return;
      }
    }
    void navigate({ to: "/contact", search: contactSearch });
  };

  const mailtoSubject = encodeURIComponent(`Availability enquiry — ${resort.name}`);
  const mailtoBody = encodeURIComponent(
    [
      `Property: ${resort.name}`,
      ...(checkIn ? [`Check-in: ${formatDisplayDate(checkIn)}`] : []),
      ...(checkOut ? [`Check-out: ${formatDisplayDate(checkOut)}`] : []),
      `Rooms & guests: ${occupancyLabel(occupancy)}`,
      "",
      "Please confirm current availability, room options and applicable rates.",
    ].join("\n"),
  );

  const isSampleResort = isSamplePublicResort(resort);
  const showVerifiedBadge = isVerifiedPublicResort(resort);

  return (
    <Layout resortMode>
      <div className="resort-detail-page">
        <div className="resort-detail-breadcrumb">
          <Link to="/compare" search={backSearch}>
            <ArrowLeft size={13} /> Back to results
          </Link>
          <ChevronRight size={13} />
          <Link to="/resorts">Stays</Link>
          <ChevronRight size={13} />
          <Link to="/destinations">{resort.region}</Link>
          <ChevronRight size={13} />
          <span>{resort.name}</span>
        </div>

        <section className="resort-detail-hero">
          <div className="resort-detail-gallery">
            <div className="resort-detail-main-image">
              {heroMedia.type === "video" ? (
                <video
                  aria-label={imageAlt}
                  controls
                  playsInline
                  preload="metadata"
                  src={heroMedia.src}
                />
              ) : (
                <PreviewImage
                  src={heroMedia.src}
                  alt={imageAlt}
                  width={1300}
                  height={780}
                  loading="eager"
                />
              )}
              <div className="resort-detail-image-shade" />
              <span className="resort-detail-photo-count">
                <Camera size={15} /> Illustrative preview · confirm property imagery
              </span>
            </div>
            <div className="resort-detail-side-images">
              {detail.gallery.slice(0, 3).map((media, index) => (
                <button
                  aria-label={`View gallery image ${index + 1}: ${media.name}`}
                  aria-pressed={heroMedia.src === media.src}
                  className="resort-detail-gallery-thumb"
                  key={`${media.src}-${index}`}
                  onClick={() => setSelectedMedia(media)}
                  type="button"
                >
                  {media.type === "video" ? (
                    <span className="resort-detail-video-thumb">
                      <CirclePlay size={24} /> Video preview
                    </span>
                  ) : (
                    <PreviewImage
                      src={media.src}
                      alt={`${media.name} - resort gallery preview`}
                      width={360}
                      height={220}
                      loading="lazy"
                    />
                  )}
                  <span>{index === 0 ? "Property" : `Gallery ${index + 1}`}</span>
                </button>
              ))}
              {detail.video && (
                <button
                  aria-label="View resort video"
                  aria-pressed={heroMedia.src === detail.video.src}
                  className="resort-detail-gallery-thumb resort-detail-video-button"
                  onClick={() => setSelectedMedia(detail.video)}
                  type="button"
                >
                  <CirclePlay size={25} />
                  <span>Resort video</span>
                </button>
              )}
            </div>
          </div>

          <div className="resort-detail-summary">
            <p className="eyebrow">{detail.category || "CURATED STAY"}</p>
            <h1>{resort.name}</h1>
            <p className="resort-detail-location">
              <MapPin size={16} /> {resort.location}
            </p>
            {showVerifiedBadge ? (
              <span className="resort-detail-verified">
                <BadgeCheck size={15} /> Verified Gulsaga partner
              </span>
            ) : (
              <div className="resort-detail-trust-note">
                <ShieldCheck size={17} />
                <span>
                  {isSampleResort
                    ? "Sample listing — property details and partner verification require confirmation."
                    : "Property details and partner verification are confirmed on enquiry."}
                </span>
              </div>
            )}
            <p className="resort-detail-summary-copy">{resort.description}</p>
            <div className="resort-detail-tags">
              {resort.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <div className="resort-detail-summary-actions">
              <Button size="lg" asChild>
                <Link to="/contact" search={contactSearch}>
                  Send enquiry <ArrowRight />
                </Link>
              </Button>
              <Link to="/compare" search={backSearch}>
                <CalendarDays size={16} /> Back to comparison
              </Link>
            </div>
            <p className="resort-detail-no-rating">
              <Star size={15} /> Guest ratings appear when verified reviews are available.
            </p>
          </div>
        </section>

        <nav className="resort-detail-nav" aria-label="Resort details">
          {[
            ["Overview", "#overview"],
            ["Rooms & suites", "#rooms"],
            ["Amenities", "#amenities"],
            ["Experiences", "#experiences"],
            ["Location", "#location"],
            ["Nearby", "#getting-here"],
            ["Reviews", "#reviews"],
          ].map(([label, href]) => (
            <a href={href} key={href}>
              {label}
            </a>
          ))}
        </nav>

        <main className="resort-detail-content">
          <div className="resort-detail-primary">
            <section className="resort-detail-section" id="overview">
              <p className="eyebrow">A GULSAGA STAY</p>
              <h2>The {resort.name} experience</h2>
              <p>{detail.longDescription}</p>
              <p className="resort-detail-preview-disclaimer">
                This page is a property preview. Confirm exact facilities, inclusions and
                availability with Gulsaga before making travel plans.
              </p>
            </section>

            <section className="resort-detail-section" id="rooms">
              <div className="resort-detail-section-heading">
                <div>
                  <p className="eyebrow">CHOOSE A ROOM</p>
                  <h2>Rooms &amp; suites</h2>
                </div>
                <span>Details confirmed on enquiry</span>
              </div>
              <div className="resort-detail-rooms">
                {detail.rooms.map((room, index) => (
                  <article className="resort-detail-room-card" key={`${room.name}-${index}`}>
                    <div className="resort-detail-room-image">
                      <PreviewImage
                        src={room.image.src}
                        alt={`${room.name} illustrative room preview`}
                        width={500}
                        height={300}
                        loading="lazy"
                      />
                      <span>Room preview</span>
                    </div>
                    <div className="resort-detail-room-copy">
                      <h3>{room.name}</h3>
                      <p className="resort-detail-room-capacity">
                        <UsersRound size={13} /> {room.capacity}
                      </p>
                      <p>{room.description}</p>
                      <div className="resort-detail-room-amenities">
                        {room.amenities.map((amenity) => (
                          <span key={amenity}>{amenity}</span>
                        ))}
                      </div>
                      <div className="resort-detail-room-footer">
                        <span>
                          {room.previewOnly
                            ? "Sample details · confirm with property"
                            : room.baseRate
                              ? `₹${room.baseRate.toLocaleString("en-IN")} / night · indicative, taxes extra`
                              : "Rate confirmed on enquiry"}
                        </span>
                        <Link to="/contact" search={contactSearch}>
                          Enquire <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <p className="resort-detail-preview-disclaimer">
                {detail.rooms.some((r) => Boolean(r.baseRate))
                  ? "Indicative base room rates come from the database; confirm final taxes, child charges and date-specific availability on enquiry."
                  : "No nightly prices are shown because verified live rates are not connected for this property."}
              </p>
            </section>

            <DestinationPitch place={`${resort.region} ${resort.location}`} />

            <section className="resort-detail-section" id="amenities">
              <p className="eyebrow">PROPERTY DETAILS</p>
              <h2>Facilities & amenities</h2>
              <div className="resort-detail-amenities">
                {detail.amenities.map((amenity) => (
                  <div key={amenity}>
                    <Check size={18} />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
              <p className="resort-detail-preview-disclaimer">
                Items marked to confirm are not verified on-site facilities.
              </p>
            </section>

            <section className="resort-detail-section" id="experiences">
              <p className="eyebrow">MAKE IT MEMORABLE</p>
              <h2>Experiences to explore</h2>
              <div className="resort-detail-experiences">
                {detail.experiences.map((experience, index) => (
                  <article className="resort-detail-experience-card" key={experience}>
                    <PreviewImage
                      src={
                        detail.gallery[index % Math.max(detail.gallery.length, 1)]?.src ??
                        resort.media.src
                      }
                      alt={`${experience} illustrative preview`}
                      width={500}
                      height={260}
                      loading="lazy"
                    />
                    <div>
                      <Sparkles size={15} />
                      <span>{experience}</span>
                    </div>
                  </article>
                ))}
              </div>
              <p className="resort-detail-preview-disclaimer">
                Experience ideas are illustrative; confirm what the property offers and seasonal
                availability.
              </p>
            </section>

            <section className="resort-detail-section" id="getting-here">
              <p className="eyebrow">PLAN YOUR JOURNEY</p>
              <h2>Nearby & how to reach</h2>
              <ul className="resort-detail-nearby-list">
                {detail.nearbyAttractions.map((place) => (
                  <li key={place}>
                    <MapPin size={15} /> {place}
                  </li>
                ))}
              </ul>
              <p>{detail.howToReach}</p>
              <a
                className="resort-detail-directions-link"
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={15} /> Open route search <ArrowUpRight size={14} />
              </a>
            </section>
          </div>

          <aside className="resort-detail-sidebar">
            <section className="resort-detail-location-card" id="location">
              <p className="eyebrow">FIND YOUR WAY</p>
              <h2>Location</h2>
              <p>
                <MapPin size={15} /> {resort.name}, {resort.location}
              </p>
              <div className="resort-detail-map-preview">
                <MapPin size={30} />
                <span>Map search preview</span>
              </div>
              <a href={mapUrl} target="_blank" rel="noreferrer">
                Search on Google Maps <ArrowUpRight size={15} />
              </a>
              <small>Map search results may not indicate an exact property pin.</small>
            </section>

            <section className="resort-detail-review-card" id="reviews">
              <p className="eyebrow">GUEST VOICES</p>
              <h2>Guest reviews</h2>
              <div className="resort-detail-review-empty">
                <BadgeCheck size={24} />
                <strong>No verified reviews yet</strong>
                <p>Guest ratings and verified-stay reviews will appear here when available.</p>
              </div>
              <Link to="/experiences">
                Explore member stories <ArrowRight size={14} />
              </Link>
              <p className="resort-detail-preview-disclaimer">
                Only approved community stories are shown as reviews; a stay is never marked
                verified without booking confirmation.
              </p>
            </section>

            <section className="resort-detail-availability-card">
              <p className="eyebrow">PLAN A STAY</p>
              <h2>Request a quote</h2>
              <form onSubmit={handleAvailabilityEnquiry} noValidate>
                <label>
                  Check-in
                  <input
                    min={today}
                    name="checkIn"
                    value={checkIn}
                    onChange={(event) => {
                      const val = event.currentTarget.value;
                      setCheckIn(val);
                      setFormError("");
                      if (checkOut && val && (checkOut <= val || nightsBetween(val, checkOut) > 14)) {
                        setCheckOut("");
                      }
                    }}
                    type="date"
                  />
                </label>
                <label>
                  Check-out
                  <input
                    min={addCalendarDays(checkIn || today, 1)}
                    max={checkIn ? addCalendarDays(checkIn, 14) : undefined}
                    name="checkOut"
                    value={checkOut}
                    disabled={!checkIn}
                    onChange={(event) => {
                      setCheckOut(event.currentTarget.value);
                      setFormError("");
                    }}
                    type="date"
                  />
                </label>
                <div>
                  <RoomGuestsPicker value={occupancy} onChange={setOccupancy} />
                </div>
                {formError && (
                  <p role="alert" style={{ color: "#a3271c", fontSize: 13, fontWeight: 600, margin: 0 }}>
                    {formError}
                  </p>
                )}
                <Button type="submit">
                  Continue to enquiry <ArrowRight size={15} />
                </Button>
              </form>
              <small>
                Your dates and room allocation carry forward to the reviewable enquiry form.{" "}
                <a
                  href={`mailto:${footerContent.email}?subject=${mailtoSubject}&body=${mailtoBody}`}
                  style={{ textDecoration: "underline" }}
                >
                  Prefer email?
                </a>
              </small>
            </section>

            <section className="resort-detail-membership-card">
              <div className="resort-detail-membership-copy">
                <p className="eyebrow">GULSAGA MEMBERSHIP</p>
                <h2>Make more of every escape.</h2>
                <ul>
                  {detail.membershipBenefits.map((benefit) => (
                    <li key={benefit}>
                      <Check size={14} /> {benefit}
                    </li>
                  ))}
                </ul>
                <Link to="/membership">
                  Explore membership <ArrowRight size={15} />
                </Link>
              </div>
            </section>
          </aside>
        </main>

        <section className="resort-detail-footer">
          <div>
            <p className="eyebrow">PLAN YOUR NEXT ESCAPE</p>
            <h2>Curious about {resort.name}?</h2>
            <p>Tell us what you have in mind and our team can help you explore this stay.</p>
          </div>
          <Button size="lg" asChild>
            <Link to="/contact" search={contactSearch}>
              Send enquiry <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
    </Layout>
  );
}
