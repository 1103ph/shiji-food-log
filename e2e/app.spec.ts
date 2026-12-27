import { expect, test, type Page } from "@playwright/test";

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function onboardAndSeedShareData(page: Page) {
  await page.goto("/");
  await page.getByLabel("昵称").fill("测试昵称不应上卡片");
  await page.getByRole("button", { name: "下一步：设置目标" }).click();
  await page.getByLabel("蛋白质 g").fill("150");
  await page.getByLabel("碳水 g").fill("200");
  await page.getByLabel("脂肪 g").fill("60");
  await page.getByRole("button", { name: "开始记录" }).click();
  await expect(page.getByRole("heading", { name: "今天", exact: true })).toBeVisible();

  // 向本地 IndexedDB 写入示例的 7 天数据（完全在浏览器本地完成）
  await page.evaluate(async () => {
    const weights = [73.1, 73.2, 72.9, 72.8, 72.9, 72.6, 72.5];
    const calories = [1920, 1980, 1930, 1940, 1960, 1900, 1950];
    const now = new Date();
    const keys: string[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      keys.push(key);
    }

    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("food-log");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["weights", "entries"], "readwrite");
        keys.forEach((date, i) => {
          tx.objectStore("weights").put({ date, weightKg: weights[i], createdAt: date, updatedAt: date });
          tx.objectStore("entries").put({
            id: `seed-${date}`,
            date,
            meal: "lunch",
            foodId: `seed-food-${date}`,
            quantity: 1,
            snapshot: {
              foodName: "私密示例食物",
              unit: "份",
              protein: 150,
              carbs: 200,
              fat: 60,
              calories: calories[i],
            },
            createdAt: date,
            updatedAt: date,
          });
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  });

  await page.reload();
  await page.getByRole("link", { name: "历史" }).click();
  await page.getByRole("button", { name: "分享卡片" }).click();
  const dialog = page.getByRole("dialog", { name: "分享卡片" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("records a meal with a chosen quantity, persists it and shows history", async ({ page }) => {
  page.on("pageerror", (error) => console.log("PAGE_ERROR:", error.message));
  page.on("console", (message) => {
    if (message.type() === "error") console.log("CONSOLE_ERROR:", message.text());
  });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "先建立你的饮食档案" })).toBeVisible();
  await page.getByLabel("昵称").fill("小庞");
  await page.getByRole("button", { name: "下一步：设置目标" }).click();
  await expect(page.getByRole("heading", { name: "设置每日宏量目标" })).toBeVisible();
  await page.getByLabel("蛋白质 g").fill("150");
  await page.getByLabel("碳水 g").fill("200");
  await page.getByLabel("脂肪 g").fill("60");
  await page.getByRole("button", { name: "开始记录" }).click();

  await expect(page.getByRole("heading", { name: "今天", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "记录体重" }).click();
  await expect(page.getByRole("dialog", { name: "记录体重" })).toBeVisible();
  await page.getByLabel("体重 kg").fill("72.5");
  await page.getByRole("button", { name: "保存体重" }).click();
  await expect(page.getByRole("region", { name: "体重记录" })).toContainText("72.5");
  await page.getByRole("link", { name: "食物" }).click();
  await expect(page.getByRole("heading", { name: "食物", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "新建食物", exact: true }).first().click();
  await page.getByLabel("食物名称").fill("鸡胸肉");
  await page.getByLabel("份量单位").fill("100g");
  await page.getByLabel("蛋白质 g").fill("31");
  await page.getByLabel("脂肪 g").fill("3.6");
  await page.getByRole("button", { name: "保存食物" }).click();
  await expect(page.getByRole("heading", { name: "鸡胸肉" })).toBeVisible();

  await page.getByRole("link", { name: "我的" }).click();
  await page.getByRole("button", { name: "添加坚持事件" }).click();
  await page.getByLabel("事件名称").fill("健身");
  const start = new Date();
  start.setDate(start.getDate() - 29);
  await page.getByLabel("开始日期").fill(localDateKey(start));
  await page.getByRole("button", { name: "保存事件" }).click();

  await page.getByRole("link", { name: "今日" }).click();
  await expect(page.getByRole("button", { name: "编辑坚持事件健身" })).toContainText("30");

  await page.getByRole("button", { name: "添加早餐食物" }).click();
  await page.getByLabel("设置鸡胸肉份数").fill("0.5");
  await page.getByRole("checkbox", { name: "添加鸡胸肉" }).click();
  await page.getByRole("button", { name: "关闭" }).click();

  await expect(page.getByText("剩余 1862 kcal")).toBeVisible();
  await page.getByRole("button", { name: "修改鸡胸肉份数" }).click();
  await page.getByRole("button", { name: "1.5 份" }).click();
  await expect(page.getByText("剩余 1705 kcal")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "今天", exact: true })).toBeVisible();
  await expect(page.getByText("鸡胸肉")).toBeVisible();
  await expect(page.getByRole("button", { name: "修改鸡胸肉份数" })).toHaveText(/1\.5/);
  await expect(page.getByRole("region", { name: "体重记录" })).toContainText("72.5");

  await page.screenshot({ path: "test-results/today-page.png", fullPage: true });

  await page.getByRole("link", { name: "历史" }).click();
  await expect(page.getByRole("heading", { name: "历史", exact: true })).toBeVisible();
  await expect(page.getByText("营养趋势")).toBeVisible();
  await expect(page.getByText("1 天")).toBeVisible();
  await expect(page.getByRole("heading", { name: "体重变化" })).toBeVisible();
  await expect(page.getByText("体重趋势 · 近 7 天")).toBeVisible();
  await page.screenshot({ path: "test-results/history-page.png", fullPage: true });
});

test("exports 1080x1350 share card PNGs for all three content selections", async ({ page }) => {
  // 模拟手机环境：userAgentData.mobile = true，并拦截 navigator.share 以验证直接转发链路
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgentData", {
      value: { mobile: true, platform: "Android" },
      configurable: true,
    });
    (window as unknown as { __shareCalls: Array<{ name: string; size: number; type: string }> }).__shareCalls = [];
    Object.defineProperty(navigator, "canShare", {
      value: (data?: ShareData) => Boolean(data?.files?.length),
      configurable: true,
    });
    Object.defineProperty(navigator, "share", {
      value: async (data?: ShareData) => {
        const file = data?.files?.[0];
        if (!file) throw new Error("no file in share payload");
        (window as unknown as { __shareCalls: Array<{ name: string; size: number; type: string }> }).__shareCalls.push({
          name: file.name,
          size: file.size,
          type: file.type,
        });
      },
      configurable: true,
    });
  });

  const dialog = await onboardAndSeedShareData(page);

  const preview = dialog.locator(".share-sheet__preview");
  await expect(preview).toContainText("1,940");
  await expect(preview).not.toContainText("测试昵称不应上卡片");
  await expect(preview).not.toContainText("私密示例食物");

  // 1. 验证「分享图片」直接走系统分享接口，不产生下载文件
  await dialog.getByRole("button", { name: "分享图片" }).click();
  await expect(dialog.getByRole("status")).toContainText("已唤起系统分享");
  const shareCalls = await page.evaluate(
    () => (window as unknown as { __shareCalls: Array<{ name: string; size: number; type: string }> }).__shareCalls,
  );
  expect(shareCalls).toHaveLength(1);
  expect(shareCalls[0].type).toBe("image/png");
  expect(shareCalls[0].name).toContain("食记-分享卡片");
  expect(shareCalls[0].size).toBeGreaterThan(10_000);

  const savePng = async (filename: string) => {
    const downloadPromise = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "仅保存到设备" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain("食记-分享卡片");
    await download.saveAs(filename);
    const buffer = await (await import("node:fs/promises")).readFile(filename);
    // PNG 文件头校验 + IHDR 宽高 1080x1350
    expect(buffer.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(buffer.readUInt32BE(16)).toBe(1080);
    expect(buffer.readUInt32BE(20)).toBe(1350);
  };

  await savePng("test-results/share-both.png");
  await page.screenshot({ path: "test-results/share-sheet-both.png" });

  await dialog.getByRole("checkbox", { name: "体重" }).click();
  await expect(preview).not.toContainText("当前体重");
  await savePng("test-results/share-only-diet.png");

  await dialog.getByRole("checkbox", { name: "饮食" }).click();
  await expect(dialog.getByRole("button", { name: "分享图片" })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "仅保存到设备" })).toBeDisabled();

  await dialog.getByRole("checkbox", { name: "体重" }).click();
  await expect(dialog.getByRole("button", { name: "分享图片" })).toBeEnabled();
  await expect(preview).not.toContainText("日均摄入");
  await savePng("test-results/share-only-weight.png");
});

test("desktop copies the share card image to clipboard and offers open-wechat shortcut", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const dialog = await onboardAndSeedShareData(page);

  const downloads: string[] = [];
  page.on("download", (download) => downloads.push(download.suggestedFilename()));

  await dialog.getByRole("button", { name: "分享图片" }).click();
  await expect(dialog.getByRole("status")).toContainText("图片已复制");
  const openWechat = dialog.getByRole("link", { name: /打开微信/ });
  await expect(openWechat).toHaveAttribute("href", "weixin://");
  await expect(dialog.getByRole("button", { name: "重新复制图片" })).toBeEnabled();

  const clipboardImage = await page.evaluate(async () => {
    const items = await navigator.clipboard.read();
    const item = items.find((entry) => entry.types.includes("image/png"));
    if (!item) return null;
    const blob = await item.getType("image/png");
    const head = Array.from(new Uint8Array(await blob.arrayBuffer()).slice(0, 8));
    return { size: blob.size, type: blob.type, head };
  });
  expect(clipboardImage).not.toBeNull();
  expect(clipboardImage!.type).toBe("image/png");
  expect(clipboardImage!.size).toBeGreaterThan(10_000);
  // PNG 文件头
  expect(clipboardImage!.head).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  // 桌面端主按钮不再触发下载
  expect(downloads).toHaveLength(0);

  await page.screenshot({ path: "test-results/share-sheet-desktop.png" });
});