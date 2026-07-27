import { defineConfig, devices } from '@playwright/test'

// This repo is Windows-first (see CLAUDE.md); resolve the backend venv Python
// per platform. Playwright runs webServer commands through the OS shell, so the
// `&&` chain works on both cmd.exe and POSIX sh.
const backendPython =
  process.platform === 'win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Ollama stays off: the smoke flows (landing, tracking of seeded rows,
      // auth, route guards) never need the LLM. seed.py runs migrations + demo
      // data first; PYTHONIOENCODING avoids a cp1252 crash on Turkish output.
      command: `${backendPython} scripts/seed.py && ${backendPython} -m uvicorn app.main:app --port 8000`,
      cwd: '../backend',
      env: { OLLAMA_AUTOSTART: 'false', PYTHONIOENCODING: 'utf-8' },
      url: 'http://127.0.0.1:8000/health',
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
})
