import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Crown,
  RotateCcw,
  Shield,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Brand } from "@/components/hotel-layout";
import { formatInr } from "@/lib/membership-data";
import "../travel-workspace.css";

export const Route = createFileRoute("/dashboard-preview")({
  head: () => ({
    meta: [
      { title: "Dashboard preview | Gulsaga Hospitality" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DashboardPreview,
});

type Role = "customer" | "partner" | "admin" | "super";
const roles = [
  { id: "customer", label: "Customer / Member", icon: UserRound },
  { id: "partner", label: "Hotel Partner", icon: Building2 },
  { id: "admin", label: "Admin", icon: Shield },
  { id: "super", label: "Super Admin", icon: ShieldCheck },
] as const;

type MembershipReq = {
  id: string;
  applicant: string;
  plan: string;
  amount: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
};
const initialMemberships: MembershipReq[] = [
  {
    id: "sample-m1",
    applicant: "Sample Applicant A",
    plan: "Platinum",
    amount: 350000,
    status: "PENDING",
  },
  {
    id: "sample-m2",
    applicant: "Sample Applicant B",
    plan: "Premium",
    amount: 200000,
    status: "APPROVED",
  },
];

export function DashboardPreview() {
  const [role, setRole] = useState<Role>("customer");
  const [rooms, setRooms] = useState(6);
  const [booking, setBooking] = useState("PENDING");
  const [memberships, setMemberships] =
    useState<MembershipReq[]>(initialMemberships);
  const [contentPermission, setContentPermission] = useState(true);
  const [audit, setAudit] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const log = (s: string) => {
    setAudit((v) => [s, ...v]);
    setMessage(s);
  };
  const reset = () => {
    setRooms(6);
    setBooking("PENDING");
    setMemberships(initialMemberships);
    setContentPermission(true);
    setAudit([]);
    setMessage("Sample workspace reset.");
  };

  if (import.meta.env.VITE_PRESENTATION_PREVIEW !== "true") {
    return (
      <main className="content-section">
        <h1>Dashboard preview unavailable</h1>
        <p>Sign in to open your protected role dashboard.</p>
        <Link to="/login" search={{}}>
          Sign in
        </Link>
      </main>
    );
  }

  return (
    <div className="tw-shell">
      <header className="tw-header">
        <Brand />
        <span>Dashboard preview</span>
        <div>
          <Link to="/">Website</Link>
          <button type="button" onClick={reset}>
            <RotateCcw size={16} aria-hidden="true" /> Reset sample
          </button>
        </div>
      </header>
      <main className="tw-main">
        <div className="tw-heading">
          <p>GULSAGA HOSPITALITY · SAMPLE DATA</p>
          <h1>Role dashboard previews</h1>
          <span>
            Switch between the four active Gulsaga roles: Customer / Member,
            Hotel Partner, Admin, and Super Admin.
          </span>
        </div>
        <div className="tw-demo-banner">
          Interactive sample preview only. Nothing here submits a real booking,
          payment, membership application or account change.
        </div>
        <div className="tw-demo-rolebar">
          {roles.map((r) => (
            <button
              type="button"
              key={r.id}
              aria-pressed={role === r.id}
              onClick={() => {
                setRole(r.id);
                setMessage("");
              }}
            >
              <r.icon aria-hidden="true" />
              <span>{r.label}</span>
            </button>
          ))}
        </div>
        {message && (
          <p className="tw-success" role="status">
            {message}
          </p>
        )}

        {role === "customer" ? (
          <>
            <div className="tw-stats">
              <div>
                <span>Active membership (Sample)</span>
                <strong>Platinum</strong>
              </div>
              <div>
                <span>Saved stays</span>
                <strong>2</strong>
              </div>
              <div>
                <span>Upcoming bookings</span>
                <strong>0</strong>
              </div>
            </div>
            <div className="tw-two">
              <div className="tw-panel">
                <h2>
                  <Crown size={18} aria-hidden="true" /> My membership (Sample)
                </h2>
                <p>
                  Sample Platinum plan · 5 years · Illustrative card status
                  only.
                </p>
                <Link className="tw-button" to="/membership">
                  Compare membership plans
                </Link>
              </div>
              <div className="tw-panel">
                <h2>Find &amp; compare stays</h2>
                <p>
                  Compare up to 4 hotels and resorts without joining membership.
                </p>
                <Link
                  className="tw-button"
                  to="/compare"
                  search={{
                    destination: "",
                    nights: 3,
                    guests: 2,
                    rooms: 1,
                    date: "",
                    checkout: "",
                    category: "",
                  }}
                >
                  Find a stay
                </Link>
              </div>
            </div>
          </>
        ) : role === "partner" ? (
          <>
            <div className="tw-stats">
              <div>
                <span>Sample room inventory</span>
                <strong>{rooms}</strong>
              </div>
              <div>
                <span>Booking queue</span>
                <strong>{booking === "PENDING" ? 1 : 0}</strong>
              </div>
              <div>
                <span>Sample property</span>
                <strong>1</strong>
              </div>
            </div>
            <div className="tw-two">
              <div className="tw-panel">
                <h2>Hotel room inventory (Sample)</h2>
                <p>Sample Deluxe Room · adjusts preview count only.</p>
                <div className="tw-actions">
                  <button
                    type="button"
                    className="tw-secondary"
                    disabled={rooms === 0}
                    onClick={() => {
                      setRooms((v) => v - 1);
                      log("Sample room inventory decreased");
                    }}
                  >
                    − room
                  </button>
                  <strong>{rooms} rooms</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setRooms((v) => v + 1);
                      log("Sample room inventory increased");
                    }}
                  >
                    + room
                  </button>
                </div>
              </div>
              <div className="tw-panel">
                <h2>Booking operations (Sample)</h2>
                <p>
                  Sample guest enquiry · status:{" "}
                  <span className="tw-status" data-status={booking}>
                    {booking}
                  </span>
                </p>
                <div className="tw-actions">
                  {(booking === "PENDING"
                    ? ["CONFIRMED", "CANCELLED"]
                    : booking === "CONFIRMED"
                      ? ["CHECKED_IN", "CANCELLED"]
                      : booking === "CHECKED_IN"
                        ? ["CHECKED_OUT"]
                        : []
                  ).map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => {
                        setBooking(s);
                        log("Sample hotel booking " + s.toLowerCase());
                      }}
                    >
                      {s.replaceAll("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="tw-stats">
              <div>
                <span>Pending memberships</span>
                <strong>
                  {memberships.filter((m) => m.status === "PENDING").length}
                </strong>
              </div>
              <div>
                <span>Approved memberships</span>
                <strong>
                  {memberships.filter((m) => m.status === "APPROVED").length}
                </strong>
              </div>
              <div>
                <span>Sample properties</span>
                <strong>5</strong>
              </div>
            </div>
            {role === "super" && (
              <div className="tw-panel">
                <h2>Super Admin · role permissions (Sample)</h2>
                <p>Control which modules ordinary Admin accounts can manage.</p>
                <label className="tw-check">
                  <input
                    type="checkbox"
                    checked={contentPermission}
                    onChange={(e) => {
                      setContentPermission(e.target.checked);
                      log(
                        "Sample admin content permission " +
                          (e.target.checked ? "granted" : "revoked"),
                      );
                    }}
                  />
                  Content &amp; membership review permission for sample Admin
                </label>
              </div>
            )}
            {role === "super" || contentPermission ? (
              <div className="tw-panel">
                <h2>Membership applications (Sample)</h2>
                {memberships.map((m) => (
                  <article className="tw-quote" key={m.id}>
                    <div className="tw-row">
                      <h3>
                        {m.applicant} — {m.plan}
                      </h3>
                      <span className="tw-status" data-status={m.status}>
                        {m.status}
                      </span>
                    </div>
                    <p>{formatInr(m.amount)} (Sample)</p>
                    {m.status === "PENDING" && (
                      <div className="tw-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setMemberships((v) =>
                              v.map((x) =>
                                x.id === m.id
                                  ? { ...x, status: "APPROVED" }
                                  : x,
                              ),
                            );
                            log(
                              `Sample membership approved for ${m.applicant}`,
                            );
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="tw-secondary"
                          onClick={() => {
                            setMemberships((v) =>
                              v.map((x) =>
                                x.id === m.id
                                  ? { ...x, status: "REJECTED" }
                                  : x,
                              ),
                            );
                            log(
                              `Sample membership rejected for ${m.applicant}`,
                            );
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="tw-empty">
                Sample Admin lacks content &amp; membership permission.
              </div>
            )}
            <div className="tw-panel">
              <h2>Audit trail (Sample)</h2>
              {audit.length ? (
                audit.map((e, i) => (
                  <div className="tw-audit-row" key={i}>
                    <strong>
                      <CheckCircle2 size={15} aria-hidden="true" /> {e}
                    </strong>
                  </div>
                ))
              ) : (
                <div className="tw-empty">Sample actions will appear here.</div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
