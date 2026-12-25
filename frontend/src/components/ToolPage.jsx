export const panel = 'rounded-card border-[3px] border-ink bg-cream p-4 shadow-hard'
export const field = 'mt-2 w-full rounded-tile border-2 border-ink bg-white p-2 text-base'
export const action = 'press-el inline-flex min-h-11 items-center justify-center rounded-tile border-2 border-ink bg-yolk px-4 py-2 font-display font-bold shadow-hard-sm disabled:opacity-50'

export default function ToolPage({ title, onBack, children }) {
  return (
    <main className="mx-auto min-h-screen max-w-md bg-mint px-5 pb-10 pt-6">
      <header className="mb-6 flex items-center gap-4">
        <button type="button" onClick={onBack} aria-label="Back to tools" className={action}>←</button>
        <h1 className="font-display text-2xl font-bold">{title}</h1>
      </header>
      {children}
    </main>
  )
}
