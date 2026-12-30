import { Link, useRouterState } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  BedDouble,
  ChevronDown,
  Crown,
  Facebook,
  Flower2,
  HeartHandshake,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Mountain,
  Phone,
  UserRound,
  X,
  Youtube,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { AUTH_EVENT, getToken } from "@/lib/auth-token";
import {
  useHomeContent,
  type FooterExperience,
  type FooterSocialLink,
} from "@/lib/home-content";
import { hotelMarketDefaults } from "@/lib/travel-marketplace";

const experienceIcon = {
  bed: BedDouble,
  lotus: Flower2,
  rings: HeartHandshake,
  mountain: Mountain,
  crown: Crown,
} satisfies Record<FooterExperience["icon"], typeof BedDouble>;

const socialIcon = {
  linkedin: Linkedin,
  instagram: Instagram,
  youtube: Youtube,
  facebook: Facebook,
} satisfies Record<FooterSocialLink["icon"], typeof Linkedin>;

const isPreview = import.meta.env.VITE_PRESENTATION_PREVIEW === "true";

function useSignedInAccount(): { label: string; to: string } | null {
  const [account, setAccount] = useState<{ label: string; to: string } | null>(
    null,
  );
  useEffect(() => {
    const check = () => {
      if (isPreview) {
        setAccount(null);
        return;
      }
      if (getToken("admin")) setAccount({ label: "Admin", to: "/admin" });
      else if (getToken("partner"))
        setAccount({ label: "Partner portal", to: "/partner" });
      else if (getToken("member"))
        setAccount({ label: "My account", to: "/dashboard" });
      else setAccount(null);
    };
    check();
    window.addEventListener(AUTH_EVENT, check);
    return () => window.removeEventListener(AUTH_EVENT, check);
  }, []);
  return account;
}

export function Brand() {
  const { content } = useHomeContent();
  return (
    <Link
      to="/"
      className={content.brand.logo ? "brand brand-with-logo" : "brand"}
    >
      {content.brand.logo ? (
        <img
          src={content.brand.logo.src}
          alt={`${content.brand.name} Hospitality`}
          className="brand-logo-image"
          width={40}
          height={40}
        />
      ) : (
        <>
          <Flower2 size={32} strokeWidth={1.2} />
          <span>
            {content.brand.name}
            <small>HOSPITALITY</small>
          </span>
        </>
      )}
    </Link>
  );
}

export function Layout({
  children,
  home = false,
  experienceMode = false,
  networkMode = false,
  resortMode = false,
  hotelHome = false,
}: {
  children: ReactNode;
  home?: boolean;
  experienceMode?: boolean;
  networkMode?: boolean;
  resortMode?: boolean;
  hotelHome?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const account = useSignedInAccount();
  const { isHidden, contentLoaded } = useHomeContent();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const pageHidden = contentLoaded && pathname !== "/" && isHidden(pathname);
  const footerKey = `footer:/${pathname.split("/")[1] ?? ""}`;
  const footerHidden = contentLoaded && isHidden(footerKey);
  const closeMenu = () => {
    setOpen(false);
    setMoreOpen(false);
  };

  useEffect(() => {
    if (!moreOpen && !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [moreOpen, open]);

  const isStaysActive =
    pathname === "/compare" ||
    pathname === "/hotels" ||
    pathname.startsWith("/resorts");
  const isMoreActive =
    pathname === "/network" ||
    pathname === "/about" ||
    pathname === "/partner-registration" ||
    pathname === "/support" ||
    pathname === "/contact";

  const wrapperClass = [
    "gulsaga-shell",
    hotelHome && "hotel-home-layout",
    experienceMode && "experience-layout",
    networkMode && "network-layout-mode",
    resortMode && "resort-layout-mode",
    home && "home-layout-mode",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={wrapperClass}>
      <a href="#main-content" className="gs-skip-link">
        Skip to content
      </a>
      <header className="site-header gs-header" role="banner">
        <div className="gs-header-inner">
          <Brand />
          <nav
            className={open ? "site-nav gs-nav open" : "site-nav gs-nav"}
            aria-label="Primary navigation"
          >
            {!isHidden("/compare") && (
              <Link
                to="/compare"
                search={hotelMarketDefaults}
                className={isStaysActive ? "gs-nav-link active" : "gs-nav-link"}
                aria-current={isStaysActive ? "page" : undefined}
                onClick={closeMenu}
              >
                Hotels &amp; Resorts
              </Link>
            )}
            {!isHidden("/destinations") && (
              <Link
                to="/destinations"
                className={
                  pathname.startsWith("/destinations")
                    ? "gs-nav-link active"
                    : "gs-nav-link"
                }
                activeProps={{ className: "gs-nav-link active" }}
                onClick={closeMenu}
              >
                Destinations
              </Link>
            )}
            {!isHidden("/membership") && (
              <Link
                to="/membership"
                className={
                  pathname.startsWith("/membership")
                    ? "gs-nav-link gs-nav-membership active"
                    : "gs-nav-link gs-nav-membership"
                }
                activeProps={{
                  className: "gs-nav-link gs-nav-membership active",
                }}
                onClick={closeMenu}
              >
                <Crown size={14} aria-hidden="true" /> Membership
              </Link>
            )}
            {!isHidden("/experiences") && (
              <Link
                to="/experiences"
                className={
                  pathname.startsWith("/experiences")
                    ? "gs-nav-link active"
                    : "gs-nav-link"
                }
                activeProps={{ className: "gs-nav-link active" }}
                onClick={closeMenu}
              >
                Experiences
              </Link>
            )}

            <div className="gs-more-wrap" ref={moreRef}>
              <button
                type="button"
                className={
                  moreOpen || isMoreActive
                    ? "gs-nav-link gs-more-btn active"
                    : "gs-nav-link gs-more-btn"
                }
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                onClick={() => setMoreOpen((v) => !v)}
              >
                More{" "}
                <ChevronDown
                  size={15}
                  className={moreOpen ? "gs-rotated" : ""}
                  aria-hidden="true"
                />
              </button>
              <div
                className={moreOpen ? "gs-more-menu open" : "gs-more-menu"}
                role="menu"
              >
                {!isHidden("/network") && (
                  <Link role="menuitem" to="/network" onClick={closeMenu}>
                    Our network
                  </Link>
                )}
                {!isHidden("/about") && (
                  <Link role="menuitem" to="/about" onClick={closeMenu}>
                    About us
                  </Link>
                )}
                <Link
                  role="menuitem"
                  to="/partner-registration"
                  onClick={closeMenu}
                >
                  List your property
                </Link>
                {!isHidden("/contact") && (
                  <Link
                    role="menuitem"
                    to="/contact"
                    search={{ hotel: "" }}
                    onClick={closeMenu}
                  >
                    Contact us
                  </Link>
                )}
                {!isHidden("/support") && (
                  <Link role="menuitem" to="/support" onClick={closeMenu}>
                    Support
                  </Link>
                )}
                {isPreview && (
                  <Link
                    role="menuitem"
                    to="/dashboard-preview"
                    onClick={closeMenu}
                  >
                    Role dashboard preview
                  </Link>
                )}
              </div>
            </div>
          </nav>

          <div className="header-actions gs-header-actions">
            {account ? (
              <Link to={account.to} className="gs-signin-btn">
                <UserRound size={15} aria-hidden="true" />
                <span>{account.label}</span>
              </Link>
            ) : (
              <Link to="/login" search={{}} className="gs-signin-btn">
                Sign in
              </Link>
            )}
            <button
              type="button"
              className="menu-toggle gs-menu-toggle"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>
      {isPreview && (
        <div className="travel-preview-banner gs-preview-banner" role="note">
          Sample preview · Rates, partners and availability shown here are
          illustrative. Live sign-in and enquiries are disabled.{" "}
          <Link to="/dashboard-preview">Explore role dashboards</Link>
        </div>
      )}
      <main id="main-content" aria-busy={!contentLoaded}>
        {!contentLoaded && !hotelHome ? (
          <div className="content-loading" role="status">
            <span className="sr-only">Loading page content…</span>
          </div>
        ) : pageHidden ? (
          <section className="content-section" role="status">
            <h1>This page is not available</h1>
            <p>This section of the website is currently turned off.</p>
            <Button asChild>
              <Link to="/">Back to home</Link>
            </Button>
          </section>
        ) : (
          children
        )}
      </main>
      {contentLoaded && !footerHidden && <SiteFooter />}
      {!isPreview && <WhatsAppButton />}
    </div>
  );
}

function SiteFooter() {
  const { content, footerContent, isHidden } = useHomeContent();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const showScenic = !isHidden("footer:scenic") && pathname !== "/about";
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const whatsappNumber = footerContent.whatsappNumber.replace(/\D/g, "");

  const callOtpApi = async (action: "send" | "verify", otp?: string) => {
    if (isPreview) {
      throw new Error(
        "Newsletter verification is unavailable in this preview.",
      );
    }
    const response = await fetch("/api/newsletter-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, email, ...(otp ? { code: otp } : {}) }),
    });
    const result = (await response.json()) as { message?: string };
    if (!response.ok)
      throw new Error(result.message ?? "Email verification failed.");
    return result.message ?? "Request complete.";
  };

  const sendCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setMessageIsError(false);
    try {
      const responseMessage = await callOtpApi("send");
      setAwaitingCode(true);
      setCode("");
      setMessage(responseMessage);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not send the verification code.",
      );
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setMessageIsError(false);
    try {
      const responseMessage = await callOtpApi("verify", code);
      setVerified(true);
      setMessage(responseMessage);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not verify this email address.",
      );
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="site-footer">
      {showScenic && footerContent.background?.src && (
        <div className="footer-scenic" aria-hidden="true">
          <img src={footerContent.background.src} alt="" loading="lazy" />
          <svg viewBox="0 0 1440 62" preserveAspectRatio="none">
            <path d="M0 25 C175 66 302 4 474 27 S747 67 923 25 S1207 3 1440 36" />
            <path d="M0 31 C175 72 302 10 474 33 S747 73 923 31 S1207 9 1440 42" />
          </svg>
        </div>
      )}
      <div className="footer-content">
        <div className="footer-grid">
          <section className="footer-brand-column">
            <Brand />
            <p>{footerContent.description}</p>
            <div className="footer-socials" aria-label="Social media">
              {footerContent.socials.map((social, index) => {
                const Icon = socialIcon[social.icon];
                return social.href ? (
                  <a
                    key={`${social.label}-${index}`}
                    href={social.href}
                    aria-label={social.label}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icon size={17} />
                  </a>
                ) : (
                  <span
                    key={`${social.label}-${index}`}
                    aria-label={`${social.label} link not configured`}
                  >
                    <Icon size={17} />
                  </span>
                );
              })}
            </div>
          </section>

          <section className="footer-links-column">
            <h2>{footerContent.quickLinksTitle}</h2>
            {footerContent.quickLinks.map((item, index) => (
              <a
                href={item.href === "/compare" ? "/compare" : item.href}
                key={`${item.label}-${index}`}
              >
                <ArrowRight size={14} aria-hidden="true" /> {item.label}
              </a>
            ))}
          </section>

          <section className="footer-experiences-column">
            <h2>{footerContent.experiencesTitle}</h2>
            {footerContent.experiences.map((item, index) => {
              const Icon = experienceIcon[item.icon];
              return (
                <div
                  className="footer-experience"
                  key={`${item.label}-${index}`}
                >
                  <Icon size={28} strokeWidth={1.5} aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </section>

          <section className="footer-contact-column">
            <h2>{footerContent.contactTitle}</h2>
            <a href={`tel:${footerContent.phone.replace(/[^\d+]/g, "")}`}>
              <Phone size={19} aria-hidden="true" />{" "}
              <span>{footerContent.phone}</span>
            </a>
            <a href={`mailto:${footerContent.email}`}>
              <Mail size={20} aria-hidden="true" />{" "}
              <span>{footerContent.email}</span>
            </a>
            <div>
              <MapPin size={20} aria-hidden="true" />{" "}
              <span>{footerContent.location}</span>
            </div>
            <a
              className="footer-whatsapp"
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hello Gulsaga, I would like to know more.")}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={17} aria-hidden="true" />{" "}
              {footerContent.whatsappLabel}{" "}
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          </section>

          <section className="footer-newsletter-column">
            <h2>{footerContent.newsletterTitle}</h2>
            <p>{footerContent.newsletterDescription}</p>
            {verified ? (
              <p
                className="footer-newsletter-message"
                role="status"
                aria-live="polite"
              >
                {message}
              </p>
            ) : awaitingCode ? (
              <form className="footer-otp-form" onSubmit={verifyCode}>
                <label htmlFor="footer-otp">Verification code</label>
                <input
                  id="footer-otp"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Enter 6-digit code"
                  required
                />
                <button type="submit" disabled={busy}>
                  {busy ? "Verifying…" : "Verify email"}{" "}
                  <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setMessage("");
                    setMessageIsError(false);
                    try {
                      setMessage(await callOtpApi("send"));
                    } catch (error) {
                      setMessage(
                        error instanceof Error
                          ? error.message
                          : "Could not resend the code.",
                      );
                      setMessageIsError(true);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Resend code
                </button>
                <button
                  className="footer-change-email"
                  type="button"
                  onClick={() => {
                    setAwaitingCode(false);
                    setMessage("");
                    setCode("");
                  }}
                >
                  Change email address
                </button>
              </form>
            ) : (
              <form className="footer-newsletter-form" onSubmit={sendCode}>
                <label className="sr-only" htmlFor="footer-email">
                  Email address
                </label>
                <Mail size={19} aria-hidden="true" />
                <input
                  id="footer-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Your email address"
                  required
                />
                <button
                  type="submit"
                  aria-label="Send email verification code"
                  disabled={busy}
                >
                  {busy ? "…" : <ArrowRight size={20} />}
                </button>
              </form>
            )}
            {message && !verified && (
              <p
                className={
                  messageIsError
                    ? "footer-newsletter-message footer-newsletter-error"
                    : "footer-newsletter-message"
                }
                role={messageIsError ? "alert" : "status"}
                aria-live="polite"
              >
                {message}
              </p>
            )}
          </section>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {content.brand.name}.{" "}
            {footerContent.copyright}
          </span>
          <nav aria-label="Legal">
            <a href="/policies?doc=terms">Terms &amp; Conditions</a>
            <a href="/policies?doc=privacy">Privacy Policy</a>
            {footerContent.legalLinks
              .filter((item) => !/terms|privacy/i.test(item.label))
              .map((item, index) => (
                <a href={item.href} key={`${item.label}-${index}`}>
                  {item.label}
                </a>
              ))}
          </nav>
          <div className="footer-mountain-art" aria-hidden="true">
            <svg viewBox="0 0 240 80">
              <path d="M4 74 84 19l21 20 34-32 97 67M65 74l36-35 22 17 20-20 66 38M1 78q58-20 114-5t121 0" />
            </svg>
          </div>
        </div>
      </div>
    </footer>
  );
}
