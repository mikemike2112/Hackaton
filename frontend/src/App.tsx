import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RequireAuth from './components/RequireAuth'
import AppLayout from './pages/app/AppLayout'
import AppHome from './pages/app/Home'
import Boosts from './pages/app/Boosts'
import Colloqui from './pages/app/Colloqui'
import Messaggi from './pages/app/Messaggi'
import Profilo from './pages/app/Profilo'
import Admin from './pages/Admin'
import Certificate from './pages/Certificate'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import Login from './pages/Login'
import Player from './pages/Player'

export default function App() {
  return (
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
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth admin><Admin /></RequireAuth>} />
        <Route path="/t/:token" element={<Player />} />
        <Route path="/cert/:code" element={<Certificate />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
