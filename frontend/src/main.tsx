import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthHydration } from '@/components/providers/AuthHydration'
import ThemeProvider from '@/components/providers/ThemeProvider'
import PwaManager from '@/components/pwa/PwaManager'
import { Toaster } from '@/components/ui/sonner'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthHydration>
          <App />
          <PwaManager />
          <Toaster richColors />
        </AuthHydration>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
)
