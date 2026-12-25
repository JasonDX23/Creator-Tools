import { useState } from 'react'
import BatchMedia from '../components/BatchMedia'
import { field } from '../components/ToolPage'

const FORMATS = ['mp4', 'mov', 'mkv', 'webm', 'avi']

export default function VideoConverter({ onBack }) {
  const [format, setFormat] = useState('mp4')
  return <BatchMedia title="Video Converter" onBack={onBack}
    accept="video/*,.mov,.mkv,.avi,.m4v,.flv,.wmv,.mpeg,.mpg,.3gp,.ts,.mts"
    description="Select one or more videos. Files are processed one at a time on this device. Keep this tab open until the batch finishes."
    settings={<label className="block font-bold">Convert to
      <select className={field} value={format} onChange={(event) => setFormat(event.target.value)}>
        {FORMATS.map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}
      </select>
    </label>}
    openProcessor={async (signal) => {
      const { openVideoProcessor } = await import('../lib/browserConvert')
      signal.throwIfAborted()
      return openVideoProcessor(format, signal)
    }}
  />
}
