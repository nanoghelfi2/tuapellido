import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";
import { ExternalLink } from "./ExternalLink";
import { Input } from "./Input";
import { MetricsBar } from "./MetricsBar";

describe("Button (funcional)", () => {
  it("dispara onClick cuando está habilitado y no dispara cuando está disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(<Button onClick={onClick}>Acción</Button>);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Acción
      </Button>
    );
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Input (funcional)", () => {
  it("permite escribir y refleja estado de error mediante aria-invalid y role=alert", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Input id="surname" />);

    const input = screen.getByRole("textbox");
    await user.type(input, "Borges");
    expect(input).toHaveValue("Borges");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<Input id="surname" error="Entrada inválida" />);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});

describe("MetricsBar (funcional)", () => {
  it("no renderiza nada cuando items está vacío y renderiza cada ítem cuando hay datos", () => {
    const { container, rerender } = render(<MetricsBar items={[]} />);
    expect(container.firstChild).toBeNull();

    rerender(
      <MetricsBar
        items={[
          { id: "places", icon: <span data-testid="ico-1" />, value: 5, label: "A" },
          { id: "people", icon: <span data-testid="ico-2" />, value: 12, label: "B" },
        ]}
      />
    );
    expect(screen.getByTestId("ico-1")).toBeInTheDocument();
    expect(screen.getByTestId("ico-2")).toBeInTheDocument();
  });
});

describe("ExternalLink (funcional)", () => {
  it("renderiza enlace externo seguro con target=_blank y rel=noopener noreferrer", () => {
    render(<ExternalLink href="https://tuapellido.fun">Abrir</ExternalLink>);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://tuapellido.fun");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
