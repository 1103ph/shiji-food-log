import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "../app/AppProvider";
import { repository } from "../data/repository";
import { FoodsPage } from "./FoodsPage";

beforeEach(async () => {
  await repository.clearAllData();
});

afterEach(async () => {
  await repository.clearAllData();
});

describe("FoodsPage", () => {
  it("creates a custom food and shows it in the list", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AppProvider>
          <FoodsPage />
        </AppProvider>
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole("button", { name: "新建食物" }));
    await user.type(screen.getByLabelText("食物名称"), "燕麦");
    await user.clear(screen.getByLabelText("份量单位"));
    await user.type(screen.getByLabelText("份量单位"), "份");
    await user.type(screen.getByLabelText("蛋白质 g"), "10");
    await user.type(screen.getByLabelText("碳水 g"), "35");
    await user.type(screen.getByLabelText("脂肪 g"), "6");
    await user.click(screen.getByRole("button", { name: "保存食物" }));

    await waitFor(async () => expect(await repository.getFoods()).toHaveLength(1));
    expect(await screen.findByRole("heading", { name: "燕麦" })).toBeInTheDocument();
    expect(screen.getByText("234 kcal")).toBeInTheDocument();
  });
});