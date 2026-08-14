import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'

const schema = z
  .object({
    current_password: z.string().min(1, 'Requerido'),
    new_password: z.string().min(8, 'Mínimo 8 caracteres'),
    confirm_password: z.string().min(1, 'Requerido'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Las contraseñas no coinciden',
    path: ['confirm_password'],
  })

type FormData = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
}

export default function ChangePasswordModal({ open, onClose }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  })

  function handleClose() {
    reset()
    onClose()
  }

  async function onSubmit(data: FormData) {
    try {
      await api.post('/api/auth/change-password', {
        current_password: data.current_password,
        new_password: data.new_password,
      })
      toast.success('Contraseña actualizada')
      handleClose()
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'No se pudo cambiar la contraseña'
      toast.error(typeof message === 'string' ? message : 'No se pudo cambiar la contraseña')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="bg-card border-border text-foreground sm:max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="page-title text-base">Seguridad</DialogTitle>
          <p className="text-xs text-muted-foreground">Cambiá tu contraseña de acceso</p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Contraseña actual
            </label>
            <input
              {...register('current_password')}
              type="password"
              autoComplete="current-password"
              className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
            {errors.current_password && (
              <p className="text-destructive text-[11px] mt-1">{errors.current_password.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Nueva contraseña
            </label>
            <input
              {...register('new_password')}
              type="password"
              autoComplete="new-password"
              className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
            {errors.new_password && (
              <p className="text-destructive text-[11px] mt-1">{errors.new_password.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Confirmar contraseña
            </label>
            <input
              {...register('confirm_password')}
              type="password"
              autoComplete="new-password"
              className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
            {errors.confirm_password && (
              <p className="text-destructive text-[11px] mt-1">{errors.confirm_password.message}</p>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 rounded-lg border border-border px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg btn-brand disabled:opacity-50 px-3 py-2 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin" />}
              Guardar
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
