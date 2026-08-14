import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/store/uiStore'

interface ThemeToggleProps {
  compact?: boolean
  className?: string
}

export default function ThemeToggle({ compact = false, className }: ThemeToggleProps) {
  const theme = useUiStore((s) => s.theme)
  const toggleTheme = useUiStore((s) => s.toggleTheme)
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
      className={cn(
        'flex items-center rounded-lg transition-colors',
        'text-muted-foreground hover:bg-muted hover:text-foreground',
        compact ? 'justify-center w-9 h-9' : 'gap-2.5 w-full px-3 py-2',
        className
      )}
    >
      {isDark ? <Sun size={15} /> : <Moon size={15} />}
      {!compact && (
        <span className="text-xs">{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
      )}
    </button>
  )
}
