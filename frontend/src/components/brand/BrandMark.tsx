import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  /** Solo iniciales, para sidebar colapsado */
  compact?: boolean
  as?: 'span' | 'p' | 'h1'
}

export default function BrandMark({
  className,
  compact = false,
  as: Tag = 'span',
}: BrandMarkProps) {
  return (
    <Tag
      className={cn(
        'font-[family-name:var(--font-brand)] text-[#0A0A0A] dark:text-[#F4F4F5] tracking-[0.04em] leading-none select-none',
        compact ? 'text-xl' : 'text-[1.35rem]',
        className
      )}
    >
      {compact ? 'AC' : 'ALTO CHORI'}
    </Tag>
  )
}
