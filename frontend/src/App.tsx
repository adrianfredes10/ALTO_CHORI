import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from '@/layouts/AdminLayout'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import CajaPage from '@/pages/CajaPage'
import CocinaPage from '@/pages/CocinaPage'
import InventarioPage from '@/pages/InventarioPage'
import HistorialPage from '@/pages/HistorialPage'
import ProductosPage from '@/pages/ProductosPage'
import UsuariosPage from '@/pages/UsuariosPage'
import { useAuthStore } from '@/store/authStore'
import type { Role } from '@/types'

const ROLE_HOME: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  CASHIER: '/admin/caja',
  COOK: '/admin/cocina',
}

function AdminHomeRedirect() {
  const user = useAuthStore((s) => s.user)
  if (!user) return <Navigate to="/auth/login" replace />
  return <Navigate to={ROLE_HOME[user.role]} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/auth/login" replace />} />
      <Route path="/auth/login" element={<LoginPage />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminHomeRedirect />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="caja" element={<CajaPage />} />
        <Route path="cocina" element={<CocinaPage />} />
        <Route path="inventario" element={<InventarioPage />} />
        <Route path="historial" element={<HistorialPage />} />
        <Route path="productos" element={<ProductosPage />} />
        <Route path="usuarios" element={<UsuariosPage />} />
      </Route>

      <Route path="/admin/stock" element={<Navigate to="/admin/inventario" replace />} />
      <Route path="/admin/ingredientes" element={<Navigate to="/admin/inventario" replace />} />
      <Route path="*" element={<Navigate to="/auth/login" replace />} />
    </Routes>
  )
}
