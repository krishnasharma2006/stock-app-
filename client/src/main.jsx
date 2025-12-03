import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import App from './App'
import theme from './theme'
import './style.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <BrowserRouter>
        <React.Suspense fallback={null}>
          <App />
        </React.Suspense>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
)
