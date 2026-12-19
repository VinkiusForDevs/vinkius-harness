import { useEffect, useRef, useState } from 'react'

/**
 * Files dragged from the desktop onto `target`: true while they hover it,
 * and `onFiles` with what was dropped. Only a drag that carries files counts
 * (a card or text being dragged inside the app never shows the drop state).
 * The enter/leave depth keeps the state steady while the pointer crosses the
 * target's children.
 */
export function useFileDrop(target: HTMLElement | null, enabled: boolean, onFiles: (files: File[]) => void): boolean {
  const [isDragging, setIsDragging] = useState(false)
  const onFilesRef = useRef(onFiles)
  useEffect(() => {
    onFilesRef.current = onFiles
  })
  useEffect(() => {
    if (!target || !enabled) return
    let depth = 0
    const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files')
    const handleDragEnter = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      depth += 1
      setIsDragging(true)
    }
    const handleDragOver = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const handleDragLeave = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setIsDragging(false)
    }
    const handleDrop = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      // The innermost drop target takes the files; an enclosing one never takes them a second time.
      event.stopPropagation()
      depth = 0
      setIsDragging(false)
      const files = Array.from(event.dataTransfer?.files ?? [])
      if (files.length > 0) onFilesRef.current(files)
    }
    // A drop an inner target took (or a drag cancelled outside) still ends this target's drop state.
    const reset = () => {
      depth = 0
      setIsDragging(false)
    }
    target.addEventListener('dragenter', handleDragEnter)
    target.addEventListener('dragover', handleDragOver)
    target.addEventListener('dragleave', handleDragLeave)
    target.addEventListener('drop', handleDrop)
    window.addEventListener('drop', reset, true)
    window.addEventListener('dragend', reset, true)
    return () => {
      target.removeEventListener('dragenter', handleDragEnter)
      target.removeEventListener('dragover', handleDragOver)
      target.removeEventListener('dragleave', handleDragLeave)
      target.removeEventListener('drop', handleDrop)
      window.removeEventListener('drop', reset, true)
      window.removeEventListener('dragend', reset, true)
    }
  }, [target, enabled])
  // A target that stopped taking files never shows the drop state it had.
  return target !== null && enabled && isDragging
}
