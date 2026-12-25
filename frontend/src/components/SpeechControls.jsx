import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

export default function SpeechControls({ text, label = 'Read aloud' }) {
  const [speaking, setSpeaking] = useState(false)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }, [])

  function readText() {
    if (!supported) return
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.rate = 0.88
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  function stopReading() {
    if (supported) window.speechSynthesis.cancel()
    setSpeaking(false)
  }

  if (!supported) {
    return <p className="media-note">Read-aloud is not available in this browser. The written question remains available.</p>
  }

  return (
    <div className="speech-controls">
      <button type="button" className="secondary-btn" onClick={readText} disabled={speaking}>
        <Volume2 size={16} /> {label}
      </button>
      {speaking && (
        <button type="button" className="quiet-btn" onClick={stopReading}>
          <VolumeX size={16} /> Stop
        </button>
      )}
    </div>
  )
}
