import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './app.css'

// In de app op het beginscherm niet met twee vingers kunnen inzoomen (iOS).
if (window.matchMedia('(display-mode: standalone)').matches) {
  document.addEventListener('gesturestart', (e) => e.preventDefault())
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
