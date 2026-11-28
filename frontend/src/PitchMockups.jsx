import { useState } from 'react'

export default function PitchMockups() {
  const [showExitToast, setShowExitToast] = useState(false)

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const keypadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

  return (
    <div className="min-h-screen w-full flex flex-col bg-light-surface text-light-on-surface relative font-sans">
      
      {showExitToast && (
        <div className="fixed top-16 right-6 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-light-secondary text-[22px]">menu_book</span>
          <span className="font-semibold text-base text-light-on-surface">Wellness Journal — Multi-Channel Access (Pitch Mockups)</span>
        </div>
        <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[40px] px-3 rounded-md border border-light-outline hover:bg-gray-50 transition-colors">
          <span className="material-symbols-outlined text-[18px]">close</span>
          <span className="text-sm font-semibold">Quick Exit</span>
        </button>
      </header>

      <main className="flex-1 p-8 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* 1. USSD Feature Phone Mockup */}
        <section className="p-6 rounded-xl bg-white border border-light-outline-variant flex flex-col items-center gap-4 shadow-sm">
          <div className="w-full flex items-center justify-between">
            <h2 className="text-xl font-bold text-light-on-surface">1. USSD Offline Access (*808#)</h2>
            <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">No Internet Needed</span>
          </div>

          {/* Classic Feature Phone Frame */}
          <div className="w-72 rounded-xl bg-gray-800 p-4 flex flex-col gap-4 border-4 border-gray-500 shadow-xl mt-4">
            <div className="text-center text-xs font-semibold text-gray-300 tracking-widest">NOKIA</div>

            {/* LCD Screen */}
            <div className="p-4 rounded-md bg-[#d1fae5] text-[#065f46] font-mono text-sm flex flex-col gap-2 border-2 border-gray-900 shadow-inner">
              <div>Shukta (*808#)</div>
              <div>1. Amharic (አማርኛ)</div>
              <div>2. English</div>
              <div>3. Afaan Oromo</div>
              <div className="pt-2 border-t border-[#065f46]/20 mt-1">
                What happened?
                <br />1. Physical
                <br />2. Online
                <br />3. Harassment
              </div>
              <div className="pt-2 font-bold">Reply: 2_</div>
            </div>

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2 text-center font-mono text-sm text-white">
              {keypadKeys.map(key => (
                <div key={key} className="py-2 rounded bg-gray-600 border-b-2 border-gray-900 cursor-pointer active:bg-gray-500">
                  {key}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Telegram Bot Mockup */}
        <section className="p-6 rounded-xl bg-white border border-light-outline-variant flex flex-col items-center gap-4 shadow-sm">
          <div className="w-full flex items-center justify-between">
            <h2 className="text-xl font-bold text-light-on-surface">2. Telegram Support Bot</h2>
            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">Low-Bandwidth Chat</span>
          </div>

          <div className="w-full max-w-sm rounded-xl bg-gray-50 border border-light-outline-variant overflow-hidden flex flex-col mt-4 shadow-md">
            {/* Chat Header */}
            <div className="px-4 py-3 bg-light-primary text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">smart_toy</span>
              <div>
                <div className="font-semibold text-base">Wellness Journal Bot</div>
                <div className="text-xs opacity-90">Encrypted • @wellness_et_bot</div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="p-4 flex flex-col gap-3 min-h-[300px]">
              {/* User Message */}
              <div className="self-end max-w-[85%] p-3 rounded-lg bg-light-primary text-white flex flex-col gap-1 shadow-sm">
                <span className="text-xs opacity-90">Forwarded message</span>
                <p className="text-sm">
                  "If you don't send 5,000 ETB tonight, I will post these photos to your family group."
                </p>
              </div>

              {/* Bot Message */}
              <div className="self-start max-w-[85%] p-3 rounded-lg bg-white border border-light-outline-variant text-light-on-surface flex flex-col gap-2 shadow-sm">
                <p className="text-sm">
                  Thank you for sharing this safely. Your report and evidence have been recorded and referred to <strong>EWLA Sidama</strong>.
                </p>
                <div className="p-2 rounded bg-blue-50 border border-dashed border-light-primary font-mono text-sm font-bold text-light-primary text-center">
                  Case Code: SHK-4821-93
                </div>
                <p className="text-xs text-gray-500">
                  Write this code down. You can delete this chat anytime for your safety.
                </p>
              </div>
            </div>
          </div>
        </section>

      </main>
    </div>
  )
}
