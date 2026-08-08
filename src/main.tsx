import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { db } from './db/schema'
import { ensureDefaultClubsSeeded, ensureDefaultDrillsSeeded } from './db/practiceSeedRepository'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element #root was not found in index.html')
}

async function bootstrap() {
  await ensureDefaultClubsSeeded(db)
  await ensureDefaultDrillsSeeded(db)

  createRoot(rootElement!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
