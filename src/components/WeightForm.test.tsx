import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { WeightForm } from "./WeightForm";
import type { WeightRecord } from "../domain/types";

const record: WeightRecord = {
  date: "2026-12-23",
  weightKg: 72.5,
  createdAt: "2026-12-23T00:00:00.000Z",
  updatedAt: "2026-12-23T00:00:00.000Z",
};

describe("WeightForm", () => {
  it("prefills the previous weight and validates the range", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<WeightForm date="2026-12-24" suggestedWeightKg={72.5} submitLabel="保存体重" onSubmit={onSubmit} />);

    const input = screen.getByLabelText("体重 kg");
    expect(input).toHaveValue(72.5);

    await user.clear(input);
    await user.type(input, "10");
    await user.click(screen.getByRole("button", { name: "保存体重" }));
    expect(screen.getByText("请输入 20 到 400 kg 之间的体重")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "73.4");
    await user.click(screen.getByRole("button", { name: "保存体重" }));
    expect(onSubmit).toHaveBeenCalledWith(73.4);
  });

  it("offers deletion for an existing record", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(
      <WeightForm
        date="2026-12-23"
        initial={record}
        submitLabel="保存体重"
        onSubmit={vi.fn()}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByLabelText("体重 kg")).toHaveValue(72.5);
    await user.click(screen.getByRole("button", { name: "删除这条记录" }));
    expect(onDelete).toHaveBeenCalled();
  });
});
