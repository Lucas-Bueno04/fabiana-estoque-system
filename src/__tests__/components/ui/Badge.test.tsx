import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "@/components/ui/Badge";

describe("Badge — renderização", () => {
  it("renders text content", () => {
    render(<Badge>Ativo</Badge>);
    expect(screen.getByText("Ativo")).toBeInTheDocument();
  });

  it("renders as inline element", () => {
    render(<Badge>Test</Badge>);
    const badge = screen.getByText("Test");
    expect(badge.tagName.toLowerCase()).toBe("span");
  });
});

describe("Badge — variantes de cor", () => {
  it("default variant has neutral bg class", () => {
    render(<Badge variant="default">Default</Badge>);
    expect(screen.getByText("Default").className).toContain("bg-[#2a2a2a]");
  });

  it("success variant has green class", () => {
    render(<Badge variant="success">Ativo</Badge>);
    expect(screen.getByText("Ativo").className).toContain("text-green-400");
  });

  it("danger variant has red class", () => {
    render(<Badge variant="danger">Erro</Badge>);
    expect(screen.getByText("Erro").className).toContain("text-red-400");
  });

  it("warning variant has yellow class", () => {
    render(<Badge variant="warning">Atenção</Badge>);
    expect(screen.getByText("Atenção").className).toContain("text-yellow-400");
  });

  it("gold variant has gold class", () => {
    render(<Badge variant="gold">Admin</Badge>);
    expect(screen.getByText("Admin").className).toContain("text-[#d4a017]");
  });

  it("info variant has blue class", () => {
    render(<Badge variant="info">Info</Badge>);
    expect(screen.getByText("Info").className).toContain("text-blue-400");
  });

  it("applies default variant when no variant specified", () => {
    render(<Badge>Sem variante</Badge>);
    expect(screen.getByText("Sem variante").className).toContain("bg-[#2a2a2a]");
  });
});

describe("Badge — props adicionais", () => {
  it("applies extra className", () => {
    render(<Badge className="my-extra-class">X</Badge>);
    expect(screen.getByText("X").className).toContain("my-extra-class");
  });
});
