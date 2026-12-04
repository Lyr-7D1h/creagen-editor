import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { useEffect, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { Controller } from '../src/controller/Controller'
import { ErrorBoundary } from '../src/creagen-editor/ErrorBoundary'
import { LoadingScreen } from '../src/creagen-editor/LoadingScreen'
import { Theme } from '../src/creagen-editor/Theme'
import { logger } from '../src/logs/logger'
import { Messages } from '../src/logs/Messages'
import type { ParamConfig } from '../src/params/Params'
import { Params } from '../src/params/Params'
import { ParamsViewPresentation } from '../src/params/ParamsViewPresentation'
import { UrlMutator } from '../src/UrlMutator'
import '../src/styles.css'

export function ControllerApp() {
  const [controller, setController] = useState<Controller | null>(null)
  const initializedRef = useRef(false)
  const [configs, setConfigs] = useState(new Map<string, ParamConfig>())
  const [values, setValues] = useState(new Map<string, unknown>())
  const [compactLayout, setCompactLayout] = useState(false)
  const [regenInterval, setRegenInterval] = useState<number>(0)

  useEffect(() => {
    if (CREAGEN_EDITOR_CONTROLLER_URL == null) return
    const controller = new Controller(CREAGEN_EDITOR_CONTROLLER_URL)
    const parts = window.location.pathname.split('/')
    const id = parts[parts.length - 1]
    if (id == null || id.length === 0) {
      logger.error(`No id ${id}`)
      return
    }
    controller
      .connect(id)
      .then(() => {
        controller.onMessage((msg) => {
          switch (msg.type) {
            case 'editor:param-delete': {
              if (!initializedRef.current) return
              setConfigs((prev) => {
                const next = new Map(prev)
                next.delete(msg.key)
                return next
              })
              return
            }
            case 'editor:param-add': {
              if (!initializedRef.current) return
              setConfigs((prev) => {
                const next = new Map(prev)
                next.set(msg.key, msg.config)
                return next
              })
              return
            }
            case 'editor:param-value': {
              if (!initializedRef.current) return
              setValues((prev) => {
                const next = new Map(prev)
                next.set(msg.key, msg.value)
                return next
              })
              return
            }
            case 'editor:param-regen-interval': {
              if (!initializedRef.current) return
              setRegenInterval(msg.value)
              return
            }
            case 'editor:state': {
              // Full-state replacement: apply every time, including
              // state replays after a reconnect.
              initializedRef.current = true
              setController(controller)
              setValues(new Map(msg.values))
              setConfigs(new Map(msg.configs))
              setRegenInterval(msg.regenInterval)
              return
            }
            case 'client:param-value':
            case 'client:statereq':
            case 'client:param-regen-interval':
            case 'connection':
            case 'disconnection':
              return
            case 'error': {
              logger.error(msg.error)
            }
          }
        })
        controller.send({ type: 'client:statereq' })
      })
      .catch(logger.error)
  }, [])

  useEffect(() => {
    if (values.size === 0) return
    new UrlMutator().setParams(values).replaceState()
  }, [values, configs])

  if (controller === null) {
    return <LoadingScreen />
  }

  return (
    <>
      <div className="h-screen overflow-auto bg-(--color-surface) p-5">
        <ParamsViewPresentation
          configs={configs}
          values={values}
          compactLayout={compactLayout}
          regenIntervalMs={regenInterval}
          onValueChange={function (key: string, value: unknown): void {
            controller.send({ type: 'client:param-value', key, value })
          }}
          onRandomizeAll={function (): void {
            configs.forEach((config, key) => {
              const value = Params.generateRandomValue(config)
              controller.send({ type: 'client:param-value', key, value })
            })
          }}
          onResetToDefaults={function (): void {
            configs.forEach((config, key) => {
              let defaultValue: unknown = config.default
              if (typeof config.default === 'function') {
                defaultValue = (config.default as () => unknown)()
              }
              controller.send({
                type: 'client:param-value',
                key,
                value: defaultValue,
              })
            })
          }}
          onRegenIntervalChange={function (ms: number): void {
            controller.send({ type: 'client:param-regen-interval', interval: ms })
          }}
          onCompactLayoutChange={function (compact: boolean): void {
            setCompactLayout(compact)
          }}
        />
      </div>
      <Messages />
    </>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <TooltipPrimitive.Provider delayDuration={200}>
    <Theme colorScheme="dark">
      <ErrorBoundary>
        <ControllerApp />
      </ErrorBoundary>
    </Theme>
  </TooltipPrimitive.Provider>,
)
