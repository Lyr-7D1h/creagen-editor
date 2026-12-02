import type { ReactNode, SelectHTMLAttributes } from 'react'

export interface SelectOption<T extends string> {
  value: T
  label: ReactNode
}

interface SelectProps<
  T extends string,
> extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption<T>[]
}

export function Select<T extends string>({
  options,
  className = '',
  ...props
}: SelectProps<T>) {
  return (
    <select
      className={
        className ||
        `w-full cursor-pointer rounded-md border border-(--color-border) bg-(--color-surface) px-2 py-1 text-sm text-(--color-text-primary) transition-colors focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 outline-none`
      }
      {...props}
    >
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  )
}
