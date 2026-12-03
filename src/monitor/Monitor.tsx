import { useSettings } from '../events/useEditorEvents'
import { MonitorCoordinatesSection } from './MonitorCoordinatesSection'
import { MonitorPerformanceSection } from './MonitorPerformanceSection'

export function Monitor() {
  const resourceMonitorEnabled = useSettings('sandbox.resource_monitor')
  const coordinatesEnabled = useSettings('sandbox.coordinates')

  if (!resourceMonitorEnabled && !coordinatesEnabled) return null

  return (
    <div className="absolute top-6 right-2 z-5 min-w-40 overflow-hidden rounded-md border border-(--color-border) bg-(--color-surface)/80 shadow-lg backdrop-blur-xs">
      {coordinatesEnabled && <MonitorCoordinatesSection />}
      {resourceMonitorEnabled && <MonitorPerformanceSection />}
    </div>
  )
}
