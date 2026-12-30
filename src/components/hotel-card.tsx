import { ArrowUpRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import type { Resort } from "@/lib/resort-data";
import { PreviewImage } from "@/components/preview-image";

export function HotelCard({ hotel }: { hotel: Resort }) {
  return (
    <article className="stay-card">
      <Link
        to="/resorts/$resortId"
        params={{ resortId: hotel.id }}
        className="stay-image"
      >
        {hotel.media.type === "video" ? (
          <video muted playsInline src={hotel.media.src} />
        ) : (
          <PreviewImage
            src={hotel.media.src}
            alt={hotel.name}
            width={600}
            height={400}
          />
        )}
        <span>{hotel.detail.category}</span>
      </Link>
      <div className="stay-info">
        <h3>{hotel.name}</h3>
        <p>
          <MapPin size={13} aria-hidden="true" />
          {hotel.location}
        </p>
        <Button variant="link" asChild className="p-0">
          <Link to="/resorts/$resortId" params={{ resortId: hotel.id }}>
            View stay <ArrowUpRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
