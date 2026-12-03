import * as SliderPrimitive from '@radix-ui/react-slider'
import { useState } from 'react'

export interface SliderProps {
  value: number | [number, number]
  min: number
  max: number
  step?: number
  onChangeCommitted: (value: number | [number, number]) => void
  valueLabelDisplay?: 'auto' | 'off'
  disabled?: boolean
  className?: string
}

export function Slider({
  value,
  min,
  max,
  step,
  onChangeCommitted,
  valueLabelDisplay = 'auto',
  disabled = false,
  className = '',
}: SliderProps) {
  // Local state lets the thumb track the drag; resync on external changes.
  const [values, setValues] = useState<number[]>(() =>
    Array.isArray(value) ? [...value] : [value],
  )
  const [prevValue, setPrevValue] = useState(value)
  if (prevValue !== value) {
    setPrevValue(value)
    setValues(Array.isArray(value) ? [...value] : [value])
  }

  return (
    <SliderPrimitive.Root
      value={values}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={setValues}
      onValueCommit={(v) =>
        onChangeCommitted(
          Array.isArray(value) ? (v as [number, number]) : v[0]!,
        )
      }
      className={`group relative flex h-5 w-full touch-none select-none items-center ${className}`}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-(--color-bg-hover)">
        <SliderPrimitive.Range className="absolute h-full bg-(--color-primary)" />
      </SliderPrimitive.Track>
      {values.map((v, index) => (
        <SliderPrimitive.Thumb
          key={index}
          className="relative block size-3 rounded-full bg-(--color-primary) shadow outline-none transition-transform focus-visible:ring-2 focus-visible:ring-(--color-icon-warn) focus-visible:ring-offset-1 group-active:scale-125"
        >
          {valueLabelDisplay === 'auto' && (
            <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded-sm bg-(--color-text-primary) px-1.5 py-0.5 text-[0.625rem] text-(--color-surface) opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              {v}
            </span>
          )}
        </SliderPrimitive.Thumb>
      ))}
    </SliderPrimitive.Root>
  )
}
