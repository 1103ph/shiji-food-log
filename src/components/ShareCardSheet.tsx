import { useLiveQuery } from "dexie-react-hooks";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { repository } from "../data/repository";
import { addDays, todayKey } from "../domain/date";
import { summarizeEntriesByDate } from "../domain/history";
import { buildShareCardModel, buildShareCardSvg, type ShareRangeDays } from "../domain/shareCard";
import { Modal } from "./Modal";
import { downloadShareCardPng } from "./exportShareCard";

interface ShareCardSheetProps {
  onClose: () => void;
}

const rangeOptions: Array<{ value: ShareRangeDays; label: string }> = [
  { value: 7, label: "近 7 天" },
  { value: 14, label: "近 14 天" },
  { value: 30, label: "近 30 天" },
];

export function ShareCardSheet({ onClose }: ShareCardSheetProps) {
  const entries = useLiveQuery(() => repository.getAllEntries(), []);
  const weightRecords = useLiveQuery(() => repository.getWeightRecords(), []);
  const [range, setRange] = useState<ShareRangeDays>(7);
  const [diet, setDiet] = useState(true);
  const [weight, setWeight] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState("");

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

  const canSave = (diet || weight) && !exporting;

  const handleSave = async () => {
    if (!canSave) return;
    setExporting(true);
    setStatus("");
    try {
      await downloadShareCardPng(svgMarkup, startDate, todayKey());
      setStatus("已生成 1080 × 1350 PNG 图片");
    } catch {
      setStatus("图片生成失败，请重试");
    } finally {
      setExporting(false);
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
            <p className="share-status" role="status">
              {status}
            </p>
          ) : null}
          <button
            className="primary-button share-save-button"
            type="button"
            disabled={!canSave}
            onClick={handleSave}
          >
            <Download size={18} />
            {exporting ? "正在生成…" : "保存图片"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
