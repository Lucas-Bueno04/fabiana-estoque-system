import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Select } from "@/components/ui/Select";

const options = [
  { value: "active", label: "Ativo" },
  { value: "inactive", label: "Inativo" },
];

describe("Select — renderização", () => {
  it("renders select element", () => {
    render(<Select options={options} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("renders label when provided", () => {
    render(<Select label="Status" options={options} />);
    expect(screen.getByText("Status")).toBeInTheDocument();
  });

  it("renders all options", () => {
    render(<Select options={options} />);
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByText("Inativo")).toBeInTheDocument();
  });

  it("renders placeholder as first option", () => {
    render(<Select options={options} placeholder="Selecionar..." />);
    expect(screen.getByText("Selecionar...")).toBeInTheDocument();
  });
});

describe("Select — interação", () => {
  it("calls onChange when value changes", () => {
    const handler = vi.fn();
    render(<Select options={options} onChange={handler} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "inactive" } });
    expect(handler).toHaveBeenCalled();
  });

  it("shows selected value", () => {
    render(<Select options={options} value="active" onChange={() => {}} />);
    expect(screen.getByRole("combobox")).toHaveValue("active");
  });

  it("is disabled when disabled prop passed", () => {
    render(<Select options={options} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});

describe("Select — erro", () => {
  it("shows error message", () => {
    render(<Select options={options} error="Campo obrigatório" />);
    expect(screen.getByText("Campo obrigatório")).toBeInTheDocument();
  });

  it("applies error border class when error", () => {
    render(<Select options={options} error="Inválido" />);
    expect(screen.getByRole("combobox").className).toContain("border-red-500");
  });
});
