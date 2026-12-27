import { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from "../domain/shareCard";

export type ShareOutcome = "shared" | "copied" | "cancelled" | "manual";

interface NavigatorWithUserAgentData extends Navigator {
  userAgentData?: { mobile?: boolean };
}

/**
 * 手机（Android / iOS）走系统分享面板可以直接选微信；
 * 电脑端 Edge/Chrome 虽然也暴露 navigator.share，但 Windows 分享面板对微信支持不稳定，
 * 且系统面板关闭后再写剪贴板会丢失用户手势而失败，因此电脑端直接走「复制图片」。
 */
export function prefersNativeShare(): boolean {
  const uaData = (navigator as NavigatorWithUserAgentData).userAgentData;
  if (uaData && typeof uaData.mobile === "boolean") return uaData.mobile;
  const ua = navigator.userAgent ?? "";
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  // iPadOS 13+ 默认使用桌面版 UA（Macintosh），以触控点数区分
  return /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
}

export function svgToPngBlob(svgMarkup: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const image = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(url);
    };

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = SHARE_CARD_WIDTH;
        canvas.height = SHARE_CARD_HEIGHT;
        const context = canvas.getContext("2d");
        if (!context) {
          cleanup();
          reject(new Error("当前浏览器不支持 Canvas 绘图"));
          return;
        }
        context.fillStyle = "#0B1711";
        context.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);
        context.drawImage(image, 0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);
        canvas.toBlob((blob) => {
          cleanup();
          if (blob) resolve(blob);
          else reject(new Error("PNG 图片编码失败"));
        }, "image/png");
      } catch (error) {
        cleanup();
        reject(error instanceof Error ? error : new Error("图片生成失败"));
      }
    };

    image.onerror = () => {
      cleanup();
      reject(new Error("卡片绘制加载失败"));
    };

    image.src = url;
  });
}

export async function downloadShareCardBlob(blob: Blob, filename: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadShareCardPng(
  svgMarkup: string,
  startDate: string,
  endDate: string,
): Promise<void> {
  const blob = await svgToPngBlob(svgMarkup);
  await downloadShareCardBlob(blob, buildShareCardFilename(startDate, endDate));
}

export function buildShareCardFilename(startDate: string, endDate: string): string {
  return `食记-分享卡片-${startDate}_${endDate}.png`;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(blob);
  });
}

/** 写剪贴板：优先直接写 PNG Blob，个别浏览器需传 Promise<Blob> 再试一次。 */
async function copyPngToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof ClipboardItem === "undefined" ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== "function"
  ) {
    return false;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": Promise.resolve(blob) }),
      ]);
      return true;
    } catch {
      return false;
    }
  }
}

export interface SharePngOptions {
  /** 覆盖环境判断：true 走系统分享面板，false 直接复制图片。测试用。 */
  preferNativeShare?: boolean;
}

/** 仅用于分支测试或直接传入已生成的 PNG Blob。 */
export async function sharePngBlob(
  blob: Blob,
  filename: string,
  options: SharePngOptions = {},
): Promise<ShareOutcome> {
  const preferNative = options.preferNativeShare ?? prefersNativeShare();

  // 1. 手机等支持文件级系统分享的环境：直接唤起分享面板选微信，不写入相册
  if (
    preferNative &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  ) {
    const file = new File([blob], filename, { type: "image/png" });
    const payload: ShareData = { files: [file] };
    let canShareFiles = false;
    try {
      canShareFiles = navigator.canShare(payload);
    } catch {
      canShareFiles = false;
    }
    if (canShareFiles) {
      try {
        await navigator.share(payload);
        return "shared";
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return "cancelled";
        }
        if (error instanceof Error && error.name === "AbortError") {
          return "cancelled";
        }
        // 非主动取消（如系统分享面板不可用）则继续走剪贴板兜底
      }
    }
  }

  // 2. 电脑端：在点击手势内直接把图片写入剪贴板，去微信按 Ctrl+V 即可发送
  if (await copyPngToClipboard(blob)) {
    return "copied";
  }

  // 3. 剪贴板不可用：交给界面提示「右键复制图片」，不再静默下载文件
  return "manual";
}

export async function shareShareCardPng(
  svgMarkup: string,
  startDate: string,
  endDate: string,
): Promise<ShareOutcome> {
  const blob = await svgToPngBlob(svgMarkup);
  return sharePngBlob(blob, buildShareCardFilename(startDate, endDate));
}