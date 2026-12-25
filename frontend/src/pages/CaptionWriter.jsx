import { useEffect, useRef, useState } from 'react'
import ToolPage, { action, field, panel } from '../components/ToolPage'
import { API_BASE } from '../lib/api'

const PROFILE_KEY = 'creator-tools-caption-examples'

function readExamples() {
  try {
    return localStorage.getItem(PROFILE_KEY) || ''
  } catch {
    return ''
  }
}

export default function CaptionWriter({ onBack }) {
  const [examples, setExamples] = useState(readExamples)
  const [brief, setBrief] = useState('')
  const [access, setAccess] = useState('')
  const [caption, setCaption] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const active = useRef(null)
  useEffect(() => () => active.current?.abort(), [])

  function saveExamples(value) {
    try {
      if (value) localStorage.setItem(PROFILE_KEY, value)
      else localStorage.removeItem(PROFILE_KEY)
      setNotice(value ? 'Writing samples saved on this device.' : 'Writing samples cleared.')
    } catch {
      setNotice('This browser blocked local storage. You can still use these samples in this session.')
    }
  }

  async function generate(event) {
    event.preventDefault()
    if (active.current) return
    if (examples.trim().length < 10 || brief.trim().length < 3) {
      setNotice('Add a few lines of writing samples and a short post brief.')
      return
    }

    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setCaption('')
    saveExamples(examples.trim())
    try {
      const response = await fetch(API_BASE + '/api/write-caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Caption-Access': access.trim() },
        body: JSON.stringify({ examples, brief }),
        signal: controller.signal,
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || typeof result.caption !== 'string') {
        throw new Error(typeof result.detail === 'string' ? result.detail : 'Caption generation failed. Try again.')
      }
      setCaption(result.caption)
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error.message)
    } finally {
      active.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(caption)
      setNotice('Caption copied.')
    } catch {
      setNotice('Select the caption text to copy it manually.')
    }
  }

  return <ToolPage title="Caption Writer" onBack={onBack}>
    <form onSubmit={generate} className="space-y-4">
      <fieldset disabled={busy} className={panel}>
        <label className="block font-bold">Your writing samples
          <textarea className={field} rows="4" required minLength="10" maxLength="6000" value={examples}
            placeholder="Paste a few lines from your best-performing posts." onChange={(event) => setExamples(event.target.value)} />
        </label>
        <p className="mb-3 text-sm">Samples are saved in this browser and sent to Google Gemini when you generate a caption.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={action} disabled={examples.trim().length < 10} onClick={() => saveExamples(examples.trim())}>Save samples</button>
          <button type="button" className={action} onClick={() => { setExamples(''); saveExamples('') }}>Clear samples</button>
        </div>
      </fieldset>
      <fieldset disabled={busy} className={panel}>
        <label className="block font-bold">What is the new post about?
          <textarea className={field} rows="3" required minLength="3" maxLength="1500" value={brief}
            placeholder="Include the platform and any details you want in the caption." onChange={(event) => setBrief(event.target.value)} />
        </label>
        <label className="mt-3 block font-bold">Site access code
          <input className={field} type="password" required value={access} onChange={(event) => setAccess(event.target.value)} />
        </label>
      </fieldset>
      <button className={action + ' w-full'} disabled={busy}>{busy ? 'Writingâ€¦' : 'Write caption'}</button>
    </form>
    <p role="status" className="mt-4 text-sm">{busy ? "Waiting for Gemini. This can take about a minute." : notice}</p>
    {caption && <section className={panel + ' mt-4'}>
      <p className="mb-4 whitespace-pre-wrap break-words">{caption}</p>
      <button type="button" className={action} onClick={copy}>Copy caption</button>
    </section>}
  </ToolPage>
}
