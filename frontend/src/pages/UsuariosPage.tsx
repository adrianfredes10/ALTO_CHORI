import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { UserX } from 'lucide-react'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { api } from '@/lib/api'
import type { User } from '@/types'

const ROLE_LABEL = { ADMIN: 'Admin', CASHIER: 'Cajero', COOK: 'Cocinero' }

export default function UsuariosPage() {
  const [users, setUsers] = useState<User[]>([])

  async function load() {
    const { data } = await api.get<User[]>('/api/users')
    setUsers(data)
  }

  useEffect(() => {
    load()
  }, [])

  async function deactivate(id: string) {
    try {
      await api.delete(`/api/users/${id}`)
      toast.success('Usuario desactivado')
      load()
    } catch (error) {
      const detail =
        error && typeof error === 'object' && 'response' in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined
      toast.error(typeof detail === 'string' ? detail : 'No se pudo desactivar')
    }
  }

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Nombre',
      width: '24%',
      truncate: true,
      render: (u) => <span className="font-medium">{u.name}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      width: '36%',
      truncate: true,
      hideBelow: 'sm',
      render: (u) => <span className="text-muted-foreground">{u.email}</span>,
    },
    {
      key: 'role',
      header: 'Rol',
      width: '16%',
      className: 'whitespace-nowrap',
      render: (u) => (
        <span className="bg-primary/10 text-primary text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full">
          {ROLE_LABEL[u.role]}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      width: '14%',
      className: 'text-center whitespace-nowrap',
      headerClassName: 'text-center',
      render: (u) => (
        <span
          className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full inline-block ${
            u.is_active ? 'bg-[#22C55E]/10 text-[#22C55E]' : 'bg-destructive/10 text-destructive'
          }`}
        >
          {u.is_active ? 'Activo' : 'Off'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: '40px',
      className: 'text-right',
      headerClassName: 'text-right',
      render: (u) =>
        u.is_active ? (
          <button
            type="button"
            onClick={() => deactivate(u.id)}
            className="p-0.5 rounded text-muted-foreground hover:text-destructive"
            title="Desactivar"
          >
            <UserX size={12} />
          </button>
        ) : null,
    },
  ]

  return (
    <div className="h-full flex flex-col overflow-hidden p-3 md:p-4 gap-2">
      <div className="flex-shrink-0">
        <h1 className="page-title text-base">
          Usuarios
        </h1>
        <p className="text-[10px] text-muted-foreground">{users.length} total</p>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <DataTable data={users} columns={columns} maxHeight="100%" />
      </div>
    </div>
  )
}
