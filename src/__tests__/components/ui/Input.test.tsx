import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Input, Textarea } from "@/components/ui/Input";

describe("Input — renderização básica", () => {
  it("renders input element", () => {
    render(<Input />);
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("renders label when provided", () => {
    render(<Input label="E-mail" />);
    expect(screen.getByText("E-mail")).toBeInTheDocument();
  });

  it("label is associated with input via htmlFor", () => {
    render(<Input label="E-mail" />);
    const label = screen.getByText("E-mail");
    const input = screen.getByRole("textbox");
    expect(label).toHaveAttribute("for", input.id);
  });

  it("shows placeholder text", () => {
    render(<Input placeholder="Digite aqui..." />);
    expect(screen.getByPlaceholderText("Digite aqui...")).toBeInTheDocument();
  });

  it("shows value when controlled", () => {
    render(<Input value="test value" onChange={() => {}} />);
    expect(screen.getByDisplayValue("test value")).toBeInTheDocument();
  });
});

describe("Input — interação", () => {
  it("calls onChange when user types", () => {
    const handler = vi.fn();
    render(<Input onChange={handler} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "hello" } });
    expect(handler).toHaveBeenCalled();
  });

  it("is disabled when disabled prop passed", () => {
    render(<Input disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });
});

describe("Input — estado de erro", () => {
  it("shows error message", () => {
    render(<Input error="Campo obrigatório" />);
    expect(screen.getByText("Campo obrigatório")).toBeInTheDocument();
  });

  it("applies error border class when error provided", () => {
    render(<Input error="Inválido" />);
    const input = screen.getByRole("textbox");
    expect(input.className).toContain("border-red-500");
  });

  it("does not show error when not provided", () => {
    render(<Input />);
    expect(screen.queryByText("Campo obrigatório")).not.toBeInTheDocument();
  });

  it("shows hint when provided and no error", () => {
    render(<Input hint="Use letras e números" />);
    expect(screen.getByText("Use letras e números")).toBeInTheDocument();
  });

  it("hides hint when error is present (error takes priority)", () => {
    render(<Input error="Inválido" hint="Use letras" />);
    expect(screen.queryByText("Use letras")).not.toBeInTheDocument();
  });
});

describe("Input — ícones", () => {
  it("renders left icon", () => {
    render(<Input leftIcon={<span data-testid="left-icon">@</span>} />);
    expect(screen.getByTestId("left-icon")).toBeInTheDocument();
  });

  it("renders right icon", () => {
    render(<Input rightIcon={<span data-testid="right-icon">X</span>} />);
    expect(screen.getByTestId("right-icon")).toBeInTheDocument();
  });

  it("adds left padding class when leftIcon provided", () => {
    render(<Input leftIcon={<span>@</span>} />);
    expect(screen.getByRole("textbox").className).toContain("pl-9");
  });

  it("adds right padding class when rightIcon provided", () => {
    render(<Input rightIcon={<span>X</span>} />);
    expect(screen.getByRole("textbox").className).toContain("pr-9");
  });
});

describe("Textarea — renderização", () => {
  it("renders textarea element", () => {
    render(<Textarea />);
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("renders label when provided", () => {
    render(<Textarea label="Observações" />);
    expect(screen.getByText("Observações")).toBeInTheDocument();
  });

  it("shows error message", () => {
    render(<Textarea error="Muito longo" />);
    expect(screen.getByText("Muito longo")).toBeInTheDocument();
  });

  it("applies error class when error", () => {
    render(<Textarea error="Erro" />);
    expect(screen.getByRole("textbox").className).toContain("border-red-500");
  });
});
