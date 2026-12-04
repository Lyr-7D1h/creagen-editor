import {
  HelpCircle,
  RefreshCw,
  RotateCcw,
  Shuffle,
} from 'lucide-react'
import { Checkbox } from '@ui/Checkbox'
import { IconButton } from '@ui/IconButton'
import { Tooltip } from '@ui/Tooltip'
import { Select } from '@ui/Select'
import { Slider } from '@ui/Slider'
import { Stack } from '@ui/Stack'
import { Switch } from '@ui/Switch'
import { TextField } from '@ui/TextField'
import React from 'react'
import { generateHumanReadableName } from '../creagen-editor/generateHumanReadableName'
import type { ParamConfig } from './Params'
import { Params } from './Params'

function StringInput({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [localValue, setLocalValue] = React.useState(value)

  React.useEffect(() => {
    setLocalValue(value)
  }, [value])

  const commit = () => {
    if (localValue === value) return
    onChange(localValue)
  }

  return (
    <TextField
      className="w-full"
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit()
        }
      }}
    />
  )
}

function SeedInput({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [localValue, setLocalValue] = React.useState(value)

  React.useEffect(() => {
    setLocalValue(value)
  }, [value])

  const commit = () => {
    if (localValue === value) return
    onChange(localValue)
  }

  const handleGenerateNew = () => {
    const newSeed = generateHumanReadableName()
    setLocalValue(newSeed)
    onChange(newSeed)
  }

  return (
    <Stack direction="row" spacing={0.5} className="items-center">
      <TextField
        className="w-full"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit()
          }
        }}
        placeholder="Enter seed value"
      />
      <Tooltip content="Generate new seed" side="bottom">
        <IconButton onClick={handleGenerateNew} aria-label="Generate new seed">
          <RefreshCw size={16} />
        </IconButton>
      </Tooltip>
    </Stack>
  )
}

function ColorInput({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [localValue, setLocalValue] = React.useState(value)

  React.useEffect(() => {
    setLocalValue(value)
  }, [value])

  const handleChange = (newValue: string) => {
    if (newValue === localValue) return
    setLocalValue(newValue)
    // Validate hex color format
    if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(newValue)) {
      onChange(newValue)
    }
  }

  return (
    <Stack direction="row" spacing={1} className="items-center">
      <input
        type="color"
        value={
          localValue.length === 7 || localValue.length === 9
            ? localValue.substring(0, 7)
            : localValue
        }
        onChange={(e) => handleChange(e.target.value)}
        className="h-8 w-12.5 cursor-pointer rounded border border-(--color-border) [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-none"
      />
      <TextField
        className="w-full"
        value={localValue}
        onChange={(e) => {
          const val = e.target.value
          setLocalValue(val)
        }}
        onBlur={(e) => handleChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            handleChange((e.target as HTMLInputElement).value)
          }
        }}
        placeholder="#000000"
        style={{ fontFamily: 'monospace' }}
      />
    </Stack>
  )
}

function IntegerInput({
  config,
  value,
  onChange,
}: {
  config: ParamConfig & { type: 'integer' }
  value: number
  onChange: (value: number) => void
}) {
  const [localValue, setLocalValue] = React.useState(String(value))
  const [isValid, setIsValid] = React.useState(true)

  const inputRef = React.useRef<HTMLInputElement>(null)
  const lastCommittedValueRef = React.useRef(value)

  React.useEffect(() => {
    setLocalValue(String(value))
    setIsValid(true)
    lastCommittedValueRef.current = value
  }, [value])

  const min = config.min
  const max = config.max

  // Show slider if min and max are defined
  const showSlider =
    typeof config.min !== 'undefined' && typeof config.max !== 'undefined'

  const handleChange = (inputValue: string) => {
    setLocalValue(inputValue)
    const val = parseInt(inputValue, 10)
    const valid = !isNaN(val) && Params.isValidValue(config, val)
    setIsValid(valid)
  }

  const commit = React.useCallback(
    (rawValue: string) => {
      const val = parseInt(rawValue, 10)
      if (val === value || val === lastCommittedValueRef.current) return
      const valid = !isNaN(val) && Params.isValidValue(config, val)
      setIsValid(valid)
      if (valid) {
        lastCommittedValueRef.current = val
        onChange(val)
      } else {
        setLocalValue(String(value))
      }
    },
    [value, config, onChange],
  )

  // The native `change` event fires when the number input's stepper arrows
  // are clicked, while the field keeps focus (React's `onChange` only sees
  // the `input` event), so commit those updates too.
  React.useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const handleNativeChange = () => commit(input.value)
    input.addEventListener('change', handleNativeChange)
    return () => input.removeEventListener('change', handleNativeChange)
  }, [commit])

  const textField = (
    <TextField
      ref={inputRef}
      type="number"
      value={localValue}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={() => commit(localValue)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(localValue)
        }
      }}
      min={min}
      max={max}
      step={1}
      className="w-full"
      error={!isValid}
      helperText={
        !isValid
          ? `Must be an integer between ${min ?? '-∞'} and ${max ?? '∞'}`
          : undefined
      }
    />
  )

  if (!showSlider) {
    return textField
  }

  return (
    <Stack spacing={0.5} className="w-full">
      {textField}
      <Slider
        value={value}
        onChangeCommitted={(newValue) => {
          if (
            typeof newValue === 'number' &&
            Params.isValidValue(config, newValue)
          ) {
            onChange(newValue)
          }
        }}
        min={min!}
        max={max!}
        step={1}
      />
    </Stack>
  )
}

function FloatInput({
  config,
  value,
  onChange,
}: {
  config: ParamConfig & { type: 'float' }
  value: number
  onChange: (value: number) => void
}) {
  const [localValue, setLocalValue] = React.useState(String(value))
  const [isValid, setIsValid] = React.useState(true)

  const inputRef = React.useRef<HTMLInputElement>(null)
  const lastCommittedValueRef = React.useRef(value)

  React.useEffect(() => {
    setLocalValue(String(value))
    setIsValid(true)
    lastCommittedValueRef.current = value
  }, [value])

  const min = config.min
  const max = config.max
  const step = config.step

  // Show slider if min and max are defined (step is always defined after transform)
  const showSlider =
    typeof config.min !== 'undefined' && typeof config.max !== 'undefined'

  const handleChange = (inputValue: string) => {
    setLocalValue(inputValue)
    const val = parseFloat(inputValue)
    const valid = !isNaN(val) && Params.isValidValue(config, val)
    setIsValid(valid)
  }

  const commit = React.useCallback(
    (rawValue: string) => {
      const val = parseFloat(rawValue)
      if (val === value || val === lastCommittedValueRef.current) return
      const valid = !isNaN(val) && Params.isValidValue(config, val)
      setIsValid(valid)
      if (valid) {
        lastCommittedValueRef.current = val
        onChange(val)
      } else {
        setLocalValue(String(value))
      }
    },
    [value, config, onChange],
  )

  // The native `change` event fires when the number input's stepper arrows
  // are clicked, while the field keeps focus (React's `onChange` only sees
  // the `input` event), so commit those updates too.
  React.useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const handleNativeChange = () => commit(input.value)
    input.addEventListener('change', handleNativeChange)
    return () => input.removeEventListener('change', handleNativeChange)
  }, [commit])

  const textField = (
    <TextField
      ref={inputRef}
      type="number"
      value={localValue}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={() => commit(localValue)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(localValue)
        }
      }}
      min={min}
      max={max}
      step={step}
      className="w-full"
      error={!isValid}
      helperText={
        !isValid
          ? `Must be a number between ${min ?? '-∞'} and ${max ?? '∞'}`
          : undefined
      }
    />
  )

  if (!showSlider) {
    return textField
  }

  return (
    <Stack spacing={0.5} className="w-full">
      {textField}
      <Slider
        value={value}
        onChangeCommitted={(newValue) => {
          if (
            typeof newValue === 'number' &&
            Params.isValidValue(config, newValue)
          ) {
            onChange(newValue)
          }
        }}
        min={min!}
        max={max!}
        step={step}
      />
    </Stack>
  )
}

function RangeInput({
  config,
  value,
  onChange,
}: {
  config: ParamConfig & { type: 'range' }
  value: [number, number]
  onChange: (value: [number, number]) => void
}) {
  const [localMinValue, setLocalMinValue] = React.useState(String(value[0]))
  const [localMaxValue, setLocalMaxValue] = React.useState(String(value[1]))
  const [isMinValid, setIsMinValid] = React.useState(true)
  const [isMaxValid, setIsMaxValid] = React.useState(true)

  React.useEffect(() => {
    setLocalMinValue(String(value[0]))
    setLocalMaxValue(String(value[1]))
    setIsMinValid(true)
    setIsMaxValid(true)
  }, [value])

  const min = config.min
  const max = config.max
  const step = config.step

  const handleMinChange = (inputValue: string) => {
    setLocalMinValue(inputValue)
    const val = parseFloat(inputValue)
    if (isNaN(val)) {
      setIsMinValid(false)
      return
    }
    const newMin = Math.min(val, value[1])
    if (newMin === value[0]) {
      return
    }
    const newValue: [number, number] = [newMin, value[1]]
    const valid = Params.isValidValue(config, newValue)
    setIsMinValid(valid)
    if (valid) {
      onChange(newValue)
    }
  }

  const handleMaxChange = (inputValue: string) => {
    setLocalMaxValue(inputValue)
    const val = parseFloat(inputValue)
    if (isNaN(val)) {
      setIsMaxValid(false)
      return
    }
    if (val === value[1]) {
      return
    }
    const newMax = Math.max(val, value[0])
    const newValue: [number, number] = [value[0], newMax]
    const valid = Params.isValidValue(config, newValue)
    setIsMaxValid(valid)
    if (valid) {
      onChange(newValue)
    }
  }

  return (
    <Stack direction="row" spacing={0.5}>
      <TextField
        type="number"
        value={localMinValue}
        onChange={(e) => handleMinChange(e.target.value)}
        min={min}
        max={value[1]}
        step={step}
        className="w-full"
        error={!isMinValid}
        helperText={!isMinValid ? `Invalid` : undefined}
      />
      <TextField
        type="number"
        value={localMaxValue}
        onChange={(e) => handleMaxChange(e.target.value)}
        min={value[0]}
        max={max}
        step={step}
        className="w-full"
        error={!isMaxValid}
        helperText={!isMaxValid ? `Invalid` : undefined}
      />
    </Stack>
  )
}

function RangeSliderInput({
  config,
  value,
  onChange,
}: {
  config: ParamConfig & { type: 'range-slider' }
  value: [number, number]
  onChange: (value: [number, number]) => void
}) {
  const [localMinValue, setLocalMinValue] = React.useState(String(value[0]))
  const [localMaxValue, setLocalMaxValue] = React.useState(String(value[1]))
  const [isMinValid, setIsMinValid] = React.useState(true)
  const [isMaxValid, setIsMaxValid] = React.useState(true)

  React.useEffect(() => {
    setLocalMinValue(String(value[0]))
    setLocalMaxValue(String(value[1]))
    setIsMinValid(true)
    setIsMaxValid(true)
  }, [value])

  const min = config.min
  const max = config.max
  const step = config.step

  const handleMinChange = (inputValue: string) => {
    setLocalMinValue(inputValue)
    const val = parseFloat(inputValue)
    if (isNaN(val)) {
      setIsMinValid(false)
      return
    }
    if (val === value[0]) {
      return
    }
    const newMin = Math.min(val, value[1])
    const newValue: [number, number] = [newMin, value[1]]
    const valid = Params.isValidValue(config, newValue)
    setIsMinValid(valid)
    if (valid) {
      onChange(newValue)
    }
  }

  const handleMaxChange = (inputValue: string) => {
    setLocalMaxValue(inputValue)
    const val = parseFloat(inputValue)
    if (isNaN(val)) {
      setIsMaxValid(false)
      return
    }
    const newMax = Math.max(val, value[0])
    const newValue: [number, number] = [value[0], newMax]
    if (newMax === value[1]) {
      return
    }
    const valid = Params.isValidValue(config, newValue)
    setIsMaxValid(valid)
    if (valid) {
      onChange(newValue)
    }
  }

  return (
    <Stack spacing={0.5} className="w-full">
      <Stack direction="row" spacing={0.5}>
        <TextField
          type="number"
          value={localMinValue}
          onChange={(e) => handleMinChange(e.target.value)}
          min={min}
          max={value[1]}
          step={step}
          className="w-full"
          error={!isMinValid}
          helperText={!isMinValid ? `Invalid` : undefined}
        />
        <TextField
          type="number"
          value={localMaxValue}
          onChange={(e) => handleMaxChange(e.target.value)}
          min={value[0]}
          max={max}
          step={step}
          className="w-full"
          error={!isMaxValid}
          helperText={!isMaxValid ? `Invalid` : undefined}
        />
      </Stack>
      <Slider
        value={value}
        onChangeCommitted={(newValue) => {
          const val = newValue as [number, number]
          if (Params.isValidValue(config, val)) {
            onChange(val)
          }
        }}
        min={min ?? 0}
        max={max ?? 1}
        step={step}
      />
    </Stack>
  )
}

function ParamControl({
  config,
  value,
  onChange,
}: {
  config: ParamConfig
  value: unknown
  onChange: (newValue: unknown) => void
}) {
  let control: React.ReactNode

  switch (config.type) {
    case 'boolean':
      control = (
        <Switch
          checked={Boolean(value)}
          onCheckedChange={onChange}
        />
      )
      break

    case 'integer': {
      const numValue = typeof value === 'number' ? value : config.default
      control = (
        <IntegerInput
          config={config}
          value={numValue}
          onChange={onChange}
        />
      )
      break
    }

    case 'float': {
      const numValue = typeof value === 'number' ? value : config.default
      control = (
        <FloatInput
          config={config}
          value={numValue}
          onChange={onChange}
        />
      )
      break
    }

    case 'text': {
      const strValue = typeof value === 'string' ? value : config.default
      control = <StringInput value={strValue} onChange={onChange} />
      break
    }

    case 'range': {
      const rangeValue = (Array.isArray(value) ? value : config.default) as [
        number,
        number,
      ]
      control = (
        <RangeInput
          config={config}
          value={rangeValue}
          onChange={onChange}
        />
      )
      break
    }

    case 'range-slider': {
      const rangeValue = (Array.isArray(value) ? value : config.default) as [
        number,
        number,
      ]
      control = (
        <RangeSliderInput
          config={config}
          value={rangeValue}
          onChange={onChange}
        />
      )
      break
    }

    case 'seed': {
      let defaultValue = ''
      if (config.default !== undefined && config.default !== null) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        defaultValue =
          typeof config.default === 'function'
            ? // eslint-disable-next-line @typescript-eslint/no-unsafe-call
              config.default()
            : config.default
      }
      const seedValue = typeof value === 'string' ? value : defaultValue
      control = <SeedInput value={seedValue} onChange={onChange} />
      break
    }

    case 'radio': {
      const items = config.items
      // Find the key that matches the current value
      const selectedKey =
        Object.keys(items).find((key) => items[key] === value) ??
        Object.keys(items)[0] ??
        ''

      control = (
        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${config.columns ?? 2}, 1fr)`,
          }}
        >
          {Object.keys(items).map((key) => (
            <div
              key={key}
              onClick={() => onChange(items[key])}
              className={`cursor-pointer rounded-sm px-2 py-1 text-center font-mono text-xs transition-all select-none ${
                selectedKey === key
                  ? 'border border-(--color-primary) bg-(--color-primary) text-(--color-primary-fg) hover:bg-(--color-primary-hover)'
                  : 'border border-(--color-border) text-(--color-text-primary) hover:border-(--color-primary) hover:bg-(--color-bg-hover)'
              }`}
            >
              {key}
            </div>
          ))}
        </div>
      )
      break
    }

    case 'color': {
      const colorValue = typeof value === 'string' ? value : config.default
      control = <ColorInput value={colorValue} onChange={onChange} />
      break
    }

    default:
      control = (
        <span className="text-sm text-(--color-text-primary)">
          Unknown parameter type
        </span>
      )
  }

  return (
    <div className="flex min-h-8 items-center">
      {control}
    </div>
  )
}

function ParamItem({
  paramKey,
  config,
  value,
  compact,
  onChange,
}: {
  paramKey: string
  config: ParamConfig
  value: unknown
  compact: boolean
  onChange: (newValue: unknown) => void
}) {
  const label = (
    <div
      className={`shrink-0 ${
        compact ? 'min-w-auto' : 'min-w-30'
      }`}
    >
      <div
        className={`font-medium text-(--color-text-primary) ${
          compact ? 'text-xs truncate' : 'text-xs'
        }`}
      >
        {paramKey}
        {compact &&
          (config.type === 'integer' ||
            config.type === 'float' ||
            config.type === 'range' ||
            config.type === 'range-slider') && (
            <span className="ml-1 font-normal text-(--color-text-primary)">
              {config.type === 'range' || config.type === 'range-slider'
                ? `[${(value as [number, number])[0]}, ${(value as [number, number])[1]}]`
                : String(value)}
            </span>
          )}
      </div>
      {!compact &&
        (config.type === 'integer' ||
          config.type === 'float' ||
          config.type === 'range' ||
          config.type === 'range-slider') && (
          <div className="text-xs font-normal text-(--color-text-primary)">
            {config.type === 'range' || config.type === 'range-slider'
              ? `[${(value as [number, number])[0]}, ${(value as [number, number])[1]}]`
              : String(value)}
          </div>
        )}
    </div>
  )

  const control = (
    <div
      className={compact ? '' : 'max-w-100'}
      style={{ flex: compact ? 'unset' : 1 }}
    >
      <ParamControl config={config} value={value} onChange={onChange} />
    </div>
  )

  return (
    <div
      className={`flex items-center rounded ${
        compact
          ? 'flex-col gap-0 border border-(--color-border) bg-(--color-bg-hover) px-2 py-1'
          : 'flex-row gap-4 px-2 py-1'
      }`}
    >
      {compact ? (
        <Stack spacing={0.5} className="w-full">
          {label}
          {control}
        </Stack>
      ) : (
        <>
          {label}
          {control}
        </>
      )}
    </div>
  )
}

export function ParamsViewPresentation({
  configs,
  values,
  compactLayout,
  autoRender,
  regenIntervalMs,
  onValueChange,
  onRandomizeAll,
  onResetToDefaults,
  onRegenIntervalChange,
  onCompactLayoutChange,
  onAutoRenderChange,
}: {
  configs: Map<string, ParamConfig>
  values: Map<string, unknown>
  compactLayout: boolean
  autoRender?: boolean
  regenIntervalMs: number
  onValueChange: (key: string, newValue: unknown) => void
  onRandomizeAll: () => void
  onResetToDefaults: () => void
  onRegenIntervalChange: (ms: number) => void
  onCompactLayoutChange: (compact: boolean) => void
  onAutoRenderChange?: (autoRender: boolean) => void
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <Stack
        direction="row"
        spacing={1}
        className="shrink-0 items-center justify-end pr-0.5 pb-4"
      >
        <Tooltip content="Reset all to defaults" side="bottom">
          <span>
            <IconButton
              onClick={onResetToDefaults}
              aria-label="Reset all to defaults"
              disabled={configs.size === 0}
            >
              <RotateCcw size={16} />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip content="Randomize all parameters" side="bottom">
          <span>
            <IconButton
              onClick={onRandomizeAll}
              aria-label="Randomize all parameters"
              disabled={configs.size === 0}
              color={regenIntervalMs > 0 ? 'primary' : 'default'}
            >
              <Shuffle size={16} />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip content="Randomize all parameters on an interval" side="bottom">
          <Select
            value={String(regenIntervalMs)}
            onChange={(e) => onRegenIntervalChange(Number(e.target.value))}
            disabled={configs.size === 0}
            options={[
              { value: '0', label: 'Off' },
              { value: '1000', label: '1s' },
              { value: '2000', label: '2s' },
              { value: '3000', label: '3s' },
              { value: '5000', label: '5s' },
              { value: '8000', label: '8s' },
              { value: '13000', label: '13s' },
            ]}
            className="ml-0.5 w-22!"
          />
        </Tooltip>
        <Checkbox
          checked={compactLayout}
          onChange={onCompactLayoutChange}
          label="Compact"
        />
        {autoRender != null && onAutoRenderChange != null && (
          <Checkbox
            checked={autoRender}
            onChange={onAutoRenderChange}
            label="Auto render"
          />
        )}
        <div className="hidden items-center sm:flex">
          <Tooltip
            content={
              <div>
                <p className="text-sm">
                  Add controls by calling <strong>useParam()</strong> inside
                  your sketch. The first argument is the parameter type and the
                  second argument is an options object (such as default, min,
                  max, step, items, or format).
                </p>
                <p className="mt-1.5 text-sm">
                  Every call automatically creates a matching control in this
                  panel and keeps its value in sync with your code.
                </p>
                <p className="mt-2 font-mono text-xs whitespace-pre-line">
                  {`const count = useParam('integer', { min: 0, max: 100, default: 12 })\nconst speed = useParam('float', { min: 0, max: 2, step: 0.01, default: 0.5 })\nconst color = useParam('color', { default: '#ff6600' })`}
                </p>
              </div>
            }
            className="max-w-125!"
            side="bottom"
          >
            <IconButton aria-label="Help">
              <HelpCircle size={16} />
            </IconButton>
          </Tooltip>
        </div>
      </Stack>

      <div
        className={`flex min-h-0 flex-1 gap-2 overflow-auto p-2 ${
          compactLayout
            ? 'flex-row flex-wrap content-start'
            : 'flex-col'
        }`}
      >
        {configs.size === 0 ? (
          <p className="p-2 text-sm text-(--color-text-primary)">
            No parameters defined
          </p>
        ) : (
          [...configs.keys()].map((key, index) => (
            <ParamItem
              key={index}
              paramKey={key}
              config={configs.get(key)!}
              value={values.get(key)}
              compact={compactLayout}
              onChange={(newValue) => onValueChange(key, newValue)}
            />
          ))
        )}
      </div>
    </div>
  )
}
