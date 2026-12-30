import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  Check,
  Crown,
  Handshake,
  Headset,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  HeartHandshake,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Layout } from "@/components/hotel-layout";
import { Button } from "@/components/ui/button";
import {
  useHomeContent,
  type ContactInquiryCategory,
} from "@/lib/home-content";
import { pageHead } from "@/lib/hotel-data";
import { apiRequest } from "@/lib/experience-api";
import { formatDisplayDate } from "@/lib/hotel-home-search";
import { occupancyLabel, parseRoomGuests } from "@/lib/room-guests";

const isPreview = import.meta.env.VITE_PRESENTATION_PREVIEW === "true";

const categoryIcons = {
  bed: BedDouble,
  crown: Crown,
  rings: HeartHandshake,
  handshake: Handshake,
  calendar: CalendarDays,
} satisfies Record<ContactInquiryCategory["icon"], typeof BedDouble>;

type ContactSearch = {
  hotel: string;
  category?: string;
  checkIn?: string;
  checkOut?: string;
  nights?: number;
  rooms?: number;
  guests?: number;
  occupancy?: string;
};

export function resolveLegacyCategory(search: ContactSearch): { category: string; realHotel: string } {
  const cat = (search.category ?? "").trim().toLowerCase();
  const rawHotel = search.hotel.trim();
  const decoded = rawHotel.toLowerCase();
  // Map ONLY exact known legacy service phrases; preserve real hotel names untouched.
  if (cat === "art-residency" || decoded === "art residency enquiry") {
    return { category: "art-residency", realHotel: cat === "art-residency" && rawHotel ? rawHotel : "" };
  }
  if (cat === "destination-weddings" || decoded === "destination wedding enquiry") {
    return { category: "destination-weddings", realHotel: cat === "destination-weddings" && rawHotel ? rawHotel : "" };
  }
  if (cat === "membership" || decoded === "membership enquiry" || decoded === "custom membership") {
    return { category: "membership", realHotel: "" };
  }
  return { category: cat || (rawHotel ? "stay" : ""), realHotel: rawHotel };
}

export function initialLabelForCategory(resolvedCategory: string, categories: ContactInquiryCategory[]): string {
  const find = (re: RegExp) => categories.find((c) => re.test(c.label))?.label;
  if (resolvedCategory === "art-residency") return find(/\bart\b|residenc/i) ?? "Art Residency";
  if (resolvedCategory === "destination-weddings") return find(/wedding|celebrat/i) ?? "Destination Weddings";
  if (resolvedCategory === "membership") return find(/member/i) ?? "Membership Inquiry";
  if (resolvedCategory === "stay") return find(/resort|stay|book/i) ?? categories[0]?.label ?? "Resort Bookings";
  return "";
}

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): ContactSearch => {
    const out: ContactSearch = {
      hotel:
        typeof search["hotel"] === "string"
          ? search["hotel"].slice(0, 140)
          : "",
    };
    if (typeof search["category"] === "string" && search["category"].length <= 60) {
      out.category = search["category"].trim();
    }
    if (
      typeof search["checkIn"] === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(search["checkIn"])
    ) {
      out.checkIn = search["checkIn"];
    }
    if (
      typeof search["checkOut"] === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(search["checkOut"])
    ) {
      out.checkOut = search["checkOut"];
    }
    const nights = Number(search["nights"]);
    if (Number.isInteger(nights) && nights >= 1 && nights <= 14)
      out.nights = nights;
    const rooms = Number(search["rooms"]);
    if (Number.isInteger(rooms) && rooms >= 1 && rooms <= 3) out.rooms = rooms;
    const guests = Number(search["guests"]);
    if (Number.isInteger(guests) && guests >= 1 && guests <= 18)
      out.guests = guests;
    if (
      typeof search["occupancy"] === "string" &&
      search["occupancy"].length <= 500
    ) {
      if (parseRoomGuests(search["occupancy"]))
        out.occupancy = search["occupancy"];
    }
    return out;
  },
  head: () =>
    pageHead(
      "Contact Us",
      "Send a stay enquiry or plan your next holiday with Gulsaga Hospitality.",
    ),
  component: Contact,
});

function buildInitialMessage(s: ContactSearch): string {
  const { category: resolvedCat, realHotel } = resolveLegacyCategory(s);
  if (resolvedCat === "art-residency") {
    return "Art residency enquiry:\nCreative discipline: \nPreferred destination / season: \nDates / duration: ";
  }
  if (resolvedCat === "destination-weddings") {
    return "Destination wedding enquiry:\nApprox. guest count: \nPreferred destination / season: \nRoom block needed: ";
  }
  if (resolvedCat === "membership") {
    return s.hotel && /custom/i.test(s.hotel)
      ? "Custom membership enquiry:\nGroup size / requirements: \nPreferred destinations: "
      : "Membership enquiry:\nPlan of interest: \nPlease share approved tier terms and fee schedule.";
  }
  const parts: string[] = [];
  if (realHotel) parts.push(`Property: ${realHotel}`);
  if (s.checkIn && s.checkOut) {
    parts.push(
      `Dates: ${formatDisplayDate(s.checkIn)} to ${formatDisplayDate(s.checkOut)}${s.nights ? ` (${s.nights} ${s.nights === 1 ? "night" : "nights"})` : ""}`,
    );
  } else if (s.nights) {
    parts.push(
      `Preferred duration: ${s.nights} ${s.nights === 1 ? "night" : "nights"} (dates flexible)`,
    );
  }
  const parsedOcc = parseRoomGuests(s.occupancy);
  if (parsedOcc) {
    const perRoom = parsedOcc
      .map((r, i) => {
        const ages = r.childAges.length
          ? `, ${r.childAges.length} child${r.childAges.length === 1 ? "" : "ren"} (ages: ${r.childAges.map((a) => (a === 0 ? "under 1" : String(a))).join(", ")})`
          : "";
        return `Room ${i + 1}: ${r.adults} adult${r.adults === 1 ? "" : "s"}${ages}`;
      })
      .join("; ");
    parts.push(`Guests: ${occupancyLabel(parsedOcc)} (${perRoom})`);
  } else if (s.rooms || s.guests) {
    parts.push(`Guests: ${s.rooms ?? 1} room(s), ${s.guests ?? 2} guest(s)`);
  }
  if (!parts.length) return "";
  return `Enquiry details:\n${parts.join("\n")}\nPlease confirm availability, rates & taxes.`.slice(
    0,
    500,
  );
}

function Contact() {
  const search = Route.useSearch();
  const { contactPageContent, footerContent } = useHomeContent();
  const resolved = resolveLegacyCategory(search);
  const [messageText, setMessageText] = useState(() =>
    buildInitialMessage(search),
  );
  const [selectedCategory, setSelectedCategory] = useState(() =>
    initialLabelForCategory(resolved.category, contactPageContent.inquiryCategories),
  );
  const [submissionSuccess, setSubmissionSuccess] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const whatsappNumber = footerContent.whatsappNumber.replace(/\D/g, "");
  const mapQuery = encodeURIComponent(footerContent.location);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&z=12&output=embed`;

  const submitEnquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSubmissionSuccess("");
    setSubmissionError("");
    const formData = new FormData(event.currentTarget);
    if (!accepted) {
      setSubmissionError(
        "Please accept the Terms & Conditions and Privacy Policy to continue.",
      );
      return;
    }
    if (isPreview) {
      setSubmissionError(
        "Live enquiries are disabled in this sample preview. No enquiry was submitted.",
      );
      return;
    }
    const form = event.currentTarget;
    setSending(true);
    try {
      const result = await apiRequest<{ reference: string }>("public/enquiry", {
        method: "POST",
        body: JSON.stringify({
          name: String(formData.get("name") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          phone: String(formData.get("phone") ?? "").trim(),
          type: selectedCategory || "General enquiry",
          message: String(formData.get("message") ?? "").trim(),
          accepted: true,
        }),
      });
      setSubmissionSuccess(
        `Thank you! Your enquiry has been received. Reference: ${result.data.reference}. A confirmation email will follow shortly.`,
      );
      form.reset();
      setMessageText("");
      setAccepted(false);
    } catch (reason) {
      setSubmissionError(
        reason instanceof Error
          ? reason.message
          : "Could not send your enquiry. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Layout home>
      <div className="contact-page">
        <section className="contact-hero">
          <img
            className="contact-hero-image"
            src={contactPageContent.heroMedia.src}
            alt=""
            fetchPriority="high"
          />
          <div className="contact-hero-shade" />
          <div className="contact-hero-copy">
            <p className="contact-eyebrow">{contactPageContent.heroEyebrow}</p>
            <h1>{contactPageContent.heroTitle}</h1>
            <p>{contactPageContent.heroDescription}</p>
          </div>
          <div className="contact-gold-wave" aria-hidden="true" />
        </section>

        <section
          className="contact-main"
          aria-label="Contact Gulsaga Hospitality"
        >
          <div className="contact-info-card">
            <div className="contact-card-heading">
              <Headset aria-hidden="true" />
              <div>
                <h2>{contactPageContent.contactHeading}</h2>
                <p>{contactPageContent.contactDescription}</p>
              </div>
            </div>
            <a
              className="contact-method"
              href={`tel:${footerContent.phone.replace(/[^\d+]/g, "")}`}
            >
              <Phone aria-hidden="true" />
              <span>
                <strong>Call Us</strong>
                <span>{footerContent.phone}</span>
              </span>
            </a>
            <a
              className="contact-method"
              href={`mailto:${footerContent.email}`}
            >
              <Mail aria-hidden="true" />
              <span>
                <strong>Email Us</strong>
                <span>{footerContent.email}</span>
              </span>
            </a>
            <a
              className="contact-method"
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hello Gulsaga, I would like to know more.")}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle aria-hidden="true" />
              <span>
                <strong>WhatsApp</strong>
                <span>{footerContent.whatsappNumber}</span>
              </span>
              <ArrowUpRight
                className="contact-method-arrow"
                aria-hidden="true"
              />
            </a>
          </div>

          <form className="contact-form-card" onSubmit={submitEnquiry}>
            <h2>Send Us a Message</h2>
            <div className="contact-form-grid">
              <label>
                <span>Full Name *</span>
                <input
                  name="name"
                  autoComplete="name"
                  placeholder="Enter your name"
                  required
                />
              </label>
              <label>
                <span>Email Address *</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  required
                />
              </label>
              <label>
                <span>Phone Number</span>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter your phone"
                />
              </label>
              <label>
                <span>Inquiry Type *</span>
                <select
                  name="category"
                  value={selectedCategory}
                  onChange={(event) =>
                    setSelectedCategory(event.currentTarget.value)
                  }
                  required
                >
                  <option value="" disabled>
                    Choose an enquiry type
                  </option>
                  {contactPageContent.inquiryCategories.map((category) => (
                    <option key={category.label} value={category.label}>
                      {category.label}
                    </option>
                  ))}
                  {!contactPageContent.inquiryCategories.some((c) => /\bart\b|residenc/i.test(c.label)) && (
                    <option value="Art Residency">Art Residency</option>
                  )}
                  {!contactPageContent.inquiryCategories.some((c) => /wedding|celebrat/i.test(c.label)) && (
                    <option value="Destination Weddings">Destination Weddings</option>
                  )}
                </select>
              </label>
            </div>
            <label className="contact-message-field">
              <span>Your Message *</span>
              <textarea
                name="message"
                maxLength={500}
                value={messageText}
                onChange={(event) => setMessageText(event.currentTarget.value)}
                placeholder="Tell us how we can help you..."
                required
              />
              <small>{messageText.length} / 500</small>
            </label>
            <label className="contact-terms">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.currentTarget.checked)}
              />
              <span>
                I accept the{" "}
                <a href="/policies?doc=terms" target="_blank" rel="noreferrer">
                  Terms &amp; Conditions
                </a>{" "}
                and{" "}
                <a
                  href="/policies?doc=privacy"
                  target="_blank"
                  rel="noreferrer"
                >
                  Privacy Policy
                </a>
                . *
              </span>
            </label>
            <Button
              className="contact-submit"
              type="submit"
              size="lg"
              disabled={sending}
            >
              <Send aria-hidden="true" />{" "}
              {sending ? "Sending…" : "Send enquiry"}
            </Button>
            {submissionError && (
              <p
                className="contact-submit-note"
                role="alert"
                style={{
                  color: "#a3271c",
                  background: "#fef2f1",
                  borderColor: "#eabcb7",
                }}
              >
                <AlertCircle aria-hidden="true" /> {submissionError}
              </p>
            )}
            {submissionSuccess && (
              <p className="contact-submit-note" role="status">
                <Check aria-hidden="true" /> {submissionSuccess}
              </p>
            )}
          </form>

          <section
            className="contact-office-card"
            aria-labelledby="contact-office-heading"
          >
            <div className="contact-office-details">
              <MapPin aria-hidden="true" />
              <div>
                <h2 id="contact-office-heading">
                  {contactPageContent.officeHeading}
                </h2>
                <strong>{contactPageContent.officeName}</strong>
                <p>{footerContent.location}</p>
                <p className="contact-office-hours">
                  {contactPageContent.officeHours}
                </p>
                <a
                  className="contact-map-link"
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin aria-hidden="true" /> {contactPageContent.mapLabel}{" "}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
            </div>
            {contactPageContent.officeImage && (
              <img
                className="contact-office-image"
                src={contactPageContent.officeImage.src}
                alt="Gulsaga Hospitality office"
                loading="lazy"
              />
            )}
            <iframe
              className="contact-map"
              title={`Map showing ${footerContent.location}`}
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </section>
        </section>

        <section className="contact-categories-section">
          <div className="contact-section-title">
            <span />
            <h2>What Can We Help You With?</h2>
            <span />
          </div>
          <div className="contact-category-grid">
            {contactPageContent.inquiryCategories.map((category) => {
              const Icon = categoryIcons[category.icon];
              return (
                <button
                  className={`contact-category-card${selectedCategory === category.label ? " selected" : ""}`}
                  key={category.label}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(category.label);
                    document
                      .querySelector(".contact-form-card")
                      ?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                  }}
                >
                  <Icon aria-hidden="true" />
                  <strong>{category.label}</strong>
                  <span>{category.description}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="contact-social-section">
          <p className="contact-eyebrow">STAY CONNECTED</p>
          <h2>Follow the journey.</h2>
          <p>
            Travel inspiration, upcoming experiences and thoughtful escapes from
            Gulsaga.
          </p>
          <div className="contact-social-links">
            {footerContent.socials
              .filter((social) => /^https?:\/\//i.test(social.href))
              .map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {social.label} <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
