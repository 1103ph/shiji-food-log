import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GoalForm } from "./GoalForm";

describe("GoalForm", () => {
  it("recalculates calories and allows a manual override", async () => {
    const user = userEvent.setup();
    render(<GoalForm submitLabel="保存" onSubmit={() => undefined} />);

    await user.type(screen.getByLabelText("蛋白质 g"), "150");
    await user.type(screen.getByLabelText("碳水 g"), "200");
    await user.type(screen.getByLabelText("脂肪 g"), "60");

    expect(screen.getByText("1940")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "手动" }));
    const manualInput = screen.getByLabelText("手动热量 kcal");
    await user.clear(manualInput);
    await user.type(manualInput, "2100");

    expect(screen.getByText("2100")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /恢复自动/ }));
    expect(screen.getByText("1940")).toBeInTheDocument();
  });
});