import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Send, Sparkles, Volume2, VolumeX } from 'lucide-react'
import { buildVoiceResponse } from '../voiceGuide'

export default function VoiceLearningHelper({ question, answerVisible }) {
  const [prompt, setPrompt] = useState('')
  const [reply, setReply] = useState('Hi! Ask me for a hint, a repeat, or one small step.')
  const [listening, setListening] = useState(false)
  const [status, setStatus] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => {
    setPrompt('')
    setReply('Hi! Ask me for a hint, a repeat, or one small step.')
    setStatus('')
    return () => {
      recognitionRef.current?.abort()
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [question.id])

  function speak(text) {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setStatus('Read-aloud is not supported in this browser. The reply is shown as text.')
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.rate = 0.88
    window.speechSynthesis.speak(utterance)
  }

  function respond(text, speakReply = false) {
    const trimmed = text.trim()
    if (!trimmed) return
    const response = buildVoiceResponse(trimmed, question, answerVisible)
    setReply(response)
    setStatus('')
    if (speakReply) speak(response)
  }

  function ask(text) {
    respond(text, true)
  }

  function startListening() {
    if (typeof window === 'undefined') return
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setStatus('Voice input is not supported in this browser. You can type a question instead.')
      return
    }

    recognitionRef.current?.abort()
    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onstart = () => {
      setListening(true)
      setStatus('Listening. You can say “hint”, “repeat the question”, or “explain a step”.')
    }
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ''
      setPrompt(transcript)
      ask(transcript)
    }
    recognition.onerror = (event) => {
      setStatus(event.error === 'not-allowed'
        ? 'Microphone access was not allowed. You can type a question instead.'
        : 'I could not hear that. Try again or type a question.')
      setListening(false)
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      setListening(false)
      setStatus('Voice input could not start. You can type a question instead.')
    }
  }

  function stopListening() {
    recognitionRef.current?.stop()
    setListening(false)
    setStatus('Listening stopped.')
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }

  return (
    <section className="voice-helper" aria-labelledby="voice-helper-title">
      <div className="voice-helper-heading">
        <span className="voice-helper-mascot" aria-hidden="true">
          <span className="assistant-orb"><Sparkles size={20} /></span>
          <span className="assistant-spark assistant-spark-one">✦</span>
          <span className="assistant-spark assistant-spark-two">✧</span>
        </span>
        <div>
          <h3 id="voice-helper-title">DILI learning buddy</h3>
          <p>Small clues, at your pace.</p>
        </div>
      </div>
      <div className="assistant-prompts" aria-label="Quick questions">
        <span>Try asking:</span>
        {[
          ['Give me a hint', 'Can I have a hint?'],
          ['Read it', 'Please read the question'],
          ['I’m stuck', 'I’m stuck']
        ].map(([label, text]) => (
          <button key={label} type="button" className="assistant-prompt" onClick={() => { setPrompt(text); respond(text) }}>
            {label}
          </button>
        ))}
      </div>
      <form className="voice-helper-form" onSubmit={(event) => { event.preventDefault(); ask(prompt) }}>
        <label className="sr-only" htmlFor="voice-helper-prompt">Ask DILI’s learning buddy</label>
        <input
          id="voice-helper-prompt"
          className="control"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Try: “Can I have a hint?”"
          maxLength={240}
        />
        <button className="secondary-btn" type="submit" disabled={!prompt.trim()}>
          <Send size={15} /> Ask
        </button>
        {listening
          ? <button className="quiet-btn" type="button" onClick={stopListening}><MicOff size={16} /> Stop listening</button>
          : <button className="quiet-btn" type="button" onClick={startListening}><Mic size={16} /> Use microphone</button>}
      </form>
      <div className="voice-helper-reply" role="status" aria-live="polite">{reply}</div>
      <div className="voice-helper-actions">
        <button className="quiet-btn" type="button" onClick={() => speak(reply)}><Volume2 size={15} /> Hear reply</button>
        <button className="quiet-btn" type="button" onClick={stopSpeaking}><VolumeX size={15} /> Stop audio</button>
      </div>
      <p className="media-note">
        This guided helper uses question-specific responses; it is not connected to a generative AI model. Microphone use is optional; speech recognition may be processed by your browser’s speech service. DILI does not save or send the transcript.
      </p>
      {status && <p className="media-status" role="status" aria-live="polite">{status}</p>}
    </section>
  )
}
