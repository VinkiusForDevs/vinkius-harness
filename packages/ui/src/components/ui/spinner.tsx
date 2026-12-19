import { Loader2 } from 'lucide-react'
import { translate } from '@/core/i18n'
import { cn } from '@/lib/utils'

function Spinner({ className, ...props }: React.ComponentProps<typeof Loader2>) {
  return (
    <Loader2
      data-slot="spinner"
      role="status"
      aria-label={translate('common.loading')}
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  )
}

export { Spinner }
