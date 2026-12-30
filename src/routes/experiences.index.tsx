import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/hotel-layout";
import { PublicExperiences } from "@/components/experience-platform";
import { pageHead } from "@/lib/hotel-data";

export const Route = createFileRoute("/experiences/")({
  validateSearch: (search: Record<string, unknown>): { category?: string } => {
    const raw = typeof search["category"] === "string" ? search["category"].trim().slice(0, 60) : "";
    return raw ? { category: raw } : {};
  },
  head: () =>
    pageHead(
      "Member Experiences",
      "Discover real Gulsaga member stories, resort stays, art residencies and destination celebrations.",
    ),
  component: ExperiencesPage,
});

function ExperiencesPage() {
  const { category } = Route.useSearch();
  return (
    <Layout experienceMode>
      <PublicExperiences initialCategory={category ?? ""} />
    </Layout>
  );
}
