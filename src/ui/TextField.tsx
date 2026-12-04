import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: boolean
  helperText?: string
  startIcon?: ReactNode
  ref?: Ref<HTMLInputElement>
}

export function TextField({
  label,
  error = false,
  helperText,
  startIcon,
  className = '',
  placeholder,
  ref,
  ...props
}: TextFieldProps) {
  const hasLabel = label != null && label !== ''

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="relative">
        {startIcon && (
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--color-text-secondary) [&_svg]:size-4">
            {startIcon}
          </span>
        )}
        <input
          ref={ref}
          className={`peer w-full rounded-md border bg-(--color-surface) py-2.5 text-sm text-(--color-text-primary) transition-colors outline-none placeholder:text-(--color-text-disabled) focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 disabled:opacity-50 ${
            error
              ? 'border-(--color-icon-error)'
              : 'border-(--color-border) hover:border-(--color-text-secondary)'
          } ${hasLabel ? 'px-3.5' : 'px-3'} ${startIcon ? 'pl-9' : ''}`}
          placeholder={hasLabel ? (placeholder ?? ' ') : placeholder}
          {...props}
        />
        {hasLabel && (
          <label
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 rounded bg-(--color-surface) px-1 text-sm transition-all peer-focus:top-0 peer-focus:text-xs peer-not-placeholder-shown:top-0 peer-not-placeholder-shown:text-xs ${
              error
                ? 'text-(--color-icon-error) peer-focus:text-(--color-icon-error)'
                : 'text-(--color-text-secondary) peer-focus:text-(--color-primary)'
            } ${startIcon ? 'left-9' : 'left-3'}`}
          >
            {label}
            {props.required && (
              <span className="text-(--color-icon-error)"> *</span>
            )}
          </label>
        )}
      </div>
      {helperText && (
        <p
          className={`text-xs ${
            error
              ? 'text-(--color-icon-error)'
              : 'text-(--color-text-secondary)'
          }`}
        >
          {helperText}
        </p>
      )}
    </div>
  )
}
