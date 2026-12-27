import { sharePngBlob } from "./exportShareCard";

const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
const originalShareDescriptor = Object.getOwnPropertyDescriptor(navigator, "share");
const originalCanShareDescriptor = Object.getOwnPropertyDescriptor(navigator, "canShare");

function setNavigatorProp(key: "share" | "canShare" | "clipboard", value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  if (originalClipboardDescriptor) Object.defineProperty(navigator, "clipboard", originalClipboardDescriptor);
  else Reflect.deleteProperty(navigator, "clipboard");
  if (originalShareDescriptor) Object.defineProperty(navigator, "share", originalShareDescriptor);
  else Reflect.deleteProperty(navigator, "share");
  if (originalCanShareDescriptor) Object.defineProperty(navigator, "canShare", originalCanShareDescriptor);
  else Reflect.deleteProperty(navigator, "canShare");
  Reflect.deleteProperty(globalThis, "ClipboardItem");
});

describe("sharePngBlob", () => {
  const blob = new Blob(["fake-png"], { type: "image/png" });

  it("calls native file share with image-only payload when supported", async () => {
    const share = vi.fn((_data: ShareData) => Promise.resolve());
    setNavigatorProp("share", share);
    setNavigatorProp("canShare", vi.fn(() => true));
    const clipWrite = vi.fn();
    setNavigatorProp("clipboard", { write: clipWrite });

    const result = await sharePngBlob(blob, "card.png");
    expect(result).toBe("shared");
    expect(share).toHaveBeenCalledTimes(1);
    const payload = share.mock.calls[0][0];
    expect(Object.keys(payload)).toEqual(["files"]);
    expect(payload.files?.[0]).toBeInstanceOf(File);
    expect(payload.files?.[0].type).toBe("image/png");
    expect(payload.files?.[0].name).toBe("card.png");
    expect(clipWrite).not.toHaveBeenCalled();
  });

  it("returns cancelled without clipboard or download fallback when user dismisses share", async () => {
    const share = vi.fn(() => Promise.reject(new DOMException("cancelled by user", "AbortError")));
    setNavigatorProp("share", share);
    setNavigatorProp("canShare", vi.fn(() => true));
    const clipWrite = vi.fn();
    setNavigatorProp("clipboard", { write: clipWrite });

    expect(await sharePngBlob(blob, "card.png")).toBe("cancelled");
    expect(clipWrite).not.toHaveBeenCalled();
  });

  it("copies PNG to clipboard when native file share is unavailable (desktop flow)", async () => {
    setNavigatorProp("share", undefined);
    setNavigatorProp("canShare", undefined);
    const clipWrite = vi.fn(() => Promise.resolve());
    setNavigatorProp("clipboard", { write: clipWrite });
    class ClipboardItemMock {
      constructor(public data: Record<string, Blob>) {}
    }
    vi.stubGlobal("ClipboardItem", ClipboardItemMock);

    expect(await sharePngBlob(blob, "card.png")).toBe("copied");
    expect(clipWrite).toHaveBeenCalledTimes(1);
  });

  it("falls back to file download when neither share nor clipboard works", async () => {
    setNavigatorProp("share", undefined);
    setNavigatorProp("canShare", undefined);
    const clipWrite = vi.fn(() => Promise.reject(new Error("denied")));
    setNavigatorProp("clipboard", { write: clipWrite });
    class ClipboardItemMock {
      constructor(public data: Record<string, Blob>) {}
    }
    vi.stubGlobal("ClipboardItem", ClipboardItemMock);
    URL.createObjectURL = vi.fn(() => "blob:mock-url");
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    expect(await sharePngBlob(blob, "card.png")).toBe("downloaded");
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});
