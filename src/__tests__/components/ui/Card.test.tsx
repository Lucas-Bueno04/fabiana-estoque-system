import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Card, StatCard } from "@/components/ui/Card";
import { DollarSign } from "lucide-react";

describe("Card — renderização", () => {
  it("renders children", () => {
    render(<Card><p>Conteúdo</p></Card>);
    expect(screen.getByText("Conteúdo")).toBeInTheDocument();
  });

  it("applies custom className", () => {
    const { container } = render(<Card className="my-class"><p>X</p></Card>);
    expect(container.firstChild).toHaveClass("my-class");
  });

  it("applies cursor-pointer when onClick is provided", () => {
    const { container } = render(<Card onClick={vi.fn()}><p>X</p></Card>);
    expect(container.firstChild).toHaveClass("cursor-pointer");
  });

  it("does not apply cursor-pointer when no onClick", () => {
    const { container } = render(<Card><p>X</p></Card>);
    expect(container.firstChild).not.toHaveClass("cursor-pointer");
  });

  it("calls onClick when clicked", () => {
    const handler = vi.fn();
    render(<Card onClick={handler}><p>Click me</p></Card>);
    fireEvent.click(screen.getByText("Click me"));
    expect(handler).toHaveBeenCalled();
  });
});

describe("Card — padding variants", () => {
  it("applies no padding when padding=none", () => {
    const { container } = render(<Card padding="none"><p>X</p></Card>);
    expect(container.firstChild).not.toHaveClass("p-4");
  });

  it("applies sm padding", () => {
    const { container } = render(<Card padding="sm"><p>X</p></Card>);
    expect(container.firstChild).toHaveClass("p-3");
  });

  it("applies md padding by default", () => {
    const { container } = render(<Card><p>X</p></Card>);
    expect(container.firstChild).toHaveClass("p-4");
  });

  it("applies lg padding", () => {
    const { container } = render(<Card padding="lg"><p>X</p></Card>);
    expect(container.firstChild).toHaveClass("p-6");
  });
});

describe("StatCard — renderização", () => {
  it("renders label and value", () => {
    render(<StatCard label="Receita" value="$1,000.00" />);
    expect(screen.getByText("Receita")).toBeInTheDocument();
    expect(screen.getByText("$1,000.00")).toBeInTheDocument();
  });

  it("renders sub-text when provided", () => {
    render(<StatCard label="Vendas" value="50" sub="este mês" />);
    expect(screen.getByText("este mês")).toBeInTheDocument();
  });

  it("does not render sub-text when not provided", () => {
    render(<StatCard label="Label" value="Value" />);
    expect(screen.queryByText("este mês")).not.toBeInTheDocument();
  });

  it("renders icon when provided", () => {
    render(<StatCard label="Label" value="Value" icon={<DollarSign data-testid="icon" />} />);
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("applies gold accent color when accent=true", () => {
    const { container } = render(<StatCard label="L" value="V" accent />);
    const value = container.querySelector(".text-\\[\\#d4a017\\]");
    expect(value).toBeInTheDocument();
  });

  it("renders trend up indicator", () => {
    render(<StatCard label="L" value="V" trend={{ value: 10, label: "vs mês ant." }} />);
    expect(screen.getByText("↑")).toBeInTheDocument();
  });

  it("renders trend down indicator for negative value", () => {
    render(<StatCard label="L" value="V" trend={{ value: -5, label: "vs mês ant." }} />);
    expect(screen.getByText("↓")).toBeInTheDocument();
  });
});
