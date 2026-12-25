import { useState, useEffect } from 'react'
import Home from './pages/Home'
import QrGenerator from './pages/QrGenerator'
import AutoCaptions from './pages/AutoCaptions'
import Feedback from './pages/Feedback'
import VideoConverter from './pages/VideoConverter'
import PhotoBatch from './pages/PhotoBatch'
import CaptionWriter from './pages/CaptionWriter'

export default function App() {
  const [screen, setScreen] = useState(() => window.location.pathname.slice(1) || 'home')

  // Support phone hardware back button
  useEffect(() => {
    const handlePopState = (event) => {
      if (event.state?.screen) {
        setScreen(event.state.screen)
      } else {
        setScreen('home')
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigateTo = (newScreen) => {
    setScreen(newScreen)
    window.history.pushState(
      { screen: newScreen },
      '',
      `/${newScreen === 'home' ? '' : newScreen}`
    )
  }

  const goBackHome = () => {
    if (window.history.state?.screen) window.history.back()
    else navigateTo('home')
  }

  if (screen === 'photos') return <PhotoBatch onBack={goBackHome} />
  if (screen === 'caption-writer') return <CaptionWriter onBack={goBackHome} />
  if (screen === 'qr') return <QrGenerator onBack={goBackHome} />
  if (screen === 'captions') return <AutoCaptions onBack={goBackHome} />
  if (screen === 'feedback') return <Feedback onBack={goBackHome} />
  if (screen === 'convert') return <VideoConverter onBack={goBackHome} />

  return <Home onOpenModule={(key) => navigateTo(key)} />
}
