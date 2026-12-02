import { Check } from 'lucide-react'

interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
}

export function Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
}: CheckboxProps) {
  return (
    <label
      className={`inline-flex items-center gap-1.5 text-sm text-(--color-text-primary) select-none ${
        disabled ? 'opacity-50' : 'cursor-pointer'
      }`}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className={`flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors ${
          checked
            ? 'border-(--color-primary) bg-(--color-primary)'
            : 'border-(--color-border) bg-(--color-surface)'
        }`}
      >
        {checked && <Check className="size-3 text-white" strokeWidth={3} />}
      </span>
      {label != null ? label : null}
    </label>
  )
}
