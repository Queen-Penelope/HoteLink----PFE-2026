import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LanguageCurrencyProvider } from './context/LanguageCurrencyContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageCurrencyProvider>
      <App />
    </LanguageCurrencyProvider>
  </StrictMode>,
)