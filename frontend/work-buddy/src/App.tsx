import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import './App.css'

type ChatRole = 'user' | 'assistant'

type ChatMessage = {
  id: string
  role: ChatRole
  content: string
}

type ChatApiResponse = {
  reply?: string
  error?: string
  details?: string
}

type TranscribeApiResponse = {
  transcript?: string
  error?: string
  details?: string
}

async function readApiResponse<T extends Record<string, unknown>>(response: Response): Promise<T> {
  const contentType = response.headers.get('Content-Type') ?? ''
  const responseText = await response.text()

  if (contentType.includes('application/json')) {
    return JSON.parse(responseText) as T
  }

  throw new Error(
    responseText.trim() || `Expected JSON but received ${contentType || 'an empty response'}.`,
  )
}

const welcomeMessage: ChatMessage = {
  id: 'assistant-welcome',
  role: 'assistant',
  content: 'Hi, I am Work Buddy. Send a message or tap the mic to speak, and I will reply here.',
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage])
  const [draft, setDraft] = useState('')
  const [bossId, setBossId] = useState('boss-1')
  const [employeeId, setEmployeeId] = useState('emp-1')
  const [teamId, setTeamId] = useState('team-1')
  const [conversationId, setConversationId] = useState('conv-1')
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [error, setError] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
      }

      mediaRecorderRef.current?.state === 'recording' && mediaRecorderRef.current.stop()
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop())

    }
  }, [])

  function commitAssistantReply(reply: string) {
    setMessages((current) => [
      ...current,
      {
        id: createId('assistant'),
        role: 'assistant',
        content: reply,
      },
    ])
  }

  async function submitConversation(messageContent: string) {
    const trimmedContent = messageContent.trim()
    if (!trimmedContent || isSending || isRecording || isTranscribing) {
      return
    }

    const userMessage: ChatMessage = {
      id: createId('user'),
      role: 'user',
      content: trimmedContent,
    }

    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setDraft('')
    setIsSending(true)
    setError('')

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bossId,
          employeeId,
          teamId,
          conversationId,
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
      })

      const data = await readApiResponse<ChatApiResponse>(response)

      if (!response.ok) {
        throw new Error(data.error ?? data.details ?? 'Chat request failed.')
      }

      commitAssistantReply(data.reply ?? '')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Chat request failed.')
    } finally {
      setIsSending(false)
    }
  }

  async function transcribeBlob(audioBlob: Blob) {
    setIsTranscribing(true)
    setError('')

    try {
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': audioBlob.type || 'application/octet-stream',
        },
        body: audioBlob,
      })

      const data = await readApiResponse<TranscribeApiResponse>(response)

      if (!response.ok) {
        throw new Error(data.error ?? data.details ?? 'Transcription failed.')
      }

      return data.transcript ?? ''
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Transcription failed.')
      return ''
    } finally {
      setIsTranscribing(false)
    }
  }

  async function startRecording() {
    setError('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Your browser does not support microphone recording.')
      return
    }

    if (typeof MediaRecorder === 'undefined') {
      setError('Your browser does not support audio recording.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const preferredMimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
      const mimeType = preferredMimeTypes.find((candidate) => MediaRecorder.isTypeSupported(candidate))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)

      audioChunksRef.current = []
      mediaStreamRef.current = stream
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current)
          timerRef.current = null
        }

        setIsRecording(false)
        setElapsedSeconds(0)

        const mime = recorder.mimeType || 'audio/webm'
        const audioBlob = new Blob(audioChunksRef.current, { type: mime })
        audioChunksRef.current = []

        if (audioBlob.size === 0) {
          setError('No audio was captured.')
          return
        }

        const transcript = await transcribeBlob(audioBlob)
        if (transcript.trim()) {
          await submitConversation(transcript)
        }

        mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
        mediaStreamRef.current = null
        mediaRecorderRef.current = null
      }

      recorder.start()
      setIsRecording(true)

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((seconds) => seconds + 1)
      }, 1000)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to start recording.')
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop()
  }

  function handleTextSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submitConversation(draft)
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submitConversation(draft)
    }
  }

  const isBusy = isRecording || isTranscribing || isSending

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Gemini chatbot</p>
          <h1>Chat with Work Buddy using text or a voice note.</h1>
          <p className="lede">
            Messages are sent to Gemini, and voice notes are transcribed first so they can join the
            same conversation.
          </p>

          <div className="identity-form">
            <label>
              Boss ID
              <input value={bossId} onChange={(event) => setBossId(event.target.value)} />
            </label>
            <label>
              Employee ID
              <input value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} />
            </label>
            <label>
              Team ID
              <input value={teamId} onChange={(event) => setTeamId(event.target.value)} />
            </label>
            <label>
              Conversation ID
              <input value={conversationId} onChange={(event) => setConversationId(event.target.value)} />
            </label>
          </div>

          <div className="status-row">
            <span className={isRecording ? 'status-dot live' : 'status-dot'} />
            <span>
              {isRecording
                ? `Recording ${elapsedSeconds}s`
                : isTranscribing
                  ? 'Transcribing voice note'
                  : isSending
                    ? 'Gemini is thinking'
                    : 'Ready to chat'}
            </span>
          </div>
        </div>

        <div className="chat-card">
          <div className="chat-thread" aria-live="polite">
            {messages.map((message) => (
              <article
                key={message.id}
                className={message.role === 'user' ? 'bubble user' : 'bubble assistant'}
              >
                {message.content}
              </article>
            ))}

            {isSending && <article className="bubble assistant typing">Thinking...</article>}

            <div ref={endOfMessagesRef} />
          </div>

          <form className="composer" onSubmit={handleTextSubmit}>
            <button
              type="button"
              className={isRecording ? 'record-button active' : 'record-button'}
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isTranscribing || isSending}
              aria-label={isRecording ? 'Stop recording' : 'Record voice message'}
            >
              <span className="mic-icon" aria-hidden="true" />
            </button>

            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder="Type a message or press the mic button..."
              rows={2}
              disabled={isBusy}
            />

            <button type="submit" className="send-button" disabled={!draft.trim() || isBusy}>
              Send
            </button>
          </form>

          {error && <p className="error">{error}</p>}
        </div>
      </section>
    </main>
  )
}

export default App