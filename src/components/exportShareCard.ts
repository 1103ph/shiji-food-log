import { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from "../domain/shareCard";

export type ShareOutcome = "shared" | "copied" | "cancelled" | "downloaded";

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
  await downloadShareCardBlob(blob, buildFilename(startDate, endDate));
}

function buildFilename(startDate: string, endDate: string): string {
  return `食记-分享卡片-${startDate}_${endDate}.png`;
}

/** 仅用于分支测试或直接传入已生成的 PNG Blob。 */
export async function sharePngBlob(
  blob: Blob,
  filename: string,
): Promise<ShareOutcome> {
  const file = new File([blob], filename, { type: "image/png" });

  // 1. 手机等支持文件级系统分享的环境：直接唤起分享面板选微信，不写入相册
  if (
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  ) {
    const payload: ShareData = { files: [file] };
    if (navigator.canShare(payload)) {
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
        // 非主动取消（如系统分享面板不可用）则继续走剪贴板/下载兜底
      }
    }
  }

  // 2. 电脑端不支持直接分享文件：复制图片到剪贴板，方便去微信 Ctrl+V
  if (
    typeof ClipboardItem !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === "function"
  ) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return "copied";
    } catch {
      // 剪贴板权限被拒绝时继续走下载兜底
    }
  }

  // 3. 最终兜底：保存 PNG 文件
  await downloadShareCardBlob(blob, filename);
  return "downloaded";
}

export async function shareShareCardPng(
  svgMarkup: string,
  startDate: string,
  endDate: string,
): Promise<ShareOutcome> {
  const blob = await svgToPngBlob(svgMarkup);
  return sharePngBlob(blob, buildFilename(startDate, endDate));
}
