import { useState } from 'react'
import { LogOut } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@vinkius/ui'
import { cn } from '@vinkius/ui/lib'
import { useTranslation } from '@vinkius/ui'
import { useAuthStore } from '../auth-store'

/**
 * The titlebar account chip: the signed-in identity with its disconnect
 * action. Renders nothing outside an authenticated session (the gate holds
 * the window before this point).
 */
export function UserChip() {
  const { t } = useTranslation()
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const [open, setOpen] = useState(false)

  if (status !== 'authenticated') return null
  const initial = (user?.name ?? user?.email ?? 'V').charAt(0).toUpperCase()

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        className={cn(
          'flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors hover:bg-accent',
          open && 'bg-accent',
        )}
        data-slot="user-chip-trigger"
      >
        <span className="flex size-5 items-center justify-center rounded-full bg-primary text-3xs font-semibold text-primary-foreground">
          {initial}
        </span>
        <span className="hidden max-w-32 truncate lg:inline">{user?.name ?? user?.email}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48" data-slot="user-chip-menu">
        <DropdownMenuGroup>
          <DropdownMenuLabel data-slot="user-chip-label">{user?.email ?? t('auth.profile')}</DropdownMenuLabel>
          <DropdownMenuItem variant="destructive" onClick={() => void signOut()} data-slot="user-chip-signout">
            <LogOut aria-hidden="true" />
            {t('auth.disconnect')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}