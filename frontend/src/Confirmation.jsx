import { useState } from 'react'

export default function Confirmation() {
  const [showExitToast, setShowExitToast] = useState(false)
  const [copied, setCopied] = useState(false)
  
  // For the demo, we hardcode the code. 
  // In the real app, this would be passed via state or URL from the form submission.
  const caseCode = 'SHK-4821-93'

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(caseCode).catch(() => {})
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-between bg-light-surface text-light-on-surface relative">
      
      {/* Quick Exit Toast */}
      {showExitToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-light-secondary text-[22px]">menu_book</span>
          <span className="font-semibold text-base">Wellness Journal</span>
        </div>
        <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[48px] px-3 rounded-md border border-light-outline hover:bg-gray-50">
          <span className="material-symbols-outlined text-[18px]">close</span>
          <span className="text-sm font-semibold">Quick Exit</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8 flex flex-col justify-center items-center text-center gap-6">
        
        {/* Success Checkmark */}
        <div className="w-20 h-20 rounded-full bg-green-100 text-green-700 flex items-center justify-center">
          <span className="material-symbols-outlined text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
        </div>

        <h1 className="text-2xl font-bold text-light-on-surface text-balance">
          Your report is safely recorded.
        </h1>

        {/* Code Box */}
        <div className="w-full p-6 rounded-lg border-2 border-dashed border-light-primary bg-white flex items-center justify-between gap-2">
          <span className="font-mono text-3xl font-bold text-light-primary tracking-wide">
            {caseCode}
          </span>
          <button 
            onClick={handleCopy}
            className="min-h-[48px] px-3 rounded-md bg-light-surface-container-low text-light-primary hover:bg-gray-200 flex items-center gap-1 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">content_copy</span>
            <span className="text-sm font-semibold">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {/* Warning Alert */}
        <div className="w-full text-left flex items-start gap-2 p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
          <span className="material-symbols-outlined text-light-secondary text-[20px] mt-0.5">warning</span>
          <p className="text-sm text-light-on-surface leading-relaxed">
            Take a screenshot of this code or write it down. We cannot recover it if you lose it.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-4 pb-6 pt-2">
        <a href="/" className="w-full min-h-[48px] flex items-center justify-center px-6 py-3 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700 transition-colors">
          Return to Home
        </a>
      </footer>
    </div>
  )
}
