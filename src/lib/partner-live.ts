import { mediaSrc } from "@/lib/experience-api";
import { slugify, type Destination } from "@/lib/destination-data";
import type { Resort } from "@/lib/resort-data";
import type { HomeMedia, HomeNetworkPartner } from "@/lib/home-content";
import type { MembershipPlan } from "@/lib/membership-data";
import resortPool from "@/assets/destinations/resort-pool.jpg";

export type LiveProperty = {
  id: number;
  name: string;
  slug: string;
  location: string;
  category: string | null;
  description: string | null;
  imageUrl: string | null;
  logoUrl: string | null;
  tagline: string | null;
  rooms?: {
    name: string;
    capacity: number;
    baseRate?: number | null;
    description: string | null;
    amenities: string[];
    imageUrl: string | null;
  }[];
  gallery?: { url: string; type: "image" | "video"; caption: string }[];
  stars?: number | null;
  partner?: boolean;
  city: string | null;
  state: string | null;
};

export type PublicCollections = {
  resorts: Array<Pick<LiveProperty, "id" | "slug" | "name" | "location" | "category" | "description" | "stars"> & { image_url: string | null }>;
  destinations: Array<{
    slug: string; name: string; region: string; theme: string; tagline: string | null;
    description: string | null; image_url: string | null; lat: string | null; lng: string | null;
  }>;
  network_partners: Array<{ slug: string; name: string; logo_url: string | null; image_url: string | null }>;
  plans?: Array<{
    id: number;
    code: string;
    name: string;
    subtitle: string | null;
    price: string | number;
    badge: string | null;
    featured: boolean | number;
  }>;
  plan_features?: Array<{
    id: number;
    plan_id: number;
    label: string;
    value: string | null;
    included: boolean | number;
  }>;
};

export function mergePlans(
  basePlans: MembershipPlan[],
  collections?: PublicCollections,
): { plans: MembershipPlan[]; source: "database" | "fallback" } {
  const rows = collections?.plans ?? [];
  if (!rows.length) return { plans: basePlans, source: "fallback" };
  const featureRows = collections?.plan_features ?? [];
  const plans: MembershipPlan[] = rows.map((row) => {
    const base = basePlans.find((item) => item.id === row.code);
    const price = Number(row.price || 0);
    const dbFeatures = featureRows
      .filter((f) => f.plan_id === row.id && Boolean(f.included))
      .map((f) => (f.value ? `${f.label}: ${f.value}` : f.label));
    const yearsMatch = String(row.subtitle ?? "").match(/(\d+)\s*year/i);
    const contactOnly = row.code === "custom" || price <= 0;
    const tagline = row.subtitle ?? base?.tagline;
    return {
      id: row.code,
      name: row.name,
      priceInr: Number.isFinite(price) ? price : 0,
      years: yearsMatch ? Number(yearsMatch[1]) : (base?.years ?? 5),
      features: dbFeatures.length ? dbFeatures : (base?.features ?? []),
      badge: row.badge ?? "",
      cta: contactOnly ? "Enquire Now" : (base?.cta ?? "Choose Plan"),
      contactOnly,
      ...(base?.image ? { image: base.image } : {}),
      ...(tagline ? { tagline } : {}),
    };
  });
  return { plans, source: "database" };
}

export const livePrefix = "partner-";
export const isLiveEntry = (id: string) => id.startsWith(livePrefix);

/** Single source of truth for public sample/verified derivation across Home, Search, Compare, Detail & SSR. */
export function isSamplePublicResort(r: Pick<Resort, "name" | "description" | "detail"> & { demoHotel?: boolean }): boolean {
  if (r.demoHotel) return true;
  if (/\[SAMPLE\]/i.test(`${r.name} ${r.description} ${r.detail.longDescription ?? ""}`)) return true;
  if (r.detail.rooms.some((room) => room.previewOnly)) return true;
  return false;
}

export function isVerifiedPublicResort(r: Pick<Resort, "name" | "description" | "detail"> & { demoHotel?: boolean }): boolean {
  return Boolean(r.detail.verifiedPartner) && !isSamplePublicResort(r);
}

const image = (name: string, url: string): HomeMedia => ({ name, src: mediaSrc(url), type: "image" });

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// A partner belongs to an existing destination when the destination name appears in its state or location.
function findHome(destinations: Destination[], p: LiveProperty) {
  const text = `${p.state ?? ""} ${p.location}`.toLowerCase();
  return destinations.find((d) => text.includes(d.name.toLowerCase()));
}

export function mergeLive(
  base: { resorts: Resort[]; destinations: Destination[]; partners: HomeNetworkPartner[] },
  live: LiveProperty[],
  collections?: PublicCollections,
) {
  // A direct CMS listing need not have a partner profile. Join by database ID.
  const byId = new Map(live.map(p => [p.id, p]));
  const properties: LiveProperty[] = (collections?.resorts ?? []).map(row => ({
    id: row.id, slug: row.slug, name: row.name, location: row.location,
    category: row.category, description: row.description, imageUrl: row.image_url,
    logoUrl: null, tagline: null, city: null, state: null, stars: row.stars ?? null,
    partner: byId.has(row.id), ...byId.get(row.id),
  }));
  for (const p of live) if (!properties.some(item => item.id === p.id)) properties.push(p);

  const resorts: Resort[] = [];
  const partners: HomeNetworkPartner[] = [];
  for (const p of collections?.network_partners ?? []) {
    const url = p.logo_url || p.image_url;
    if (url) partners.push({ id: livePrefix + "network-" + p.slug, name: p.name, logo: image(p.name, url) });
  }
  const destinations: Destination[] = (collections?.destinations ?? []).map(d => {
    const original = base.destinations.find(o => o.id === d.slug || same(o.name, d.name));
    const media = d.image_url ? image(d.name, d.image_url) : original?.media ?? image(d.name, resortPool);
    return {
      id: livePrefix + "dest-" + d.slug, slug: d.slug, name: d.name,
      location: d.region, categories: [d.theme], subtitle: d.tagline || d.theme,
      description: d.description ?? original?.description ?? "", media,
      resortName: original?.resortName ?? "", mapX: original?.mapX ?? 50, mapY: original?.mapY ?? 50,
      detail: { ...original?.detail, latitude: d.lat == null ? null : Number(d.lat),
        longitude: d.lng == null ? null : Number(d.lng) },
    };
  });
  for (const d of base.destinations)
    if (!destinations.some(row => row.slug === d.id || same(d.name, row.name))) destinations.push({ ...d });

  for (const p of properties) {
    const original = base.resorts.find(r => r.id === p.slug || same(r.name, p.name));
    const gallery = (p.gallery ?? []).map(m => ({ name: m.caption || p.name, type: m.type, src: mediaSrc(m.url) }));
    const cover = p.imageUrl ? image(p.name, p.imageUrl)
      : gallery.find(m => m.type === "image") ?? original?.media ?? image(p.name, p.logoUrl || resortPool);
    const place = [p.city, p.state].filter(Boolean).join(", ") || p.location;
    let home = findHome(destinations, p);

    if (!home) {
      home = {
        id: `${livePrefix}dest-${slugify(p.state || p.location)}`,
        name: p.state || p.location,
        subtitle: "New Partner Destination",
        description: p.tagline || `Discover ${p.name} in ${p.state || p.location}, now part of the Gulsaga network.`,
        categories: [p.category || "Partner Stay"],
        resortName: p.name,
        location: place,
        media: cover,
        mapX: 50,
        mapY: 50,
      };
      destinations.push(home);
    }

    const stay = {
      name: p.name,
      location: place,
      rating: 0,
      reviews: 0,
      price: "On request",
      media: cover,
    };
    home.detail = { ...home.detail, stays: [stay, ...(home.detail?.stays ?? []).filter(s => !same(s.name, p.name))] };

    resorts.push({
      id: `${livePrefix}${p.slug}`,
      dbId: p.id,
      slug: p.slug,
      name: p.name,
      region: home.name,
      stars: p.stars ?? null,
      location: place,
      description:
        p.description || p.tagline || `${p.name} is a Gulsaga partner property in ${place}.`,
      tags: [p.category || "Partner Stay", home.name],
      media: cover,
      detail: {
        category: p.category || "Partner Stay",
        longDescription:
          p.description ||
          `${p.name} has joined the Gulsaga network. Please confirm facilities and availability with Gulsaga.`,
        gallery: [cover, ...gallery.filter(m => m.type === "image" && m.src !== cover.src)],
        video: gallery.find(m => m.type === "video") ?? null,
        verifiedPartner: Boolean(p.partner),
        rooms: (p.rooms ?? []).map(room => ({
          name: room.name, description: room.description ?? "", capacity: String(room.capacity) + " guests",
          baseRate: typeof room.baseRate === "number" && room.baseRate > 0 ? room.baseRate : null,
          amenities: room.amenities, previewOnly: false,
          image: room.imageUrl ? image(room.name, room.imageUrl) : cover,
        })),
        amenities: Array.from(new Set((p.rooms ?? []).flatMap(room => room.amenities))),
        experiences: [],
        nearbyAttractions: [],
        howToReach: "Ask Gulsaga for the best route and transfers to the property.",
        membershipBenefits: ["Applicable membership privileges, subject to your plan"],
      },
    });

    if (p.logoUrl && !partners.some((x) => same(x.name, p.name))) {
      partners.push({
        id: `${livePrefix}${p.slug}`,
        name: p.name,
        logo: image(`${p.name} logo`, p.logoUrl),
      });
    }
  }

  for (const r of base.resorts)
    if (!properties.some(p => p.slug === r.id || same(p.name, r.name))) resorts.push(r);
  for (const p of base.partners)
    if (!partners.some(row => same(row.name, p.name))) partners.push(p);
  return { resorts, destinations, partners };
}
