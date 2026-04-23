'use client'
import { Html } from '@react-three/drei'

export function TunnelSections() {
  return (
    <group>
      {/* 01 Capture */}
      <Html position={[-15, 5, -150]} transform distanceFactor={15}>
        <div className="w-[800px] p-12 bg-black/90 border border-white/10 rounded-sm text-white shadow-[0_0_100px_rgba(124,92,252,0.1)] backdrop-blur-md">
          <div className="text-[#7C5CFC] font-mono text-xl tracking-[0.3em] font-bold mb-4">01 / CAPTURE</div>
          <h2 className="text-8xl font-bold mb-6 tracking-tighter" style={{ fontFamily: 'var(--font-inter)' }}>Real-time.<br/>Verbatim.</h2>
          <p className="text-3xl text-white/50 leading-relaxed font-light">No more missing details. Capture verbatim transcripts in real-time using state-of-the-art WebSockets.</p>
        </div>
      </Html>

      {/* 02 Process */}
      <Html position={[15, -5, -250]} transform distanceFactor={15}>
        <div className="w-[800px] p-12 bg-black/90 border border-white/10 rounded-sm text-white shadow-[0_0_100px_rgba(124,92,252,0.1)] backdrop-blur-md">
          <div className="text-[#7C5CFC] font-mono text-xl tracking-[0.3em] font-bold mb-4">02 / PROCESS</div>
          <h2 className="text-8xl font-bold mb-6 tracking-tighter" style={{ fontFamily: 'var(--font-inter)' }}>Structured by AI.</h2>
          <p className="text-3xl text-white/50 leading-relaxed font-light">Instant Cornell notes and flashcards. Our processing pipeline transforms raw verbatim text into pristine knowledge graphs.</p>
        </div>
      </Html>

      {/* 03 Master */}
      <Html position={[-10, 5, -350]} transform distanceFactor={15}>
        <div className="w-[800px] p-12 bg-black/90 border border-white/10 rounded-sm text-white shadow-[0_0_100px_rgba(124,92,252,0.1)] backdrop-blur-md">
          <div className="text-[#7C5CFC] font-mono text-xl tracking-[0.3em] font-bold mb-4">03 / MASTER</div>
          <h2 className="text-8xl font-bold mb-6 tracking-tighter" style={{ fontFamily: 'var(--font-inter)' }}>Never forget.</h2>
          <p className="text-3xl text-white/50 leading-relaxed font-light">Spaced repetition built in. We tell you what you're about to forget, right before you forget it.</p>
        </div>
      </Html>

      {/* 04 CTA / Footer */}
      <Html position={[0, 0, -450]} transform distanceFactor={20} center>
        <div className="flex flex-col items-center text-white p-24 w-[1400px] text-center bg-[#050505]/95 border border-white/10 shadow-[0_0_200px_rgba(124,92,252,0.15)] relative overflow-hidden">
          
          <h2 className="text-[140px] font-black mb-8 tracking-tighter leading-none" style={{ fontFamily: 'var(--font-inter)' }}>Built to remember.</h2>
          <p className="text-3xl text-white/40 mb-20 max-w-4xl font-light">Join the top 1% of students treating their coursework like actionable data. Claim your early access spot.</p>
          
          <div className="flex gap-4 mb-32 relative z-10 w-full max-w-3xl">
            <input type="email" placeholder="name@university.edu" className="flex-1 px-12 py-8 bg-transparent border-2 border-white/20 text-3xl outline-none focus:border-white transition-colors placeholder:text-white/20 font-mono" />
            <button className="px-16 py-8 bg-white text-black font-bold text-3xl transition-colors uppercase tracking-[0.2em] hover:bg-white/80 shrink-0">
              Join Waitlist
            </button>
          </div>

          <div className="w-full h-[2px] bg-white/10 mb-16" />
          
          <div className="w-full flex justify-between items-center text-white/30 text-2xl font-mono uppercase tracking-[0.1em]">
            <div className="flex gap-12">
              <a href="#" className="hover:text-white transition-colors">Twitter</a>
              <a href="#" className="hover:text-white transition-colors">GitHub</a>
              <a href="#" className="hover:text-white transition-colors">Discord</a>
            </div>
            <div className="flex gap-12">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
            </div>
            <div>
              © 2026 RETENIR INC.
            </div>
          </div>
        </div>
      </Html>
    </group>
  )
}
