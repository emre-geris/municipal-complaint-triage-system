import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Fail fast at boot if shared/domain.json drifts from the pinned slugs
import './domain/taxonomy.ts'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
