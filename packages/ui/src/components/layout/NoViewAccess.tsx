import { Lock } from 'lucide-react'
import { useTranslation } from '@/core'
import { Button } from '@/components/ui/button'
import { navigate } from '@/navigation/router'

/**
 * A view the person's organization role does not include, opened by its
 * address (the navigation never offers it). Says who can give access; the
 * API refuses the view's data the same way.
 */
export function NoViewAccess() {
  const { t } = useTranslation()
  return (
    <div className="grid h-full w-full place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Lock className="size-4" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-lg font-semibold leading-7 text-foreground">{t('nav.noAccess.title')}</h1>
          <p className="text-sm leading-6 text-muted-foreground">{t('nav.noAccess.body')}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => navigate('/')}>
          {t('nav.noAccess.home')}
        </Button>
      </div>
    </div>
  )
}
