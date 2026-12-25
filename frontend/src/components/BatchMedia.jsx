import { useEffect, useRef, useState } from 'react'
import ToolPage, { action, field, panel } from './ToolPage'

export default function BatchMedia({ title, onBack, accept, description, settings, openProcessor, downloadBatch, labels = {} }) {
  const [jobs, setJobs] = useState([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const urls = useRef(new Set())
  const run = useRef(null)

  useEffect(() => {
    const objectUrls = urls.current
    return () => {
      run.current?.abort()
      objectUrls.forEach((url) => URL.revokeObjectURL(url))
      objectUrls.clear()
    }
  }, [])

  function pick(event) {
    urls.current.forEach((url) => URL.revokeObjectURL(url))
    urls.current.clear()
    setNotice('')
    setJobs(Array.from(event.target.files, (file) => ({ file })))
  }

  async function start(event) {
    event.preventDefault()
    if (run.current) return
    const controller = new AbortController()
    run.current = controller
    const { signal } = controller
    setBusy(true)
    setNotice('')
    const pending = jobs.filter((job) => !job.url)
    let processor
    try {
      processor = await openProcessor(signal)
      for (const job of pending) {
        if (signal.aborted) break
        const update = (result) => {
          if (!signal.aborted) setJobs((current) => current.map((item) => item.file === job.file ? { file: job.file, ...result } : item))
        }
        update({ status: 'ProcessingÃ¢â‚¬Â¦' })
        try {
          const result = await processor.process(job.file, (progress) => update({ status: progress }))
          if (signal.aborted) break
          const url = URL.createObjectURL(result.blob)
          urls.current.add(url)
          update({ ...result, url })
        } catch (error) {
          update({ error: error.message || String(error) })
        }
      }
    } catch (error) {
      if (!signal.aborted) setNotice(error.message || String(error))
    } finally {
      processor?.close?.()
      run.current = null
      if (!signal.aborted) setBusy(false)
    }
  }

  function resetResults() {
    urls.current.forEach((url) => URL.revokeObjectURL(url))
    urls.current.clear()
    setJobs((current) => current.map(({ file }) => ({ file })))
  }

  const ready = jobs.filter((job) => job.url)
  return (
    <ToolPage title={title} onBack={onBack}>
      <form onSubmit={start} className="space-y-4">
        <div className={panel}>
          <label className="block font-bold">{labels.choose || 'Choose files'}
            <input multiple type="file" accept={accept} onChange={pick} disabled={busy} className={field} />
          </label>
          <p className="mt-2 text-sm">{description}</p>
        </div>
        <fieldset disabled={busy} className={panel} onChange={resetResults}>{settings}</fieldset>
        <button className={action + ' w-full'} disabled={busy || jobs.length === ready.length}>
          {busy ? (labels.working || 'Processing batch…') : jobs.some((job) => job.error) ? 'Retry failed files' : (labels.start || 'Process files')}
        </button>
      </form>
      <p role="status" className="mt-4 text-sm">{notice || (jobs.length > 0 ? ready.length + ' of ' + jobs.length + ' ready' : '')}</p>
      {downloadBatch && ready.length > 1 && !busy && (
        <button className={action + ' my-3'} onClick={() => downloadBatch(ready).catch((error) => setNotice(error.message))}>{labels.downloadAll || 'Download ready files as ZIP'}</button>
      )}
      <ul className="mt-3 space-y-3">
        {jobs.map((job, index) => (
          <li key={index} className={panel}>
            <p className="break-all font-bold">{job.file.name}</p>
            {job.url ? <>
              <p className="my-2 text-sm">{job.detail}</p>
              <a className={action} href={job.url} download={job.name}>Download</a>
            </> : <p className="text-sm" role={job.error ? 'alert' : undefined}>{job.error || job.status || 'Queued'}</p>}
          </li>
        ))}
      </ul>
    </ToolPage>
  )
}
