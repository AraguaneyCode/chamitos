import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ORDER_STATUSES } from "@/shared/types";
import { StatusPill } from "./StatusPill";

describe("StatusPill", () => {
  it('renders the text label "Pagado" for pagado (not color alone)', () => {
    render(<StatusPill status="pagado" />);
    expect(screen.getByText("Pagado")).toBeInTheDocument();
  });
  it.each(ORDER_STATUSES)("has a Spanish label for %s", (s) => {
    const { container } = render(<StatusPill status={s} />);
    expect(container.textContent?.length).toBeGreaterThan(3);
  });
});
