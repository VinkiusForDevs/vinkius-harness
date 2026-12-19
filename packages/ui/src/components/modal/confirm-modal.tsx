import { useState, type ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Modal } from '@/components/modal/modal'
import { BrandPane } from '@/components/modal/brand-pane'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface ConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  context?: ReactNode
  children?: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void | Promise<void>
  destructive?: boolean
  loading?: boolean
  confirmDisabled?: boolean
  diagram?: ReactNode
}

export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  context,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  destructive = false,
  loading,
  confirmDisabled = false,
  diagram,
}: ConfirmModalProps) {
  const [busy, setBusy] = useState(false)
  const isBusy = loading ?? (busy || false)
  async function handleConfirm() {
    if (isBusy) return
    const result = onConfirm()
    if (!(result instanceof Promise)) {
      onOpenChange(false)
      return
    }
    setBusy(true)
    try {
      await result
      onOpenChange(false)
    } catch {
    } finally {
      setBusy(false)
    }
  }

  const actions = (
    <>
      <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} disabled={isBusy}>
        {cancelLabel}
      </Button>
      <Button
        variant={destructive ? 'destructive' : 'default'}
        size="sm"
        disabled={isBusy || confirmDisabled}
        onClick={() => void handleConfirm()}
      >
        {isBusy ? (
          <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} aria-hidden />
        ) : null}
        {confirmLabel}
      </Button>
    </>
  )

  const body = (
    <div className="flex flex-col gap-4">
      {context}
      {children}
    </div>
  )

  if (diagram) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md overflow-hidden p-0 sm:max-w-2xl">
          <div className="grid sm:grid-cols-2">
            <BrandPane>{diagram}</BrandPane>
            <div className="flex flex-col p-5 sm:p-6">
              <DialogHeader className="gap-1.5">
                <DialogTitle className="text-base">{title}</DialogTitle>
                <DialogDescription className="text-xs leading-4">{description}</DialogDescription>
              </DialogHeader>
              <div className="flex flex-1 flex-col gap-4 py-4">
                {context}
                {children}
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-border/40 pt-4">
                {actions}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={actions}
    >
      {body}
    </Modal>
  )
}
