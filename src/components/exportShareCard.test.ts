import { prefersNativeShare, sharePngBlob } from "./exportShareCard";

const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
const originalShareDescriptor = Object.getOwnPropertyDescriptor(navigator, "share");
const originalCanShareDescriptor = Object.getOwnPropertyDescriptor(navigator, "canShare");
const originalUaDataDescriptor = Object.getOwnPropertyDescriptor(navigator, "userAgentData");

function setNavigatorProp(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
}

function restoreProp(key: string, descriptor: PropertyDescriptor | undefined) {
  if (descriptor) Object.defineProperty(navigator, key, descriptor);
  else Reflect.deleteProperty(navigator, key);
}

class ClipboardItemMock {
  constructor(public data: Record<string, Blob | Promise<Blob>>) {}
}

afterEach(() => {
  vi.restoreAllMocks();
  restoreProp("clipboard", originalClipboardDescriptor);
  restoreProp("share", originalShareDescriptor);
  restoreProp("canShare", originalCanShareDescriptor);
  restoreProp("userAgentData", originalUaDataDescriptor);
  Reflect.deleteProperty(globalThis, "ClipboardItem");
});

describe("prefersNativeShare", () => {
  it("uses the mobile flag from userAgentData when available", () => {
    setNavigatorProp("userAgentData", { mobile: false, platform: "Windows" });
    expect(prefersNativeShare()).toBe(false);
    setNavigatorProp("userAgentData", { mobile: true, platform: "Android" });
    expect(prefersNativeShare()).toBe(true);
  });
});

describe("sharePngBlob", () => {
  const blob = new Blob(["fake-png"], { type: "image/png" });

  it("calls native file share with image-only payload on mobile share environments", async () => {
    const share = vi.fn((_data: ShareData) => Promise.resolve());
    setNavigatorProp("share", share);
    setNavigatorProp("canShare", vi.fn(() => true));
    const clipWrite = vi.fn();
    setNavigatorProp("clipboard", { write: clipWrite });

    const result = await sharePngBlob(blob, "card.png", { preferNativeShare: true });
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

    expect(await sharePngBlob(blob, "card.png", { preferNativeShare: true })).toBe("cancelled");
    expect(clipWrite).not.toHaveBeenCalled();
  });

  it("desktop goes straight to clipboard without calling the unreliable Windows share panel", async () => {
    const share = vi.fn(() => Promise.resolve());
    setNavigatorProp("share", share);
    setNavigatorProp("canShare", vi.fn(() => true));
    const clipWrite = vi.fn((_items: Array<{ data: Record<string, Blob | Promise<Blob>> }>) => Promise.resolve());
    setNavigatorProp("clipboard", { write: clipWrite });
    vi.stubGlobal("ClipboardItem", ClipboardItemMock);

    expect(await sharePngBlob(blob, "card.png", { preferNativeShare: false })).toBe("copied");
    expect(share).not.toHaveBeenCalled();
    expect(clipWrite).toHaveBeenCalledTimes(1);
    expect(clipWrite.mock.calls[0][0][0].data["image/png"]).toBe(blob);
  });

  it("falls back to clipboard when native share fails for a non-cancel reason", async () => {
    const share = vi.fn(() => Promise.reject(new Error("share panel unavailable")));
    setNavigatorProp("share", share);
    setNavigatorProp("canShare", vi.fn(() => true));
    const clipWrite = vi.fn(() => Promise.resolve());
    setNavigatorProp("clipboard", { write: clipWrite });
    vi.stubGlobal("ClipboardItem", ClipboardItemMock);

    expect(await sharePngBlob(blob, "card.png", { preferNativeShare: true })).toBe("copied");
    expect(clipWrite).toHaveBeenCalledTimes(1);
  });

  it("retries clipboard with a Promise<Blob> item when the first write is rejected", async () => {
    const clipWrite = vi
      .fn((_items: Array<{ data: Record<string, Blob | Promise<Blob>> }>) => Promise.resolve())
      .mockRejectedValueOnce(new Error("first attempt failed"))
      .mockResolvedValue(undefined);
    setNavigatorProp("clipboard", { write: clipWrite });
    vi.stubGlobal("ClipboardItem", ClipboardItemMock);

    expect(await sharePngBlob(blob, "card.png", { preferNativeShare: false })).toBe("copied");
    expect(clipWrite).toHaveBeenCalledTimes(2);
    expect(clipWrite.mock.calls[1][0][0].data["image/png"]).toBeInstanceOf(Promise);
  });

  it("returns manual when clipboard is unavailable instead of silently downloading a file", async () => {
    setNavigatorProp("share", undefined);
    setNavigatorProp("canShare", undefined);
    setNavigatorProp("clipboard", undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    expect(await sharePngBlob(blob, "card.png", { preferNativeShare: false })).toBe("manual");
    expect(clickSpy).not.toHaveBeenCalled();
  });
});