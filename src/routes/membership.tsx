import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  FileText,
  Flower2,
  Gift,
  Headset,
  Heart,
  Mountain,
  SlidersHorizontal,
  Star,
  UsersRound,
} from "lucide-react";
import { Layout } from "@/components/hotel-layout";
import { PreviewImage } from "@/components/preview-image";
import { Button } from "@/components/ui/button";
import { useHomeContent, type MembershipBenefit } from "@/lib/home-content";
import { pageHead } from "@/lib/hotel-data";
import { defaultMembershipPlans, formatInr } from "@/lib/membership-data";

const benefitIcons = {
  bed: BedDouble,
  flower: Flower2,
  rings: Heart,
  mountain: Mountain,
  star: Star,
  gift: Gift,
  calendar: CalendarDays,
  support: Headset,
} as const;

const membershipPerkIcons = [BedDouble, Flower2, Heart, Star, Gift];

export const Route = createFileRoute("/membership")({
  head: () =>
    pageHead(
      "Gulsaga Membership",
      "Explore Gulsaga's five-year holiday membership, included experiences, payment options and official terms.",
    ),
  component: Membership,
});

function Membership() {
  const {
    membershipPageContent,
    membershipOfferMedia,
    membershipPlans,
    plansSource,
  } = useHomeContent();
  const activeTiers = membershipPlans.length
    ? membershipPlans
    : (membershipPageContent.tiers ?? defaultMembershipPlans);

  return (
    <Layout home>
      <div className="membership-page">
        <section className="membership-hero">
          {membershipPageContent.heroMedia.type === "video" ? (
            <video
              aria-label={membershipPageContent.heroMedia.name}
              autoPlay
              className="membership-hero-media"
              loop
              muted
              playsInline
              preload="none"
              src={membershipPageContent.heroMedia.src}
            />
          ) : (
            <PreviewImage
              src={membershipPageContent.heroMedia.src}
              alt="Luxury mountain resort and infinity pool at sunset"
              width={1920}
              height={650}
              loading="eager"
            />
          )}
          <div className="membership-hero-shade" />
          <div className="membership-hero-copy">
            <p className="eyebrow">GULSAGA HOSPITALITY MEMBERSHIP</p>
            <h1>
              Compare holiday
              <br />
              <span>memberships.</span>
            </h1>
            <p>
              Explore four membership tiers across participating Indian stays,
              art residencies and celebrations. Review tier-specific terms in
              writing before any payment.
            </p>
            <div className="membership-hero-actions">
              <Button size="lg" asChild>
                <a href="#choose-plan">
                  Compare plans <ArrowRight />
                </a>
              </Button>
              <Link
                className="membership-watch-link"
                to="/login"
                search={{ redirect: "/dashboard" }}
              >
                Member sign in <ArrowUpRight size={15} />
              </Link>
            </div>
            <p className="membership-hero-terms">
              Indicative tier fees exclude applicable taxes unless stated in the
              signed agreement. Promotional credit or refund terms apply only
              where confirmed in writing for your chosen tier.
            </p>
          </div>

          <a className="membership-scroll" href="#membership-benefits">
            {membershipPageContent.scrollLabel} <ArrowDown size={14} />
          </a>
        </section>

        <section
          className="membership-perk-strip"
          aria-label="Membership highlights"
        >
          <div className="membership-perk-inner">
            {membershipPageContent.highlights.map((highlight, index) => {
              const PerkIcon =
                membershipPerkIcons[index % membershipPerkIcons.length] ??
                BedDouble;
              return (
                <div key={`${index}-${highlight}`}>
                  <PerkIcon aria-hidden="true" />
                  <span>{highlight}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mplans" id="choose-plan">
          <h2>
            {membershipPageContent.plansHeading ??
              "Choose Your Membership Plan"}
          </h2>
          <p>Indicative tier fees shown below. Confirm taxes, stay limits and inclusions in writing before payment.</p>
          {import.meta.env.VITE_PRESENTATION_PREVIEW !== "true" &&
          plansSource === "fallback" ? (
            <p className="gs-sample-notice" role="status">
              Showing default plan schedule — live database plans are not yet
              published. Confirm final pricing and inclusions by enquiry.
            </p>
          ) : null}
          <div className="mplans-grid">
            {activeTiers.map((plan) => {
              const approvedBadge = plan.badge && !/most\s+popular/i.test(plan.badge) ? plan.badge : "";
              return (
                <article
                  className={`mplan${approvedBadge ? " recommended" : ""}`}
                  key={plan.id}
                >
                  {approvedBadge ? (
                    <span className="mplan-badge">{approvedBadge}</span>
                  ) : null}
                  {plan.image ? (
                    <img
                      className="mplan-img"
                      src={plan.image}
                      alt={`${plan.name} membership`}
                      loading="lazy"
                    />
                  ) : null}
                  <h3>{plan.name}</h3>
                  <div className="mplan-price">
                    {plan.contactOnly || !plan.priceInr
                      ? (plan.tagline ?? "Contact Us")
                      : formatInr(plan.priceInr)}
                    {!plan.contactOnly && plan.years ? (
                      <small>{plan.years} Years</small>
                    ) : null}
                  </div>
                  <ul>
                    {plan.features.filter(Boolean).map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  {plan.contactOnly ? (
                    <Link
                      className="mplan-btn"
                      to="/contact"
                      search={{ hotel: `${plan.name} Membership` }}
                    >
                      {plan.cta}
                    </Link>
                  ) : (
                    <Link
                      className="mplan-btn"
                      to="/membership/join"
                      search={{ plan: plan.id }}
                    >
                      {plan.cta}
                    </Link>
                  )}
                </article>
              );
            })}
          </div>

          <div
            className="gs-mcompare-wrap"
            role="region"
            aria-label="Compare membership plans"
            tabIndex={0}
          >
            <table className="gs-mcompare-table">
              <caption className="sr-only">
                Side-by-side comparison of Gulsaga membership plans
              </caption>
              <thead>
                <tr>
                  <th scope="col">Plan details</th>
                  {(activeTiers).map(
                    (plan) => (
                      <th scope="col" key={plan.id}>
                        {plan.name}
                        {plan.badge && !/most\s+popular/i.test(plan.badge) ? (
                          <span className="gs-mcompare-badge">
                            {plan.badge}
                          </span>
                        ) : null}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Indicative fee</th>
                  {(activeTiers).map(
                    (plan) => (
                      <td key={plan.id}>
                        {plan.contactOnly || !plan.priceInr
                          ? plan.tagline || "Custom quote"
                          : `${formatInr(plan.priceInr)} (confirm taxes)`}
                      </td>
                    ),
                  )}
                </tr>
                <tr>
                  <th scope="row">Duration</th>
                  {(activeTiers).map(
                    (plan) => (
                      <td key={plan.id}>
                        {plan.contactOnly ? "Flexible" : `${plan.years} years`}
                      </td>
                    ),
                  )}
                </tr>
                <tr>
                  <th scope="row">Included highlights</th>
                  {(activeTiers).map(
                    (plan) => (
                      <td key={plan.id}>
                        {plan.features.filter(Boolean).join(" · ")}
                      </td>
                    ),
                  )}
                </tr>
                <tr>
                  <th scope="row">Next step</th>
                  {(activeTiers).map(
                    (plan) => (
                      <td key={plan.id}>
                        {plan.contactOnly ? (
                          <Link
                            to="/contact"
                            search={{ hotel: `${plan.name} Membership` }}
                            className="travel-outline"
                          >
                            Enquire
                          </Link>
                        ) : (
                          <Link
                            to="/membership/join"
                            search={{ plan: plan.id }}
                            className="gs-navy-btn"
                          >
                            Apply
                          </Link>
                        )}
                      </td>
                    ),
                  )}
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mplans-note" role="note">
            All four tiers are shown for comparison. Final taxes, instalment
            schedules, stay limits, travel credits and any refund or
            cancellation terms are confirmed solely by the owner-approved
            written agreement for your selected plan prior to payment.
          </p>
        </section>

        <section className="membership-overview" id="membership-benefits">
          <div className="membership-benefits-block">
            <span className="membership-section-rule" />
            <h2>{membershipPageContent.benefitsHeading}</h2>
            <div className="membership-benefit-grid">
              {membershipPageContent.benefits.map(
                (benefit: MembershipBenefit) => {
                  const BenefitIcon = benefitIcons[benefit.icon];
                  return (
                    <article className="membership-benefit" key={benefit.id}>
                      <BenefitIcon aria-hidden="true" />
                      <h3>{benefit.title}</h3>
                    </article>
                  );
                },
              )}
            </div>
          </div>

          <div className="membership-steps-block" id="how-membership-works">
            <span className="membership-section-rule" />
            <h2>{membershipPageContent.stepsHeading}</h2>
            <ol className="membership-steps">
              {membershipPageContent.steps.map((step, index) => {
                const StepIcon =
                  [FileText, SlidersHorizontal, BedDouble][index % 3] ??
                  FileText;
                return (
                  <li key={step.id}>
                    <span className="membership-step-number">{index + 1}</span>
                    <StepIcon
                      className="membership-step-icon"
                      aria-hidden="true"
                    />
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <article className="membership-offer-card">
            {membershipOfferMedia.type === "video" ? (
              <video
                aria-label={membershipOfferMedia.name}
                autoPlay
                className="membership-offer-background"
                loop
                muted
                playsInline
                preload="none"
                src={membershipOfferMedia.src}
              />
            ) : (
              <PreviewImage
                src={membershipOfferMedia.src}
                alt=""
                className="membership-offer-background"
                width={760}
                height={560}
              />
            )}
            <div className="membership-offer-shade" />
            <div className="membership-offer-content">
              <p>REQUEST PLAN DETAILS</p>
              <h2>Review written terms before joining</h2>
              <span className="membership-offer-note">
                Ask our team for the current approved fee schedule, GST
                applicability, stay allowance and cancellation terms for your
                chosen tier.
              </span>
              <div className="membership-offer-perks">
                <span>
                  <CalendarDays aria-hidden="true" /> Tier-specific validity
                </span>
                <span>
                  <FileText aria-hidden="true" /> Written agreement first
                </span>
                <span>
                  <Star aria-hidden="true" /> Non-binding enquiry
                </span>
              </div>
              <Link
                className="membership-offer-button"
                to="/contact"
                search={{ hotel: "Membership enquiry" }}
              >
                Request plan details <ArrowRight size={17} />
              </Link>
              <small>
                Legacy promotional offers and refund schedules are withheld
                publicly pending owner approval.
              </small>
            </div>
          </article>
        </section>

        <section className="membership-timeline-section">
          <p className="eyebrow">FIVE YEARS, THOUGHTFULLY PLANNED</p>
          <h2>{membershipPageContent.timelineHeading}</h2>
          <div className="membership-timeline">
            {membershipPageContent.timeline.map((item, index) => (
              <article key={item.id}>
                <span>{item.marker ?? `0${index + 1}`}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="membership-terms-section" id="membership-terms">
          <div>
            <p className="eyebrow">PLEASE READ BEFORE ENQUIRING</p>
            <h2>{membershipPageContent.termsHeading}</h2>
            <details>
              <summary>{membershipPageContent.termsSummary}</summary>
              <p>{membershipPageContent.terms}</p>
            </details>
            <p className="membership-eligibility">
              Eligibility rules, guest occupancy limits and any promotional
              benefits depend solely on your signed membership agreement.
            </p>
          </div>
          <div className="membership-dashboard-card">
            <UsersRound aria-hidden="true" />
            <h3>Already a member?</h3>
            <p>
              Sign in to view your membership card, validity, benefits and stay
              history.
            </p>
            <Button variant="outline" asChild>
              <Link to="/login" search={{ redirect: "/dashboard" }}>
                Member sign in <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </section>

        <section className="membership-enquiry">
          <p className="eyebrow light">YOUR NEXT CHAPTER</p>
          <h2>{membershipPageContent.enquiryHeading}</h2>
          <p>{membershipPageContent.enquiryDescription}</p>
          <p className="membership-enquiry-note">
            Apply online or send an enquiry to confirm tier-specific pricing,
            inclusions and signed agreement terms.
          </p>
          <Button size="lg" asChild>
            <Link to="/contact" search={{ hotel: "Membership enquiry" }}>
              Enquire about membership <ArrowUpRight />
            </Link>
          </Button>
        </section>
      </div>
    </Layout>
  );
}
