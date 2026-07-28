import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'

import { RequireAuth } from './components/layout/RequireAuth'
import { RequireStaff } from './components/layout/RequireStaff'
import { RouteFallback } from './components/ui/RouteFallback'
import { StaffLoginPage } from './pages/auth/StaffLoginPage'
import { CitizenLoginPage } from './pages/auth/CitizenLoginPage'
import { LandingPage } from './pages/landing/LandingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { StaffShell } from './pages/staff/StaffShell'

// Heavy / secondary routes are code-split so the landing + auth entry paths
// stay small; the Leaflet map lands only in the chunks that use it.
const ComplaintFormPage = lazy(() =>
  import('./pages/complaint-form/ComplaintFormPage').then((m) => ({ default: m.ComplaintFormPage })),
)
const MyComplaintsPage = lazy(() =>
  import('./pages/my-complaints/MyComplaintsPage').then((m) => ({ default: m.MyComplaintsPage })),
)
const TrackingPage = lazy(() =>
  import('./pages/tracking/TrackingPage').then((m) => ({ default: m.TrackingPage })),
)
const OverviewTab = lazy(() =>
  import('./pages/staff/OverviewTab').then((m) => ({ default: m.OverviewTab })),
)
const TriageTab = lazy(() => import('./pages/staff/TriageTab').then((m) => ({ default: m.TriageTab })))
const MapTab = lazy(() => import('./pages/staff/MapTab').then((m) => ({ default: m.MapTab })))
const ReportsTab = lazy(() =>
  import('./pages/staff/ReportsTab').then((m) => ({ default: m.ReportsTab })),
)

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback fullPage />}>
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
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
