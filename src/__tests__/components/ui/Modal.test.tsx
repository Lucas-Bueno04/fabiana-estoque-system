import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

describe("Modal — visibilidade", () => {
  it("does not render when open=false", () => {
    render(<Modal open={false} onClose={vi.fn()} title="Teste"><p>Conteúdo</p></Modal>);
    expect(screen.queryByText("Conteúdo")).not.toBeInTheDocument();
  });

  it("renders when open=true", () => {
    render(<Modal open={true} onClose={vi.fn()} title="Meu Modal"><p>Conteúdo</p></Modal>);
    expect(screen.getByText("Conteúdo")).toBeInTheDocument();
  });

  it("renders title", () => {
    render(<Modal open={true} onClose={vi.fn()} title="Título do Modal"><p>X</p></Modal>);
    expect(screen.getByText("Título do Modal")).toBeInTheDocument();
  });
});

describe("Modal — fechamento", () => {
  it("calls onClose when X button is clicked", () => {
    const onClose = vi.fn();
    render(<Modal open={true} onClose={onClose} title="Modal"><p>X</p></Modal>);
    const closeBtn = screen.getByTitle ? document.querySelector("button[class*='text-gray']") : null;
    // Find close button by position (last button in header area)
    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[0]); // X button is first button rendered
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when backdrop is clicked", () => {
    const onClose = vi.fn();
    render(<Modal open={true} onClose={onClose} title="Modal"><p>X</p></Modal>);
    // Backdrop is the first div with fixed inset-0
    const backdrop = document.querySelector(".absolute.inset-0");
    if (backdrop) fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });
});

describe("Modal — footer", () => {
  it("renders footer content when provided", () => {
    render(
      <Modal open={true} onClose={vi.fn()} title="T" footer={<Button>Salvar</Button>}>
        <p>Body</p>
      </Modal>
    );
    expect(screen.getByText("Salvar")).toBeInTheDocument();
  });

  it("does not render footer when not provided", () => {
    render(<Modal open={true} onClose={vi.fn()} title="T"><p>Body</p></Modal>);
    expect(screen.queryByText("Salvar")).not.toBeInTheDocument();
  });
});

describe("Modal — tamanhos", () => {
  it("applies sm size class", () => {
    render(<Modal open={true} onClose={vi.fn()} title="T" size="sm"><p>X</p></Modal>);
    const dialog = document.querySelector(".max-w-sm");
    expect(dialog).toBeInTheDocument();
  });

  it("applies lg size class", () => {
    render(<Modal open={true} onClose={vi.fn()} title="T" size="lg"><p>X</p></Modal>);
    const dialog = document.querySelector(".max-w-2xl");
    expect(dialog).toBeInTheDocument();
  });

  it("applies xl size class", () => {
    render(<Modal open={true} onClose={vi.fn()} title="T" size="xl"><p>X</p></Modal>);
    const dialog = document.querySelector(".max-w-4xl");
    expect(dialog).toBeInTheDocument();
  });
});

describe("ConfirmDialog", () => {
  it("renders message text", () => {
    render(
      <ConfirmDialog
        open={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Excluir"
        message="Tem certeza?"
      />
    );
    expect(screen.getByText("Tem certeza?")).toBeInTheDocument();
  });

  it("renders custom confirm label", () => {
    render(
      <ConfirmDialog
        open={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Excluir"
        message="Tem certeza?"
        confirmLabel="Deletar"
      />
    );
    expect(screen.getByText("Deletar")).toBeInTheDocument();
  });

  it("calls onConfirm when confirm button clicked", () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        onClose={vi.fn()}
        onConfirm={onConfirm}
        title="Excluir"
        message="Tem certeza?"
      />
    );
    fireEvent.click(screen.getByText("Confirmar"));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("calls onClose when cancel button clicked", () => {
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        onClose={onClose}
        onConfirm={vi.fn()}
        title="Excluir"
        message="Tem certeza?"
      />
    );
    fireEvent.click(screen.getByText("Cancelar"));
    expect(onClose).toHaveBeenCalled();
  });

  it("does not render when open=false", () => {
    render(
      <ConfirmDialog
        open={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Excluir"
        message="Tem certeza?"
      />
    );
    expect(screen.queryByText("Tem certeza?")).not.toBeInTheDocument();
  });
});
