import { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from "../domain/shareCard";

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

export async function downloadShareCardPng(
  svgMarkup: string,
  startDate: string,
  endDate: string,
): Promise<void> {
  const blob = await svgToPngBlob(svgMarkup);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `食记-分享卡片-${startDate}_${endDate}.png`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
