import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { FoodForm } from "./FoodForm";

describe("FoodForm", () => {
  it("calculates food calories and supports a manual override", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<FoodForm submitLabel="保存食物" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("食物名称"), "鸡胸肉");
    await user.clear(screen.getByLabelText("份量单位"));
    await user.type(screen.getByLabelText("份量单位"), "100g");
    await user.type(screen.getByLabelText("蛋白质 g"), "31");
    await user.type(screen.getByLabelText("脂肪 g"), "3.6");

    expect(screen.getByText("156.4")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "手动" }));
    const manual = screen.getByLabelText("手动热量 kcal");
    await user.clear(manual);
    await user.type(manual, "156");
    await user.click(screen.getByRole("button", { name: "保存食物" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "鸡胸肉",
        unit: "100g",
        protein: 31,
        calorieMode: "manual",
        manualCalories: 156,
      }),
    );
  });
});