import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './style.css'
// Choose the theme before the page paints: saved choice, otherwise the device setting
let theme = 'dark'
try { theme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') } catch {}
document.documentElement.dataset.theme = theme
createRoot(document.getElementById('root')).render(<App />)
