import { useLiveQuery } from "dexie-react-hooks";
import { Download, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { repository } from "../data/repository";
import { addDays, todayKey } from "../domain/date";
import { summarizeEntriesByDate } from "../domain/history";
import { buildShareCardModel, buildShareCardSvg, type ShareRangeDays } from "../domain/shareCard";
import { Modal } from "./Modal";
import {
  blobToDataUrl,
  buildShareCardFilename,
  downloadShareCardPng,
  sharePngBlob,
  svgToPngBlob,
  type ShareOutcome,
} from "./exportShareCard";

interface ShareCardSheetProps {
  onClose: () => void;
}

const rangeOptions: Array<{ value: ShareRangeDays; label: string }> = [
  { value: 7, label: "近 7 天" },
  { value: 14, label: "近 14 天" },
  { value: 30, label: "近 30 天" },
];

function outcomeMessage(outcome: ShareOutcome): string {
  switch (outcome) {
    case "shared":
      return "已唤起系统分享，可直接选择微信等应用发送";
    case "copied":
      return "图片已复制，去微信聊天框按 Ctrl+V 粘贴即可发送";
    case "manual":
      return "自动复制未成功：请在下方图片上右键选择「复制图片」，再到微信按 Ctrl+V 发送";
    case "cancelled":
      return "";
  }
}

export function ShareCardSheet({ onClose }: ShareCardSheetProps) {
  const entries = useLiveQuery(() => repository.getAllEntries(), []);
  const weightRecords = useLiveQuery(() => repository.getWeightRecords(), []);
  const [range, setRange] = useState<ShareRangeDays>(7);
  const [diet, setDiet] = useState(true);
  const [weight, setWeight] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [outcome, setOutcome] = useState<ShareOutcome | null>(null);
  const [manualImageUrl, setManualImageUrl] = useState("");

  const summaries = useMemo(() => summarizeEntriesByDate(entries ?? []), [entries]);
  const startDate = useMemo(() => addDays(todayKey(), -(range - 1)), [range]);

  const svgMarkup = useMemo(() => {
    const model = buildShareCardModel({
      summaries,
      weightRecords: weightRecords ?? [],
      startDate,
      endDate: todayKey(),
      selection: { diet, weight },
    });
    return buildShareCardSvg(model);
  }, [summaries, weightRecords, startDate, diet, weight]);

  // 改了范围或勾选内容后，上一次的分享结果（例如「已复制」）就不再对应当前卡片
  useEffect(() => {
    setStatus("");
    setOutcome(null);
    setManualImageUrl("");
  }, [range, diet, weight]);

  const canUse = (diet || weight) && !busy;

  const handleShare = async () => {
    if (!canUse) return;
    setBusy(true);
    setStatus("");
    setOutcome(null);
    setManualImageUrl("");
    try {
      const blob = await svgToPngBlob(svgMarkup);
      const result = await sharePngBlob(blob, buildShareCardFilename(startDate, todayKey()));
      if (result === "manual") {
        setManualImageUrl(await blobToDataUrl(blob));
      }
      setOutcome(result);
      setStatus(outcomeMessage(result));
    } catch {
      setStatus("图片生成失败，请重试");
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!canUse) return;
    setBusy(true);
    setStatus("");
    setOutcome(null);
    setManualImageUrl("");
    try {
      await downloadShareCardPng(svgMarkup, startDate, todayKey());
      setStatus("已保存 1080 × 1350 PNG 图片");
    } catch {
      setStatus("图片生成失败，请重试");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="分享卡片" onClose={onClose}>
      <div className="share-sheet">
        <div
          className="share-sheet__preview"
          aria-label="分享卡片预览"
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />

        <div className="share-sheet__field">
          <div className="segmented share-segmented" role="group" aria-label="分享时间范围">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={range === option.value ? "is-selected" : ""}
                aria-pressed={range === option.value}
                onClick={() => setRange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="share-checks" role="group" aria-label="分享内容">
          <label className={`share-check${diet ? " is-checked" : ""}`}>
            <input
              type="checkbox"
              checked={diet}
              onChange={(event) => setDiet(event.target.checked)}
            />
            <span>饮食</span>
          </label>
          <label className={`share-check${weight ? " is-checked" : ""}`}>
            <input
              type="checkbox"
              checked={weight}
              onChange={(event) => setWeight(event.target.checked)}
            />
            <span>体重</span>
          </label>
        </div>

        <div className="share-sheet__footer">
          {status ? (
            <p className={`share-status${status.includes("Ctrl+V") ? " share-status--hint" : ""}`} role="status">
              {status}
            </p>
          ) : null}
          {outcome === "copied" ? (
            <a className="share-open-wechat" href="weixin://">
              <MessageCircle size={16} />
              打开微信，按 Ctrl+V 粘贴发送
            </a>
          ) : null}
          {outcome === "manual" && manualImageUrl ? (
            <div className="share-manual-copy">
              <img src={manualImageUrl} alt="分享卡片图片，可右键复制" />
              <span>在图片上右键 → 复制图片</span>
            </div>
          ) : null}
          <button
            className="primary-button share-save-button"
            type="button"
            disabled={!canUse}
            onClick={handleShare}
          >
            <Share2 size={18} />
            {busy ? "正在生成…" : outcome === "copied" ? "重新复制图片" : "分享图片"}
          </button>
          <button
            className="share-download-link"
            type="button"
            disabled={!canUse}
            onClick={handleSave}
          >
            <Download size={14} />
            仅保存到设备
          </button>
        </div>
      </div>
    </Modal>
  );
}