import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary'
import { installImageFallback } from './utils/images'
import { installWidowFix } from './utils/widows'

// A logo or flag that hasn't been downloaded into public/img loads from where
// it came from instead. See utils/images.
installImageFallback()

// No paragraph ends with one word on a line of its own. See utils/widows.
installWidowFix()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)