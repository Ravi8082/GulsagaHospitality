#!/usr/bin/env node
/**
 * Safe, idempotent hospitality sample dataset importer.
 *
 * Safety rules:
 * - Defaults to --dry-run (reads DB counts only, writes ZERO rows).
 * - Requires --apply to write.
 * - Refuses non-localhost hosts and refuses any DB except `gulsaga_verify_*`
 *   (cannot accidentally modify the real `gulsaga` or production DB).
 * - Insert-only duplicate prevention: existing rows matched by slug/code/natural key
 *   are skipped, never overwritten.
 * - No fabricated verified partnerships (`verified: false`), no fabricated customer
 *   reviews/testimonials (`0` rows), no fabricated star ratings (`stars: null`),
 *   and no commercial guarantees.
 *
 * Usage:
 *   node --env-file=.env scripts/import-hospitality-demo.mjs --dry-run
 *   node --env-file=.env scripts/import-hospitality-demo.mjs --db=gulsaga_verify_phase5 --apply --seed-roles
 *
 * Rollback instructions (isolated DB):
 *   DROP DATABASE `gulsaga_verify_phase5`;
 *   (Or delete rows using the `sample-` / known slugs listed in stdout.)
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { normalizeMysqlUrl, mysqlConnectionOptions } from "../src/mysql-connection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const backendDir = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const seedRoles = args.includes("--seed-roles");
const dbArg = args.find((a) => a.startsWith("--db="))?.slice(5) || "gulsaga_verify_phase5";
const storageDirArg = args.find((a) => a.startsWith("--storage="))?.slice(10);

assert.match(dbArg, /^gulsaga_verify_[a-z0-9_]+$/, `Refusing unsafe database name "${dbArg}". Must match gulsaga_verify_*`);
assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required (pass --env-file=.env).");

const targetUrl = new URL(normalizeMysqlUrl(process.env.DATABASE_URL));
assert.ok(["127.0.0.1", "localhost", "::1"].includes(targetUrl.hostname), `Refusing non-local host: ${targetUrl.hostname}`);
targetUrl.pathname = `/${dbArg}`;
process.env.DATABASE_URL = targetUrl.toString();

const require = createRequire(import.meta.url);
const knex = require("knex");
const bcrypt = require("bcryptjs");
const sharp = require("sharp");

const sql = knex({
  client: "mysql2",
  connection: mysqlConnectionOptions(process.env.DATABASE_URL),
  pool: { min: 0, max: 4 },
});

const storageDir = storageDirArg
  ? path.resolve(storageDirArg)
  : path.resolve(backendDir, process.env.STORAGE_DIRECTORY || "./private-storage");

const addDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

const ASSETS = {
  uttarakhand: path.join(repoRoot, "src/assets/destinations/destination-uttarakhand.jpg"),
  goa: path.join(repoRoot, "src/assets/destinations/destination-goa.jpg"),
  rajasthan: path.join(repoRoot, "src/assets/destinations/destination-rajasthan.jpg"),
  himachal: path.join(repoRoot, "src/assets/destinations/destination-himachal.jpg"),
  kerala: path.join(repoRoot, "src/assets/destinations/destination-kerala.jpg"),
  juna: path.join(repoRoot, "src/assets/destinations/juna-mahal.webp"),
  pool: path.join(repoRoot, "src/assets/resort-pool.jpg"),
  villa: path.join(repoRoot, "src/assets/resort-villa.jpg"),
  river: path.join(repoRoot, "src/assets/resort-river.jpg"),
  resort: path.join(repoRoot, "src/assets/resort.jpg"),
  alpine: path.join(repoRoot, "src/assets/destinations/alpine-resort.jpg"),
  logo: path.join(repoRoot, "src/assets/destinations/gulsaga-reference-logo.png"),
};

for (const [k, p] of Object.entries(ASSETS)) {
  assert.ok(fs.existsSync(p), `Missing bundled asset for "${k}": ${p}`);
}

const DATASET = {
  destinations: [
    { slug: "uttarakhand", name: "Uttarakhand", region: "North India", theme: "Mountains", tagline: "Himalayan retreats & forested hills", description: "[SAMPLE] Forested hills, lakeside walks and calm mountain retreats in Uttarakhand. Confirm seasonal access on enquiry.", lat: 29.3803, lng: 79.4636, featured: true, sort_order: 1, asset: "uttarakhand" },
    { slug: "goa", name: "Goa", region: "West India", theme: "Beaches", tagline: "Beachside villas & garden courtyards", description: "[SAMPLE] Coastal stays with garden courtyards and quiet village lanes in Goa. Confirm beach access and inclusions on enquiry.", lat: 15.512, lng: 73.768, featured: true, sort_order: 2, asset: "goa" },
    { slug: "rajasthan", name: "Rajasthan", region: "North India", theme: "Heritage", tagline: "Heritage architecture & desert light", description: "[SAMPLE] Storied forts, courtyard stays and desert landscapes in Rajasthan. Confirm safari and dining inclusions on enquiry.", lat: 26.0173, lng: 76.5026, featured: true, sort_order: 3, asset: "rajasthan" },
    { slug: "himachal", name: "Himachal", region: "North India", theme: "Mountains", tagline: "Hill retreats & cedar valleys", description: "[SAMPLE] Pine-scented valleys and panoramic mountain views in Himachal Pradesh. Confirm road conditions and transfers on enquiry.", lat: 32.2396, lng: 77.1887, featured: true, sort_order: 4, asset: "himachal" },
    { slug: "kerala", name: "Kerala", region: "South India", theme: "Backwaters", tagline: "Lakeside stays & wellness retreats", description: "[SAMPLE] Serene backwater escapes and wellness traditions in Kerala. Confirm boat transfers and seasonal timings on enquiry.", lat: 9.6175, lng: 76.4301, featured: true, sort_order: 5, asset: "kerala" },
  ],
  themes: [
    { slug: "heritage-stays", name: "Heritage Stays", description: "[SAMPLE] Courtyards, historic architecture and regional craft traditions.", sort_order: 1, asset: "juna" },
    { slug: "hill-retreats", name: "Hill Retreats", description: "[SAMPLE] Mountain air, cedar trails and valley-facing suites.", sort_order: 2, asset: "alpine" },
    { slug: "lakeside-backwaters", name: "Lakeside & Backwaters", description: "[SAMPLE] Quiet waterfront pavilions and slow wellness schedules.", sort_order: 3, asset: "kerala" },
    { slug: "beach-villas", name: "Beach Villas", description: "[SAMPLE] Tropical garden villas near the Arabian Sea coast.", sort_order: 4, asset: "goa" },
  ],
  resorts: [
    {
      slug: "palace-belvedere", name: "The Palace Belvedere", location: "Nainital, Uttarakhand", state: "Uttarakhand", city: "Nainital",
      category: "Luxury Stay", stars: null, featured: true, sort_order: 1, asset: "uttarakhand",
      tagline: "Sample listing · Hilltop heritage retreat (confirm details on enquiry)",
      description: "[SAMPLE] A serene hilltop retreat overlooking forested slopes and lake breezes in Nainital. Facilities, rates and availability require confirmation.",
      rooms: [
        { name: "Valley View Deluxe", capacity: 3, totalUnits: 4, baseRate: 11500, description: "[SAMPLE] Bright deluxe room with valley balcony.", amenities: ["Breakfast (confirm)", "Wi-Fi", "Heater", "Tea/Coffee maker"], asset: "resort" },
        { name: "Belvedere Family Suite", capacity: 5, totalUnits: 2, baseRate: 18500, description: "[SAMPLE] Two-zone suite suited for families with children.", amenities: ["Breakfast (confirm)", "Wi-Fi", "Living area", "Extra bed option"], asset: "villa" },
      ],
      gallery: ["uttarakhand", "pool", "villa"],
    },
    {
      slug: "raht-aashyana", name: "Raht Aashyana", location: "Candolim, Goa", state: "Goa", city: "Candolim",
      category: "Beachfront", stars: null, featured: true, sort_order: 2, asset: "goa",
      tagline: "Sample listing · Coastal garden villas (confirm details on enquiry)",
      description: "[SAMPLE] Peaceful garden villa hideaway near Candolim beach in Goa. Facilities, rates and availability require confirmation.",
      rooms: [
        { name: "Garden Courtyard Villa", capacity: 3, totalUnits: 4, baseRate: 13200, description: "[SAMPLE] Ground-floor villa opening to tropical gardens.", amenities: ["Wi-Fi", "Air conditioning", "Pool access", "Patio seating"], asset: "villa" },
        { name: "Family Poolside Villa", capacity: 6, totalUnits: 2, baseRate: 21500, description: "[SAMPLE] Spacious coastal villa suited for extended family stays.", amenities: ["Wi-Fi", "Air conditioning", "Kitchenette", "Private sit-out"], asset: "pool" },
      ],
      gallery: ["goa", "pool", "villa"],
    },
    {
      slug: "juna-mahal", name: "Juna Mahal", location: "Ranthambore, Rajasthan", state: "Rajasthan", city: "Ranthambore",
      category: "Heritage Stay", stars: null, featured: true, sort_order: 3, asset: "juna",
      tagline: "Sample listing · Heritage courtyard residence (confirm details on enquiry)",
      description: "[SAMPLE] A heritage courtyard stay inspired by Rajasthani stonework and warm desert hospitality. Facilities, rates and availability require confirmation.",
      rooms: [
        { name: "Royal Courtyard Room", capacity: 3, totalUnits: 5, baseRate: 14500, description: "[SAMPLE] Stone-arched courtyard room with quiet veranda.", amenities: ["Breakfast (confirm)", "Wi-Fi", "Air conditioning", "Pool access"], asset: "juna" },
        { name: "Mahal Heritage Suite", capacity: 6, totalUnits: 3, baseRate: 22800, description: "[SAMPLE] Large heritage suite ideal for multi-generational families.", amenities: ["Breakfast (confirm)", "Wi-Fi", "Air conditioning", "Lounge seating"], asset: "rajasthan" },
      ],
      gallery: ["juna", "rajasthan", "pool"],
    },
    {
      slug: "manuallaya", name: "Manuallaya", location: "Manali, Himachal Pradesh", state: "Himachal Pradesh", city: "Manali",
      category: "Hill Retreat", stars: null, featured: true, sort_order: 4, asset: "himachal",
      tagline: "Sample listing · Mountain valley retreat (confirm details on enquiry)",
      description: "[SAMPLE] Cedar-framed mountain retreat offering wide valley views in Manali. Facilities, rates and availability require confirmation.",
      rooms: [
        { name: "Pine Ridge Room", capacity: 3, totalUnits: 4, baseRate: 10800, description: "[SAMPLE] Warm timber-accented room with mountain outlook.", amenities: ["Wi-Fi", "Heating", "Balcony", "Parking"], asset: "alpine" },
        { name: "Himalayan Family Loft", capacity: 5, totalUnits: 2, baseRate: 17900, description: "[SAMPLE] Upper-floor loft for families seeking extra space.", amenities: ["Wi-Fi", "Heating", "Sit-out balcony", "Family bedding"], asset: "resort" },
      ],
      gallery: ["himachal", "alpine", "resort"],
    },
    {
      slug: "kumarakom-lake-resort", name: "Kumarakom Lake Resort", location: "Kumarakom, Kerala", state: "Kerala", city: "Kumarakom",
      category: "Lakeside Stay", stars: null, featured: true, sort_order: 5, asset: "kerala",
      tagline: "Sample listing · Backwater wellness retreat (confirm details on enquiry)",
      description: "[SAMPLE] Serene lakeside stay along Kerala's backwaters with calm tropical grounds. Facilities, rates and availability require confirmation.",
      rooms: [
        { name: "Backwater Pavilion", capacity: 3, totalUnits: 4, baseRate: 15600, description: "[SAMPLE] Waterfront room with shaded veranda.", amenities: ["Breakfast (confirm)", "Wi-Fi", "Air conditioning", "Lake view"], asset: "river" },
        { name: "Heritage Pool Villa", capacity: 4, totalUnits: 2, baseRate: 24900, description: "[SAMPLE] Private-courtyard villa close to wellness centre.", amenities: ["Breakfast (confirm)", "Wi-Fi", "Plunge pool (confirm)", "Spa access"], asset: "villa" },
      ],
      gallery: ["kerala", "river", "pool"],
    },
  ],
  plans: [
    {
      code: "premium", name: "Premium", subtitle: "5 Years", price: 200000, currency: "INR",
      gst_note: "Taxes extra — confirm on agreement", badge: null, featured: false, sort_order: 1,
      features: [
        { label: "Stay allowance", value: "Up to 10 resort stays (per policy)" },
        { label: "Network access", value: "Participating properties subject to availability" },
        { label: "Member offers", value: "Seasonal partner offers when active" },
        { label: "Booking desk", value: "Priority enquiry handling" },
      ],
    },
    {
      code: "platinum", name: "Platinum", subtitle: "5 Years", price: 350000, currency: "INR",
      gst_note: "Taxes extra — confirm on agreement", badge: "Most Popular", featured: true, sort_order: 2,
      features: [
        { label: "Stay allowance", value: "Up to 20 resort stays (per policy)" },
        { label: "Art residencies", value: "Access to scheduled residency invitations" },
        { label: "Destination weddings", value: "Venue enquiry & planning coordination" },
        { label: "Credits / terms", value: "Subject to signed agreement — confirm before joining" },
        { label: "Advisor support", value: "Dedicated membership coordinator" },
      ],
    },
    {
      code: "elite", name: "Elite", subtitle: "5 Years", price: 500000, currency: "INR",
      gst_note: "Taxes extra — confirm on agreement", badge: null, featured: false, sort_order: 3,
      features: [
        { label: "Stay allowance", value: "Extended stay access (subject to agreement terms)" },
        { label: "Priority events", value: "Curated cultural & seasonal gatherings" },
        { label: "Room upgrades", value: "Subject to availability at check-in" },
        { label: "Credits / terms", value: "Subject to signed agreement — confirm before joining" },
        { label: "Family coverage", value: "Up to 6 named family members (confirm policy)" },
      ],
    },
    {
      code: "custom", name: "Custom", subtitle: "Tailored for You", price: 0, currency: "INR",
      gst_note: "Quoted individually", badge: null, featured: false, sort_order: 4,
      features: [
        { label: "Benefits", value: "Tailored to group or corporate travel needs" },
        { label: "Duration", value: "Flexible term subject to written proposal" },
        { label: "Coordination", value: "Dedicated relationship manager" },
      ],
    },
  ],
  benefits: [
    { title: "Curated Indian Stays", description: "[SAMPLE] Compare heritage, hill, coastal and backwater properties transparently.", icon: "bed", sort_order: 1 },
    { title: "Art & Creative Residencies", description: "[SAMPLE] Seasonal studio stays and regional craft collaborations.", icon: "flower", sort_order: 2 },
    { title: "Destination Weddings", description: "[SAMPLE] Intimate courtyard and lakeside celebration enquiries.", icon: "rings", sort_order: 3 },
    { title: "Family-Friendly Planning", description: "[SAMPLE] Enter per-room adults and child ages once across search and enquiry.", icon: "mountain", sort_order: 4 },
    { title: "Direct Support Desk", description: "[SAMPLE] Clear written quotes before any commitment or payment.", icon: "support", sort_order: 5 },
    { title: "Transparent Policies", description: "[SAMPLE] Plan inclusions, taxes and cancellation terms shared prior to signing.", icon: "star", sort_order: 6 },
  ],
  steps: [
    { step_no: 1, title: "Compare stays or plans", description: "[SAMPLE] Browse destinations, compare up to four properties side by side, or review membership tiers.", icon: "search", sort_order: 1 },
    { step_no: 2, title: "Submit your enquiry", description: "[SAMPLE] Share preferred dates, rooms and family details without retyping.", icon: "calendar", sort_order: 2 },
    { step_no: 3, title: "Verify & confirm terms", description: "[SAMPLE] Review availability, taxes, inclusions and written terms before committing.", icon: "check", sort_order: 3 },
    { step_no: 4, title: "Travel with support", description: "[SAMPLE] Track active requests, bookings and approved member benefits inside your dashboard.", icon: "star", sort_order: 4 },
  ],
  faqs: [
    { question: "Do I need a membership to compare hotels or send an enquiry?", answer: "[SAMPLE] No. Searching, comparing up to four stays side by side and sending a direct stay enquiry are completely free for all travellers.", sort_order: 1 },
    { question: "Are displayed calendar rates confirmed reservations?", answer: "[SAMPLE] No. Calendar rates are indicative references only. Final pricing including taxes, child policies and availability requires written confirmation.", sort_order: 2 },
    { question: "How do I choose the right membership plan?", answer: "[SAMPLE] Compare Premium, Platinum, Elite and Custom on the Membership page. For group or bespoke terms, select Custom to send a tailored enquiry.", sort_order: 3 },
    { question: "What is the refund or travel credit policy?", answer: "[SAMPLE] Terms vary by signed agreement and enrolment batch. Please review the official agreement documents with the Gulsaga team before submitting payment.", sort_order: 4 },
    { question: "Can children be included in family room searches?", answer: "[SAMPLE] Yes. You can configure 1 to 3 rooms, up to 6 guests per room, and exact child ages from 0 to 17 years. Child pricing is always quoted explicitly.", sort_order: 5 },
    { question: "How do Art Residencies and Destination Weddings work?", answer: "[SAMPLE] Both are coordinated via enquiry with property teams based on dates, guest counts and studio or venue availability.", sort_order: 6 },
  ],
  experience_catalog: [
    { slug: "heritage-architecture-walk", title: "Heritage Architecture Walk", category: "Experience", summary: "[SAMPLE] Guided morning walk exploring sandstone courtyards and local craftsmanship.", description: "[SAMPLE] Available by enquiry at participating Rajasthan properties. Confirm schedules and guide charges in advance.", link_url: "/experiences", featured: true, published: true, sort_order: 1, asset: "juna" },
    { slug: "backwater-wellness-morning", title: "Backwater Wellness Morning", category: "Experience", summary: "[SAMPLE] Slow lakeside morning with breathing sessions and regional breakfast.", description: "[SAMPLE] Available by enquiry in Kerala. Seasonal timings apply.", link_url: "/experiences", featured: true, published: true, sort_order: 2, asset: "kerala" },
    { slug: "himalayan-art-residency", title: "Himalayan Art Residency", category: "Art Residency", summary: "[SAMPLE] Dedicated painting and textile retreat surrounded by cedar valleys.", description: "[SAMPLE] Curated seasonal studio cohorts for visual artists, writers and collectors. Dates and stipends are confirmed per edition.", link_url: "/contact?hotel=Art%20Residency%20Enquiry", featured: true, published: true, sort_order: 3, asset: "himachal" },
    { slug: "coastal-ceramics-residency", title: "Coastal Ceramics & Craft Residency", category: "Art Residency", summary: "[SAMPLE] Two-week coastal residency pairing studio hours with local artisans.", description: "[SAMPLE] Open for enquiry — confirm studio equipment, accommodation and dates with Gulsaga.", link_url: "/contact?hotel=Art%20Residency%20Enquiry", featured: false, published: true, sort_order: 4, asset: "goa" },
    { slug: "courtyard-destination-wedding", title: "Courtyard Destination Weddings", category: "Destination Wedding", summary: "[SAMPLE] Intimate multi-day wedding venues in heritage courtyards.", description: "[SAMPLE] Coordinated with property banquet teams. Request a venue briefing with estimated guest count and season.", link_url: "/contact?hotel=Destination%20Wedding%20Enquiry", featured: true, published: true, sort_order: 5, asset: "rajasthan" },
    { slug: "lakeside-celebration-venue", title: "Lakeside Celebration Venues", category: "Destination Wedding", summary: "[SAMPLE] Serene waterfront lawns suited for family milestones and receptions.", description: "[SAMPLE] Confirm outdoor permissions, guest capacity and catering rules on enquiry.", link_url: "/contact?hotel=Destination%20Wedding%20Enquiry", featured: false, published: true, sort_order: 6, asset: "river" },
  ],
  network_partners: [
    // Explicitly verified: false — NEVER fabricate verified partnerships in demo data!
    { slug: "sample-heritage-collective", name: "Heritage Stays Collective (Sample)", category: "Hotel Group", city: "Jaipur", country: "India", property_type: "Heritage", description: "[SAMPLE] Placeholder entry showing how regional partner groups appear once verified by Gulsaga.", verified: false, featured: false, published: true, sort_order: 1, asset: "juna" },
    { slug: "sample-coastal-villas", name: "Coastal Villas Group (Sample)", category: "Boutique Villas", city: "Panaji", country: "India", property_type: "Beachfront", description: "[SAMPLE] Placeholder entry demonstrating category filtering. Not an active verified partnership.", verified: false, featured: false, published: true, sort_order: 2, asset: "goa" },
  ],
  contact_channels: [
    { kind: "email", label: "Enquiries (Sample)", value: "concierge@gulsaga.example", url: "mailto:concierge@gulsaga.example", published: true, sort_order: 1 },
    { kind: "phone", label: "Reservations Desk (Sample)", value: "+91 00000 00000", url: "tel:+910000000000", published: true, sort_order: 2 },
    { kind: "whatsapp", label: "WhatsApp Support (Sample)", value: "Disabled in demo environment", url: "/contact", published: true, sort_order: 3 },
    { kind: "hours", label: "Desk Hours (Sample)", value: "Mon–Sat, 10:00–18:30 IST", url: null, published: true, sort_order: 4 },
    { kind: "address", label: "Office Address (Sample)", value: "Sample Hospitality Office, India (confirm live address)", url: "/contact", published: true, sort_order: 5 },
  ],
  site_links: [
    { area: "footer", label: "Hotels & Resorts", url: "/compare", published: true, sort_order: 1 },
    { area: "footer", label: "Destinations", url: "/destinations", published: true, sort_order: 2 },
    { area: "footer", label: "Membership", url: "/membership", published: true, sort_order: 3 },
    { area: "footer", label: "Experiences", url: "/experiences", published: true, sort_order: 4 },
    { area: "footer", label: "List your property", url: "/partner-registration", published: true, sort_order: 5 },
    { area: "legal", label: "Privacy Policy", url: "/policies?doc=privacy", published: true, sort_order: 1 },
    { area: "legal", label: "Terms & Conditions", url: "/policies?doc=terms", published: true, sort_order: 2 },
    { area: "legal", label: "Cancellation Policy", url: "/cancellation", published: true, sort_order: 3 },
  ],
  stats: [
    // Zero fabricated claim numbers — only real sample catalogue counts
    { label: "Sample properties in demo", value: 5, prefix: null, suffix: null, sort_order: 1 },
    { label: "Sample destinations", value: 5, prefix: null, suffix: null, sort_order: 2 },
    { label: "Membership plans configured", value: 4, prefix: null, suffix: null, sort_order: 3 },
  ],
  // Intentionally empty: NEVER fabricate customer testimonials/reviews.
  testimonials: [],
};

const uploadedCache = new Map();
async function uploadSampleAsset(assetKey, originalLabel) {
  if (uploadedCache.has(assetKey)) return uploadedCache.get(assetKey);
  const srcPath = ASSETS[assetKey];
  const raw = fs.readFileSync(srcPath);
  const webp = await sharp(raw, { limitInputPixels: 16000000 }).rotate().resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const id = crypto.randomUUID();
  const storageKey = `${crypto.randomUUID()}.webp`;
  if (apply) {
    fs.mkdirSync(storageDir, { recursive: true });
    fs.writeFileSync(path.join(storageDir, storageKey), webp);
    await sql("uploadedfile").insert({
      id,
      storageKey,
      originalName: `${originalLabel}.webp`.replace(/[^a-zA-Z0-9._-]/g, "_"),
      mime: "image/webp",
      size: webp.length,
      purpose: "MEDIA",
      published: true,
    });
  }
  const url = `/api/public/media/${id}`;
  uploadedCache.set(assetKey, url);
  return url;
}

const counters = { inserted: {}, skipped: {} };
const bump = (bucket, key) => { counters[bucket][key] = (counters[bucket][key] || 0) + 1; };

async function run() {
  const [{ db }] = (await sql.raw("SELECT DATABASE() AS db"))[0];
  assert.equal(db, dbArg, "Database mismatch guard tripped.");
  console.log(`Mode: ${apply ? "APPLY (isolated write)" : "DRY-RUN (read-only)"} | DB: ${db} | Storage: ${storageDir}`);

  // 1. Destinations
  for (const d of DATASET.destinations) {
    const exists = await sql("destinations").where({ slug: d.slug }).first("id");
    if (exists) { bump("skipped", "destinations"); continue; }
    bump("inserted", "destinations");
    if (apply) {
      const image_url = await uploadSampleAsset(d.asset, `dest-${d.slug}`);
      await sql("destinations").insert({
        slug: d.slug, name: d.name, region: d.region, theme: d.theme,
        tagline: d.tagline, description: d.description, image_url,
        rating: null, lat: d.lat, lng: d.lng, featured: d.featured, sort_order: d.sort_order,
      });
    }
  }

  // 2. Themes
  for (const t of DATASET.themes) {
    const exists = await sql("themes").where({ slug: t.slug }).first("id");
    if (exists) { bump("skipped", "themes"); continue; }
    bump("inserted", "themes");
    if (apply) {
      const image_url = await uploadSampleAsset(t.asset, `theme-${t.slug}`);
      await sql("themes").insert({ slug: t.slug, name: t.name, description: t.description, image_url, sort_order: t.sort_order });
    }
  }

  // 3. Resorts + Partner Profiles + Rooms + Galleries + Availability Calendars
  const resortIds = {};
  for (const r of DATASET.resorts) {
    const exists = await sql("resorts").where({ slug: r.slug }).first("id");
    let resortId = exists?.id;
    if (exists) {
      bump("skipped", "resorts");
    } else {
      bump("inserted", "resorts");
      if (apply) {
        const image_url = await uploadSampleAsset(r.asset, `resort-${r.slug}`);
        const [newId] = await sql("resorts").insert({
          slug: r.slug, name: r.name, location: r.location, stars: r.stars,
          category: r.category, description: r.description, image_url,
          website: null, featured: r.featured, listed: true, sort_order: r.sort_order,
        });
        resortId = newId;
        await sql("partner_profiles").insert({
          resort_id: resortId,
          tagline: r.tagline,
          city: r.city,
          state: r.state,
          details: JSON.stringify({
            checkIn: "14:00",
            checkOut: "11:00",
            policies: "[SAMPLE] Confirm cancellation, child charges and taxes with Gulsaga before booking.",
            roomTypes: r.rooms.map((rm) => rm.name),
          }),
        });
      }
    }
    resortIds[r.slug] = resortId;

    // Rooms
    for (const rm of r.rooms) {
      const existingRoom = resortId ? await sql("partner_rooms").where({ resort_id: resortId, name: rm.name }).first("id") : null;
      if (existingRoom) { bump("skipped", "partner_rooms"); continue; }
      bump("inserted", "partner_rooms");
      if (apply && resortId) {
        const roomImg = await uploadSampleAsset(rm.asset, `room-${r.slug}-${rm.name}`);
        const [roomId] = await sql("partner_rooms").insert({
          resort_id: resortId, name: rm.name, description: rm.description,
          capacity: rm.capacity, total_units: rm.totalUnits, base_rate: rm.baseRate,
          amenities: JSON.stringify(rm.amenities), active: true, image_url: roomImg,
        });
        // 14-day sample calendar starting +5 days (leaves +1..+4 & +19+ unconfigured -> honest "unknown" state!)
        const invRows = [];
        for (let offset = 5; offset < 19; offset += 1) {
          invRows.push({
            room_id: roomId,
            stay_date: addDays(offset),
            available_units: offset === 12 ? 0 : Math.max(1, rm.totalUnits - (offset % 2)),
            stop_sell: offset === 12,
            min_stay: offset % 7 === 0 ? 2 : 1,
            rate: rm.baseRate + (offset % 3 === 0 ? 1500 : 0),
          });
        }
        await sql("room_inventory").insert(invRows);
        bump("inserted", "room_inventory_days_x14");
      }
    }

    // Gallery items (approved sample media)
    if (apply && resortId) {
      const existingMedia = await sql("partner_items").where({ resort_id: resortId, kind: "media" }).first("id");
      if (existingMedia) {
        bump("skipped", "gallery_items");
      } else {
        for (const [idx, assetKey] of r.gallery.entries()) {
          const url = await uploadSampleAsset(assetKey, `gallery-${r.slug}-${idx + 1}`);
          await sql("partner_items").insert({
            resort_id: resortId, kind: "media",
            title: `${r.name} — Sample image ${idx + 1}`,
            data: JSON.stringify({ type: "image", url, caption: `[SAMPLE] Illustrative preview ${idx + 1}` }),
            status: "APPROVED", reviewed_by: "sample-importer",
          });
          bump("inserted", "gallery_items");
        }
      }
    } else if (!apply) {
      bump("inserted", "gallery_items");
    }
  }

  // 4. Plans & Features
  for (const p of DATASET.plans) {
    const existing = await sql("plans").where({ code: p.code }).first("id");
    let planId = existing?.id;
    if (existing) {
      bump("skipped", "plans");
    } else {
      bump("inserted", "plans");
      if (apply) {
        const [newId] = await sql("plans").insert({
          code: p.code, name: p.name, subtitle: p.subtitle, price: p.price,
          currency: p.currency, gst_note: p.gst_note, badge: p.badge,
          featured: p.featured, sort_order: p.sort_order,
        });
        planId = newId;
      }
    }
    for (const [idx, feat] of p.features.entries()) {
      const existsFeat = planId ? await sql("plan_features").where({ plan_id: planId, label: feat.label }).first("id") : null;
      if (existsFeat) { bump("skipped", "plan_features"); continue; }
      bump("inserted", "plan_features");
      if (apply && planId) {
        await sql("plan_features").insert({
          plan_id: planId, label: feat.label, value: feat.value, included: true, sort_order: idx + 1,
        });
      }
    }
  }

  // 5. Simple hospitality tables (idempotent natural key check)
  for (const [table, keyField, rows] of [
    ["benefits", "title", DATASET.benefits],
    ["steps", "title", DATASET.steps],
    ["faqs", "question", DATASET.faqs],
    ["contact_channels", "label", DATASET.contact_channels],
    ["site_links", "label", DATASET.site_links],
    ["stats", "label", DATASET.stats],
  ]) {
    for (const row of rows) {
      const exists = await sql(table).where({ [keyField]: row[keyField] }).first("id");
      if (exists) { bump("skipped", table); continue; }
      bump("inserted", table);
      if (apply) await sql(table).insert(row);
    }
  }

  // 6. Experience catalog + network partners (with images)
  for (const e of DATASET.experience_catalog) {
    const exists = await sql("experience_catalog").where({ slug: e.slug }).first("id");
    if (exists) { bump("skipped", "experience_catalog"); continue; }
    bump("inserted", "experience_catalog");
    if (apply) {
      const image_url = await uploadSampleAsset(e.asset, `exp-${e.slug}`);
      await sql("experience_catalog").insert({
        slug: e.slug, title: e.title, category: e.category, summary: e.summary,
        description: e.description, image_url, link_url: e.link_url,
        featured: e.featured, published: e.published, sort_order: e.sort_order,
      });
    }
  }

  for (const np of DATASET.network_partners) {
    const exists = await sql("network_partners").where({ slug: np.slug }).first("id");
    if (exists) { bump("skipped", "network_partners"); continue; }
    bump("inserted", "network_partners");
    if (apply) {
      const image_url = await uploadSampleAsset(np.asset, `np-${np.slug}`);
      await sql("network_partners").insert({
        slug: np.slug, name: np.name, category: np.category, city: np.city,
        country: np.country, property_type: np.property_type, description: np.description,
        image_url, logo_url: null, verified: false, featured: np.featured,
        published: np.published, sort_order: np.sort_order,
      });
    }
  }

  // 7. Legal policy placeholders (only if absent)
  for (const pol of [
    { slug: "privacy", title: "Privacy Policy (Sample Draft)", body: "[SAMPLE DRAFT] Replace with owner-approved Privacy Policy before production launch.", version: 1, updated_by: "sample-importer" },
    { slug: "terms", title: "Terms & Conditions (Sample Draft)", body: "[SAMPLE DRAFT] Replace with owner-approved Terms & Conditions before production launch.", version: 1, updated_by: "sample-importer" },
  ]) {
    const exists = await sql("legal_policies").where({ slug: pol.slug }).first("slug");
    if (exists) { bump("skipped", "legal_policies"); continue; }
    bump("inserted", "legal_policies");
    if (apply) await sql("legal_policies").insert(pol);
  }

  // 8. Optional isolated QA accounts for all 4 roles
  const credentialsOut = [];
  if (apply && seedRoles) {
    const mkPass = () => crypto.randomBytes(12).toString("base64url") + "A1!";
    for (const acct of [
      { email: "superadmin@phase5.local", name: "Demo Super Admin", role: "SUPER_ADMIN", perms: [] },
      { email: "admin@phase5.local", name: "Demo Ops Admin", role: "ADMIN", perms: ["content", "contacts", "experiences", "media", "applications", "exports"] },
    ]) {
      const exists = await sql("adminuser").where({ email: acct.email }).first("id");
      if (!exists) {
        const pass = mkPass();
        await sql("adminuser").insert({
          id: crypto.randomUUID(), email: acct.email, name: acct.name,
          passwordHash: await bcrypt.hash(pass, 10), role: acct.role,
          enabled: true, permissions: JSON.stringify(acct.perms), sessionVersion: 0,
          mustChangePassword: false, updatedAt: new Date(),
        });
        credentialsOut.push({ role: acct.role, email: acct.email, password: pass });
      }
    }
    const partnerEmail = "partner@phase5.local";
    const existingPartner = await sql("partner_users").where({ email: partnerEmail }).first("id");
    if (!existingPartner && resortIds["juna-mahal"]) {
      const pass = mkPass();
      const [pid] = await sql("partner_users").insert({
        name: "Juna Mahal Demo Partner", email: partnerEmail,
        password_hash: await bcrypt.hash(pass, 10), enabled: true,
        session_version: 0, must_change_password: false,
      });
      await sql("partner_property_access").insert({ partner_user_id: pid, resort_id: resortIds["juna-mahal"] });
      await sql("partner_enquiries").insert({
        resort_id: resortIds["juna-mahal"], kind: "Wedding", name: "Sample Family Enquiry",
        contact: "+91 00000 00001", message: "[SAMPLE] Courtyard venue availability request for winter dates.",
        status: "NEW",
      });
      credentialsOut.push({ role: "HOTEL_PARTNER", email: partnerEmail, password: pass });
    }
    const memberEmail = "member@phase5.local";
    const existingMember = await sql("communityuser").where({ email: memberEmail }).first("id");
    if (!existingMember) {
      const pass = mkPass();
      const mid = crypto.randomUUID();
      await sql("communityuser").insert({
        id: mid, email: memberEmail, displayName: "Demo Member",
        memberVerified: true, passwordHash: await bcrypt.hash(pass, 10),
        enabled: true, updatedAt: new Date(),
      });
      await sql("membershipapplication").insert({
        id: crypto.randomUUID(), userId: mid, fullName: "Demo Member",
        phone: "+919800000011", city: "Jaipur", plan: "platinum",
        listAmount: 350000, discountPercent: 0, years: 5,
        status: "ACTIVE", memberCode: "GHP5DEMO1", decidedAt: new Date(), updatedAt: new Date(),
      });
      credentialsOut.push({ role: "MEMBER", email: memberEmail, password: pass });
    }
    // Sample coupon (isolated only)
    const existsCoupon = await sql("membershipcoupon").where({ code: "DEMO10" }).first("id");
    if (!existsCoupon) {
      await sql("membershipcoupon").insert({
        id: crypto.randomUUID(), code: "DEMO10", percent: 10,
        note: "[SAMPLE] Isolated demo coupon", active: true, maxUses: 50, usedCount: 0, updatedAt: new Date(),
      });
    }
    // Sample site_content home entry (explicitly leaves hero headline clean)
    const existsSc = await sql("site_content").where({ content_key: "home" }).first("content_key");
    if (!existsSc) {
      const heroUrl = await uploadSampleAsset("juna", "hero-juna-mahal");
      await sql("site_content").insert({
        content_key: "home",
        data: JSON.stringify({
          hotelEyebrow: "STAYS ACROSS INDIA · DEMO DB",
          hotelTitle: "Where will you wake up?",
          hotelDescription: "Compare curated hotels and resorts side by side, then request a quote for your dates.",
          hotelPrimaryLabel: "Search stays",
          hero: { image: { name: "Juna Mahal (Sample DB Hero)", type: "image", src: heroUrl } },
        }),
        version: 1,
      });
    }
  }

  console.log("\nSummary:", JSON.stringify(counters, null, 2));
  console.log("Testimonials inserted: 0 (intentionally omitted — never fabricate customer reviews).");
  console.log("Verified network partners: 0 (all sample entries set verified=false).");
  if (credentialsOut.length) {
    console.log("\n=== DISPOSABLE PHASE 5 ROLE CREDENTIALS (DO NOT COMMIT) ===");
    for (const c of credentialsOut) console.log(`  ${c.role}: ${c.email} / ${c.password}`);
  }
  console.log(`\nRollback instructions:\n  DROP DATABASE \`${dbArg}\`;`);
  await sql.destroy();
}

run().catch(async (err) => {
  console.error("IMPORT FAILED:", err);
  await sql.destroy().catch(() => {});
  process.exit(1);
});
