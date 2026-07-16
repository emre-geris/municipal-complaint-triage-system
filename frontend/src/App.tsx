import { BrowserRouter, Navigate, Route, Routes } from 'react-router'

import { RequireAuth } from './components/layout/RequireAuth'
import { RequireStaff } from './components/layout/RequireStaff'
import { CitizenLoginPage } from './pages/auth/CitizenLoginPage'
import { StaffLoginPage } from './pages/auth/StaffLoginPage'
import { ComplaintFormPage } from './pages/complaint-form/ComplaintFormPage'
import { LandingPage } from './pages/landing/LandingPage'
import { MyComplaintsPage } from './pages/my-complaints/MyComplaintsPage'
import { MapTab } from './pages/staff/MapTab'
import { OverviewTab } from './pages/staff/OverviewTab'
import { ReportsTab } from './pages/staff/ReportsTab'
import { StaffShell } from './pages/staff/StaffShell'
import { TriageTab } from './pages/staff/TriageTab'
import { TrackingPage } from './pages/tracking/TrackingPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/giris" element={<CitizenLoginPage />} />
        <Route path="/kayit" element={<CitizenLoginPage />} />
        <Route path="/personel/giris" element={<StaffLoginPage />} />
        <Route
          path="/personel"
          element={
            <RequireStaff>
              <StaffShell />
            </RequireStaff>
          }
        >
          <Route index element={<OverviewTab />} />
          <Route path="triyaj" element={<TriageTab />} />
          <Route path="harita" element={<MapTab />} />
          <Route path="raporlar" element={<ReportsTab />} />
        </Route>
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
