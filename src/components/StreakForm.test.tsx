import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { StreakForm } from "./StreakForm";

describe("StreakForm", () => {
  it("submits a custom event name and start date", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<StreakForm submitLabel="保存事件" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("事件名称"), "健身");
    await user.clear(screen.getByLabelText("开始日期"));
    await user.type(screen.getByLabelText("开始日期"), "2026-10-01");
    await user.click(screen.getByRole("button", { name: "保存事件" }));

    expect(onSubmit).toHaveBeenCalledWith("健身", "2026-10-01");
  });
});