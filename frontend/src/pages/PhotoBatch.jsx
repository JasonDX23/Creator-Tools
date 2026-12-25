import { useState } from 'react'
import { Zip, ZipPassThrough } from 'fflate'
import BatchMedia from '../components/BatchMedia'
import { field } from '../components/ToolPage'

const QUALITY = { balanced: 0.8, smaller: 0.55 }

async function compressPhoto(file, quality) {
  const isJpeg = file.type === 'image/jpeg' || (/\.jpe?g$/i.test(file.name) && !file.type)
  const type = isJpeg ? 'image/jpeg' : 'image/webp'
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Cannot open this photo. Try a JPEG, PNG, or WebP file.')
  }
  const canvas = document.createElement('canvas')
  try {
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This photo is too large for your browser to open.')
    context.drawImage(bitmap, 0, 0)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality))
    if (!blob || blob.type !== type) throw new Error('This browser could not compress this photo.')
    if (blob.size >= file.size) {
      return { blob: file, name: file.name, detail: 'Already small. Original photo kept.' }
    }
    const saved = Math.round((1 - blob.size / file.size) * 100)
    return {
      blob,
      name: file.name.replace(/\.[^.]+$/, '') + (isJpeg ? '.jpg' : '.webp'),
      detail: saved > 0 ? saved + '% smaller' : 'Slightly smaller',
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
  link.download = 'compressed-photos.zip'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export default function PhotoBatch({ onBack }) {
  const [quality, setQuality] = useState('balanced')
  return <BatchMedia title="Compress Photos" onBack={onBack} accept="image/jpeg,image/png,image/webp"
    description="Make several photos take up less space while keeping them the same dimensions."
    labels={{
      choose: 'Choose photos',
      start: 'Compress photos',
      working: 'Compressing photos…',
      downloadAll: 'Download all photos (ZIP)',
    }}
    settings={<label className="block font-bold">Photo quality
      <select className={field} value={quality} onChange={(event) => setQuality(event.target.value)}>
        <option value="balanced">Balanced (recommended)</option>
        <option value="smaller">Smaller files</option>
      </select>
    </label>}
    openProcessor={async () => ({ process: (file) => compressPhoto(file, QUALITY[quality]) })}
    downloadBatch={downloadZip}
  />
}
