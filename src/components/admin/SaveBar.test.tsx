import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SaveBarView } from "./SaveBar";

describe("SaveBar", () => {
  it("is hidden when nothing changed", () => {
    render(<SaveBarView dirty={false} saving={false} onSave={() => {}} onDiscard={() => {}} />);
    expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  });
  it("saves and discards when dirty", () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    render(<SaveBarView dirty saving={false} onSave={onSave} onDiscard={onDiscard} />);
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(onSave).toHaveBeenCalledOnce();
    expect(onDiscard).toHaveBeenCalledOnce();
  });
  it("disables saving while a save is in flight", () => {
    render(<SaveBarView dirty saving onSave={() => {}} onDiscard={() => {}} />);
    expect(screen.getByRole("button", { name: /Guardando/ })).toBeDisabled();
  });
});
