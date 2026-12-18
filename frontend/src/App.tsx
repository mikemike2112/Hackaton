import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'

const RequireAuth = lazy(() => import('./components/RequireAuth'))
const AppLayout = lazy(() => import('./pages/app/AppLayout'))
const AppHome = lazy(() => import('./pages/app/Home'))
const Boosts = lazy(() => import('./pages/app/Boosts'))
const Colloqui = lazy(() => import('./pages/app/Colloqui'))
const Messaggi = lazy(() => import('./pages/app/Messaggi'))
const Profilo = lazy(() => import('./pages/app/Profilo'))
const Admin = lazy(() => import('./pages/Admin'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Player = lazy(() => import('./pages/Player'))
const Certificate = lazy(() => import('./pages/Certificate'))
const Azienda = lazy(() => import('./pages/Azienda'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))

export default function App() {
  return (
    <Suspense fallback={<p role="status" className="p-6">Caricamento…</p>}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<AppHome />} />
            <Route path="colloqui" element={<Colloqui />} />
            <Route path="boosts" element={<Boosts />} />
            <Route path="messaggi" element={<Messaggi />} />
            <Route path="profilo" element={<Profilo />} />
          </Route>
          {/* /login = solo admin; aziende e candidati accedono da /app, l'iscrizione azienda prosegue in /azienda */}
          <Route path="/login" element={<AdminLogin />} />
          <Route path="/azienda" element={<Azienda />} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth admin><Admin /></RequireAuth>} />
          <Route path="/t/:token" element={<Player />} />
          <Route path="/cert/:code" element={<Certificate />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </Suspense>
  )
}
