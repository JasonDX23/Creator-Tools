import { FFmpeg } from '@ffmpeg/ffmpeg'
import coreURL from '@ffmpeg/core?url'
import wasmURL from '@ffmpeg/core/wasm?url'

const MIME_TYPES = {
  mp4: 'video/mp4', mov: 'video/quicktime', mkv: 'video/x-matroska',
  webm: 'video/webm', avi: 'video/x-msvideo',
}

export async function openVideoProcessor(format, signal) {
  const ffmpeg = new FFmpeg()
  const terminate = () => ffmpeg.terminate()
  const close = () => {
    signal.removeEventListener('abort', terminate)
    terminate()
  }
  signal.addEventListener('abort', terminate, { once: true })
  try {
    await ffmpeg.load({ coreURL, wasmURL })
  } catch {
    close()
    throw new Error('The video engine could not start. Retry or try a different browser.')
  }

  async function process(file, report) {
    const input = 'source'
    const output = 'converted.' + format
    const streams = []
    const probeLog = ({ message }) => {
      const match = message.match(/Stream #(0:\d+).*?: (Video|Audio): (\w+)(.*)/)
      if (match) streams.push({ index: match[1], type: match[2], codec: match[3], details: match[4] })
    }
    let phase = ''
    const progress = ({ progress }) => {
      if (phase && Number.isFinite(progress) && progress > 0 && progress < 1) {
        report(phase + ' ' + Math.round(progress * 100) + '%')
      }
    }

    ffmpeg.on('progress', progress)
    try {
      report('Reading video…')
      const data = new Uint8Array(await file.arrayBuffer())
      signal.throwIfAborted()
      await ffmpeg.writeFile(input, data)
      ffmpeg.on('log', probeLog)
      try {
        await ffmpeg.exec(['-hide_banner', '-i', input])
      } finally {
        ffmpeg.off('log', probeLog)
      }
      const video = streams.find((stream) => stream.type === 'Video' && !stream.details.includes('(attached pic)'))
      if (!video) throw new Error('No readable video stream was found.')
      const audioStreams = streams.filter((stream) => stream.type === 'Audio')
      const audio = audioStreams.find((stream) => stream.codec !== 'apac')

      const base = ['-hide_banner', '-nostdin', '-y', '-i', input, '-map', video.index]
      if (audio) base.push('-map', audio.index)
      const flags = ['mp4', 'mov'].includes(format) ? ['-movflags', '+faststart'] : []
      const run = (codecs, label) => {
        phase = label
        report(label + '…')
        return ffmpeg.exec([...base, ...codecs, ...flags, output])
      }
      let exitCode = 1
      const canCopy = format === 'mp4' && video.codec === 'h264' && /\byuvj?420p\b/.test(video.details)
      if (canCopy) {
        exitCode = await run(['-c:v', 'copy', '-c:a', audio?.codec === 'aac' ? 'copy' : 'aac'], 'Repackaging')
      }
      if (exitCode !== 0) {
        const codecs = format === 'webm'
          ? ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '5', '-crf', '32', '-b:v', '0', '-c:a', 'libopus']
          : ['-c:v', 'libx264', '-preset', format === 'mp4' ? 'superfast' : 'veryfast', '-crf', '23', '-c:a', 'aac']
        exitCode = await run([...codecs, '-pix_fmt', 'yuv420p'], 'Encoding')
      }
      if (exitCode !== 0) throw new Error('This video could not be converted on this device.')
      const converted = await ffmpeg.readFile(output)
      if (converted.length === 0) throw new Error('The converted video is empty.')
      return {
        blob: new Blob([converted], { type: MIME_TYPES[format] }),
        name: file.name.replace(/\.[^.]+$/, '') + '.' + format,
        detail: audioStreams.length && !audio ? 'Ready · source audio codec is unsupported' : 'Ready',
      }
    } finally {
      ffmpeg.off('progress', progress)
      if (!signal.aborted) await Promise.allSettled([ffmpeg.deleteFile(input), ffmpeg.deleteFile(output)])
    }
  }

  return { process, close }
}
