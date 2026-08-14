import { cn } from '@/lib/utils'

interface HamburgerButtonProps {
  open?: boolean
  onClick: () => void
  className?: string
  size?: 'sm' | 'md'
}

export default function HamburgerButton({
  open = false,
  onClick,
  className,
  size = 'md',
}: HamburgerButtonProps) {
  const dim = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'
  const bar = size === 'sm' ? 'w-3.5' : 'w-4'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
      aria-expanded={open}
      className={cn(
        'relative inline-flex items-center justify-center rounded-lg shrink-0',
        'bg-card border border-border',
        'text-foreground hover:border-primary/50 hover:bg-muted',
        'active:scale-95 transition-all duration-150',
        dim,
        className
      )}
    >
      <span
        className={cn(
          'relative flex flex-col items-center justify-center gap-[5px]',
          size === 'sm' ? 'h-3 w-3.5' : 'h-3.5 w-4'
        )}
      >
        <span
          className={cn(
            'block h-[1.5px] rounded-full bg-current transition-all duration-200 ease-out origin-center',
            bar,
            open && 'translate-y-[6.5px] rotate-45'
          )}
        />
        <span
          className={cn(
            'block h-[1.5px] rounded-full bg-current transition-all duration-200 ease-out',
            bar,
            open && 'opacity-0 scale-x-0'
          )}
        />
        <span
          className={cn(
            'block h-[1.5px] rounded-full bg-current transition-all duration-200 ease-out origin-center',
            bar,
            open && '-translate-y-[6.5px] -rotate-45'
          )}
        />
      </span>
    </button>
  )
}
