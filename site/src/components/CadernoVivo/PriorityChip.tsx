import React from "react";
import type { TaskPriority } from "../../types";

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; symbol: string; className: string }
> = {
  baixa: { label: "Baixa", symbol: "○", className: "cv-chip cv-chip-baixa" },
  media: { label: "Média", symbol: "◇", className: "cv-chip cv-chip-media" },
  alta: { label: "Alta", symbol: "△", className: "cv-chip cv-chip-alta" },
  urgente: { label: "Urgente", symbol: "✦", className: "cv-chip cv-chip-urgente" },
};

interface PriorityChipProps {
  priority: TaskPriority;
}

export const PriorityChip: React.FC<PriorityChipProps> = ({ priority }) => {
  const meta = PRIORITY_META[priority];
  return (
    <span className={meta.className} aria-label={`Prioridade ${meta.label}`}>
      <span aria-hidden="true">{meta.symbol}</span>
      <span>{meta.label}</span>
    </span>
  );
};

export default PriorityChip;
