import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/martian-mono'
import '@fontsource/newsreader/latin-400-italic.css'
import '@fontsource/newsreader/latin-500-italic.css'
import './index.css'
import App from './App.tsx'
import './instalar'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
