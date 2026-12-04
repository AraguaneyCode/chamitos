import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import type { NavItem } from "./nav";

/** Phone navigation list for a group (Sitio, Ajustes) — the tab bar's second level. */
export function SectionList({ items }: { items: NavItem[] }) {
  return (
    <ul className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
      {items.map((i) => (
        <li key={i.to}>
          <Link
            to={i.to}
            className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[17px] active:bg-a-fill"
          >
            <span className="grid h-7 w-7 place-items-center rounded-md bg-a-accent text-a-on-accent">
              <i.icon className="h-4 w-4" />
            </span>
            <span className="flex-1">{i.label}</span>
            <ChevronRight className="h-4 w-4 text-a-secondary" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
