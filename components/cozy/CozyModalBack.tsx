import { ChevronLeft, X } from "lucide-react";

export default function CozyModalBack({ label, onClick, disabled = false, back = false, inline = false }: {
  label: string; onClick: () => void; disabled?: boolean; back?: boolean; inline?: boolean;
}) {
  const Icon = back ? ChevronLeft : X;
  return (
    <button type="button" className="kw-modal-back" aria-label={label} onClick={onClick} disabled={disabled}
      data-kw-inline-back={inline || undefined} autoFocus={!inline}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
