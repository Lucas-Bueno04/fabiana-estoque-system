import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Checkbox } from "@/components/ui/Checkbox";

describe("Checkbox", () => {
  it("renders a checkbox input", () => {
    render(<Checkbox aria-label="Aceitar termos" />);
    const checkbox = screen.getByRole("checkbox", { name: "Aceitar termos" });
    expect(checkbox).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
  });

  it("renders label and toggles when clicked", () => {
    const onChange = vi.fn();
    render(<Checkbox label="Selecionar item" onChange={onChange} />);
    const checkbox = screen.getByRole("checkbox", { name: "Selecionar item" });
    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("respects controlled checked state", () => {
    render(<Checkbox aria-label="Marcado" checked onChange={() => {}} />);
    expect(screen.getByRole("checkbox", { name: "Marcado" })).toBeChecked();
  });

  it("respects disabled state", () => {
    render(<Checkbox aria-label="Desabilitado" disabled />);
    expect(screen.getByRole("checkbox", { name: "Desabilitado" })).toBeDisabled();
  });
});
