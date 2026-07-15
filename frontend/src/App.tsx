import { BrowserRouter, Navigate, Route, Routes } from 'react-router'

import { RequireAuth } from './components/layout/RequireAuth'
import { CitizenLoginPage } from './pages/auth/CitizenLoginPage'
import { StaffLoginPage } from './pages/auth/StaffLoginPage'
import { ComplaintFormPage } from './pages/complaint-form/ComplaintFormPage'
import { LandingPage } from './pages/landing/LandingPage'
import { MyComplaintsPage } from './pages/my-complaints/MyComplaintsPage'
import { StaffConsolePage } from './pages/staff/StaffConsolePage'
import { TrackingPage } from './pages/tracking/TrackingPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/giris" element={<CitizenLoginPage />} />
        <Route path="/kayit" element={<CitizenLoginPage />} />
        <Route path="/personel/giris" element={<StaffLoginPage />} />
        <Route path="/personel" element={<StaffConsolePage />} />
        <Route path="/sorgula" element={<TrackingPage />} />
        <Route
          path="/sikayet-bildir"
          element={
            <RequireAuth>
              <ComplaintFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="/sikayetlerim"
          element={
            <RequireAuth>
              <MyComplaintsPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
