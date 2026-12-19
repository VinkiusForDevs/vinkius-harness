import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

type SaveButtonProps = Omit<React.ComponentProps<typeof Button>, "children"> & {
  children: React.ReactNode
  loading?: boolean
}

function SaveButton({
  children,
  loading = false,
  disabled,
  type = "submit",
  className,
  ...props
}: SaveButtonProps) {
  return (
    <Button
      type={type}
      aria-busy={loading}
      disabled={disabled || loading}
      className={cn("min-w-28", className)}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </Button>
  )
}

export { SaveButton }
