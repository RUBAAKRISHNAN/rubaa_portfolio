import type { PortfolioContent } from "@/lib/types";

/** Navigation reflects which sections actually render. */
export function getNavItems(content: PortfolioContent) {
  const { settings, projects, skills } = content;
  return [
    { id: "home", label: "Home" },
    { id: "about", label: "About" },
    ...(skills.length ? [{ id: "skills", label: "Skills" }] : []),
    ...(settings.show_projects && projects.length ? [{ id: "projects", label: "Projects" }] : []),
    { id: "contact", label: "Contact" },
  ];
}
