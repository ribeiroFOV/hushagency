import { createFileRoute } from "@tanstack/react-router";
import Site from "@/components/hush/Site";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "HUSH — Marketing, desenvolvimento e experiências digitais" },
    { name: "description", content: "Criatividade e tecnologia para levar sua marca ao próximo nível. Conheça a HUSH, agência de marketing e desenvolvimento web." },
    { property: "og:title", content: "HUSH — Sua marca merece um próximo nível" },
    { property: "og:description", content: "Estratégia digital, desenvolvimento web e experiências criativas. Vamos construir sua próxima ideia." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Site,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
