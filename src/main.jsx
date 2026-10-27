import './demoBoot.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/geist'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* OS의 "동작 줄이기" 설정을 모든 motion.* 에 전역 적용 — 히어로 진입 애니메이션 포함 (9/4 감사) */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)
