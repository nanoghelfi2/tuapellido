import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSurpriseMemoryHistory,
  SURPRISE_STORAGE_KEY,
} from "@/modules/search/application/surprisePool";
import { SurpriseMeChip } from "@/modules/search/components/SurpriseMeChip";

const pushMock = vi.fn();
const prefetchMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    prefetch: prefetchMock,
  }),
}));

describe("SurpriseMeChip", () => {
  beforeEach(() => {
    pushMock.mockReset();
    prefetchMock.mockReset();
    window.sessionStorage.clear();
    resetSurpriseMemoryHistory();
  });

  it("hace prefetch al montar y navega a un slug del pool sin repetir al clickear", async () => {
    const user = userEvent.setup();
    const pool = ["borges", "garcia"];

    const { unmount } = render(<SurpriseMeChip pool={pool} />);

    expect(prefetchMock).toHaveBeenCalledTimes(1);
    const prefetchedPath = prefetchMock.mock.calls[0][0] as string;
    expect(pool.map((s) => `/${s}`)).toContain(prefetchedPath);

    await user.click(screen.getByRole("button"));

    expect(pushMock).toHaveBeenCalledTimes(1);
    const firstPath = pushMock.mock.calls[0][0] as string;
    expect(firstPath).toBe(prefetchedPath);

    const saved = JSON.parse(
      window.sessionStorage.getItem(SURPRISE_STORAGE_KEY) ?? "[]"
    ) as string[];
    expect(saved).toHaveLength(1);

    // Segundo montaje en la misma sesión: debe elegir el otro slug
    unmount();
    render(<SurpriseMeChip pool={pool} />);
    await user.click(screen.getByRole("button"));

    expect(pushMock).toHaveBeenCalledTimes(2);
    const secondPath = pushMock.mock.calls[1][0] as string;
    expect(secondPath).not.toBe(firstPath);
  });
});
