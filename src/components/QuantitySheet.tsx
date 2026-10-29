import { useState } from "react";
import { formatNutrient } from "../domain/nutrition";
import type { DailyEntry } from "../domain/types";
import { Modal } from "./Modal";

interface QuantitySheetProps {
  entry: DailyEntry;
  onClose: () => void;
  onSave: (quantity: number) => void | Promise<void>;
}

const presets = [0.5, 1, 1.5, 2];

export function QuantitySheet({ entry, onClose, onSave }: QuantitySheetProps) {
  const [custom, setCustom] = useState(formatNutrient(entry.quantity, 2));
  const [error, setError] = useState("");

  const save = async (quantity: number) => {
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 99) {
      setError("请输入 0.01 到 99 之间的份数");
      return;
    }
    setError("");
    await onSave(quantity);
  };

  return (
    <Modal title="调整份数" onClose={onClose}>
      <div className="quantity-sheet">
        <div className="quantity-sheet__food">
          <strong>{entry.snapshot.foodName}</strong>
          <span>每 1 {entry.snapshot.unit} · {formatNutrient(entry.snapshot.calories, 0)} kcal</span>
        </div>
        <div className="quantity-presets">
          {presets.map((quantity) => (
            <button
              key={quantity}
              className={entry.quantity === quantity ? "is-selected" : ""}
              type="button"
              onClick={() => save(quantity)}
            >
              {formatNutrient(quantity, 2)} 份
            </button>
          ))}
        </div>
        <div className="quantity-custom">
          <label className="field">
            <span>自定义份数</span>
            <input
              aria-label="自定义份数"
              inputMode="decimal"
              min="0.01"
              max="99"
              step="0.05"
              type="number"
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
            />
          </label>
          <button className="primary-button" type="button" onClick={() => save(Number(custom))}>应用份数</button>
        </div>
        {error ? <p className="form-error">{error}</p> : null}
      </div>
    </Modal>
  );
}