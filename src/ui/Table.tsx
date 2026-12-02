import type React from 'react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'

export interface ColumnDef<T> {
  header: React.ReactNode
  accessorKey?: keyof T & string
  cell?: (row: T) => React.ReactNode
  width?: number | string
  sx?: React.CSSProperties
  resizable?: boolean
}

interface TableProps<T> {
  columns: ColumnDef<T>[]
  data: T[]
  onRowClick?: (row: T) => void
  getRowKey: (row: T) => React.Key
  getRowSx?: (row: T) => React.CSSProperties
}

export function Table<T extends object>({
  columns,
  data,
  onRowClick,
  getRowKey,
  getRowSx,
}: TableProps<T>) {
  const [columnWidths, setColumnWidths] = useState<(number | string)[]>(() =>
    columns.map((c) => c.width ?? 150),
  )
  const resizingColumnIndex = useRef<number | null>(null)
  const startX = useRef(0)
  const startWidth = useRef(0)
  const tableRef = useRef<HTMLTableElement>(null)
  const handleMouseUpRef = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    const tableElement = tableRef.current
    const parent = tableElement?.parentElement
    if (!parent) return

    const observer = new ResizeObserver((entries) => {
      const totalWidth = entries[0]?.contentRect.width ?? 0
      if (totalWidth === 0) return

      const columnsWithInitialWidth = columns.filter((c) => c.width != null)
      const fixedWidth = columnsWithInitialWidth.reduce(
        (sum, c) =>
          sum +
          (typeof c.width === 'number'
            ? c.width
            : parseInt(c.width?.toString() ?? '0', 10)),
        0,
      )
      const flexColumns = columns.filter((c) => c.width == null)

      if (flexColumns.length > 0) {
        const availableWidth = totalWidth - fixedWidth
        const flexWidth = Math.max(50, availableWidth / flexColumns.length)
        setColumnWidths(columns.map((c) => c.width ?? flexWidth))
      }
    })

    observer.observe(parent)
    return () => observer.disconnect()
  }, [columns])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (resizingColumnIndex.current === null) return
    const dx = e.clientX - startX.current
    const newWidth = Math.max(startWidth.current + dx, 50)
    setColumnWidths((prev) => {
      const newWidths = [...prev]
      newWidths[resizingColumnIndex.current!] = newWidth
      return newWidths
    })
  }, [])

  const handleMouseUp = useCallback(() => {
    resizingColumnIndex.current = null
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseup', handleMouseUpRef.current)
  }, [handleMouseMove])
  useLayoutEffect(() => {
    handleMouseUpRef.current = handleMouseUp
  }, [handleMouseUp])

  const handleMouseDown = (
    index: number,
    e: React.MouseEvent<HTMLDivElement>,
  ) => {
    e.preventDefault()
    e.stopPropagation()
    resizingColumnIndex.current = index
    startX.current = e.clientX
    const th = tableRef.current?.querySelectorAll('th')[index]
    startWidth.current = th?.offsetWidth ?? 0
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUpRef.current)
  }

  return (
    <div className="max-h-[calc(100vh-200px)] overflow-auto">
      <table
        ref={tableRef}
        className="w-full table-auto border-collapse text-sm"
      >
        <thead className="sticky top-0 z-10">
          <tr>
            {columns.map((col, index) => (
              <th
                key={index}
                style={{ width: columnWidths[index], ...col.sx }}
                className="relative overflow-hidden whitespace-nowrap border-b border-(--color-border) bg-(--color-surface) px-2 py-1.5 text-left font-medium text-(--color-text-primary)"
              >
                <span className="block overflow-hidden text-ellipsis whitespace-nowrap">
                  {col.header}
                </span>
                {col.resizable !== false && (
                  <div
                    onMouseDown={(e) => handleMouseDown(index, e)}
                    className="group absolute inset-y-0 right-0 z-10 flex w-1.5 cursor-col-resize items-center justify-center"
                  >
                    <span className="block h-1/2 w-px bg-(--color-border) transition-colors group-hover:bg-(--color-primary)" />
                  </div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-(--color-border)">
          {data.map((row) => (
            <tr
              key={getRowKey(row)}
              onClick={() => onRowClick?.(row)}
              style={getRowSx?.(row)}
              className={
                typeof onRowClick !== 'undefined'
                  ? 'cursor-pointer hover:bg-(--color-bg-hover)'
                  : ''
              }
            >
              {columns.map((col, index) => {
                const cellContent = col.cell
                  ? col.cell(row)
                  : col.accessorKey != null && row[col.accessorKey]
                    ? (row[col.accessorKey] as React.ReactNode)
                    : null

                return (
                  <td
                    key={index}
                    style={{ width: columnWidths[index], ...col.sx }}
                    className="overflow-hidden whitespace-nowrap px-2 py-1.5 text-ellipsis text-(--color-text-secondary)"
                  >
                    {typeof cellContent === 'string' ? (
                      <span className="text-(--color-text-secondary)">
                        {cellContent}
                      </span>
                    ) : (
                      cellContent
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
