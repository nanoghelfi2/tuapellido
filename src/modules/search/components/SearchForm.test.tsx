import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchForm } from "@/modules/search/components/SearchForm";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

describe("SearchForm", () => {
  it("muestra error inline y aria-invalid cuando el input es inválido", async () => {
    const user = userEvent.setup();
    render(<SearchForm />);

    const input = screen.getByRole("searchbox");
    const submit = screen.getByRole("button", { name: /investigar/i });

    await user.type(input, "12345");
    await user.click(submit);

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("navega al slug normalizado cuando el apellido es válido", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<SearchForm onNavigate={onNavigate} />);

    const input = screen.getByRole("searchbox");
    const submit = screen.getByRole("button", { name: /investigar/i });

    await user.type(input, "De la Cruz");
    await user.click(submit);

    expect(onNavigate).toHaveBeenCalledWith("de-la-cruz");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
