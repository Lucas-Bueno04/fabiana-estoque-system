import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "@/components/ui/Button";
import { Package } from "lucide-react";

describe("Button — renderização", () => {
  it("renders children text", () => {
    render(<Button>Salvar</Button>);
    expect(screen.getByText("Salvar")).toBeInTheDocument();
  });

  it("renders as button element", () => {
    render(<Button>OK</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("calls onClick handler when clicked", () => {
    const handler = vi.fn();
    render(<Button onClick={handler}>Click</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not call onClick when disabled", () => {
    const handler = vi.fn();
    render(<Button disabled onClick={handler}>Disabled</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(handler).not.toHaveBeenCalled();
  });

  it("does not call onClick when loading", () => {
    const handler = vi.fn();
    render(<Button loading onClick={handler}>Loading</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("Button — variantes", () => {
  it("applies primary variant by default", () => {
    render(<Button>Primary</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("bg-[#d4a017]");
  });

  it("applies danger variant", () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole("button").className).toContain("bg-red-600");
  });

  it("applies secondary variant", () => {
    render(<Button variant="secondary">Cancel</Button>);
    expect(screen.getByRole("button").className).toContain("bg-[#2a2a2a]");
  });

  it("applies ghost variant", () => {
    render(<Button variant="ghost">Ghost</Button>);
    expect(screen.getByRole("button").className).toContain("bg-transparent");
  });

  it("applies outline variant", () => {
    render(<Button variant="outline">Outline</Button>);
    expect(screen.getByRole("button").className).toContain("border");
  });
});

describe("Button — tamanhos", () => {
  it("applies sm size class", () => {
    render(<Button size="sm">Small</Button>);
    expect(screen.getByRole("button").className).toContain("h-7");
  });

  it("applies md size class (default)", () => {
    render(<Button>Medium</Button>);
    expect(screen.getByRole("button").className).toContain("h-9");
  });

  it("applies lg size class", () => {
    render(<Button size="lg">Large</Button>);
    expect(screen.getByRole("button").className).toContain("h-10");
  });
});

describe("Button — estado de loading", () => {
  it("shows spinner when loading", () => {
    render(<Button loading>Loading</Button>);
    const btn = screen.getByRole("button");
    // Spinner is a span with animate-spin
    expect(btn.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("hides icon when loading", () => {
    render(<Button loading icon={<Package data-testid="icon" />}>With Icon</Button>);
    expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
  });

  it("shows icon when not loading", () => {
    render(<Button icon={<Package data-testid="icon" />}>With Icon</Button>);
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("button is disabled when loading", () => {
    render(<Button loading>Loading</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

describe("Button — atributos HTML", () => {
  it("passes type attribute", () => {
    render(<Button type="submit">Submit</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("passes className prop", () => {
    render(<Button className="my-custom-class">Custom</Button>);
    expect(screen.getByRole("button").className).toContain("my-custom-class");
  });

  it("is accessible with aria-label", () => {
    render(<Button aria-label="Fechar modal">X</Button>);
    expect(screen.getByRole("button", { name: "Fechar modal" })).toBeInTheDocument();
  });
});
