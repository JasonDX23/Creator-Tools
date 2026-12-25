import { useState } from 'react'
import { Zip, ZipPassThrough } from 'fflate'
import BatchMedia from '../components/BatchMedia'
import { field } from '../components/ToolPage'

async function resizePhoto(file, maxEdge, type, quality) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Cannot open this photo. Try a JPEG, PNG, or WebP file.')
  }
  const canvas = document.createElement('canvas')
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Unable to allocate an image canvas.')
    if (type === 'jpeg') {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/' + type, quality / 100))
    if (!blob || blob.type !== 'image/' + type) throw new Error('This browser cannot export the selected format.')
    return {
      blob,
      name: file.name.replace(/\.[^.]+$/, '') + '.' + (type === 'jpeg' ? 'jpg' : 'webp'),
      detail: canvas.width + ' × ' + canvas.height + ' · ' + Math.ceil(blob.size / 1024) + ' KB (original ' + Math.ceil(file.size / 1024) + ' KB)',
    }
  } finally {
    bitmap.close()
    canvas.width = canvas.height = 0
  }
}

async function downloadZip(jobs) {
  const { promise, resolve, reject } = Promise.withResolvers()
  const chunks = []
  const archive = new Zip((error, chunk, final) => {
    if (error) reject(error)
    else {
      chunks.push(chunk)
      if (final) resolve(new Blob(chunks, { type: 'application/zip' }))
    }
  })
  const build = async () => {
    for (const [index, job] of jobs.entries()) {
      const entry = new ZipPassThrough((index + 1) + '-' + job.name.replace(/[/\\]/g, '_'))
      archive.add(entry)
      entry.push(new Uint8Array(await job.blob.arrayBuffer()), true)
    }
    archive.end()
  }
  const [blob] = await Promise.all([promise, build()])
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'resized-photos.zip'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export default function PhotoBatch({ onBack }) {
  const [edge, setEdge] = useState('1600')
  const [quality, setQuality] = useState(80)
  const [type, setType] = useState('jpeg')
  return <BatchMedia title="Batch Photo Resize" onBack={onBack} accept="image/*"
    description="Resize and compress photos on this device. JPEG fills transparent areas with white."
    settings={<div className="space-y-3">
      <label className="block font-bold">Maximum long edge (px)
        <input className={field} required type="number" min="1" max="4096" value={edge} onChange={(event) => setEdge(event.target.value)} />
      </label>
      <label className="block font-bold">Output format
        <select className={field} value={type} onChange={(event) => setType(event.target.value)}>
          <option value="jpeg">JPEG</option><option value="webp">WebP</option>
        </select>
      </label>
      <label className="block font-bold">Quality {quality}%
        <input className="mt-2 w-full" type="range" min="20" max="100" value={quality} onChange={(event) => setQuality(Number(event.target.value))} />
      </label>
    </div>}
    openProcessor={async () => ({ process: (file) => resizePhoto(file, Number(edge), type, quality) })}
    downloadBatch={downloadZip}
  />
}
