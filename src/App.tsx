import {
  BookOpen,
  Check,
  Copy,
  Delete,
  Hand,
  Info,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { HandCamera } from './components/HandCamera'
import { SignVisual } from './components/SignVisual'
import {
  getSignList,
  type SignCategory,
  type SignGuide,
  type SignSystem,
} from './data/signs'
import {
  createSampleFromHands,
  loadCustomSamples,
  saveCustomSamples,
  type CustomSample,
} from './utils/customTrainer'
import type { Landmark } from './utils/handGeometry'

export default function App() {
  const [system, setSystem] = useState<SignSystem>('SIBI')
  const [category, setCategory] = useState<SignCategory>('LETTERS')
  const [activeTab, setActiveTab] = useState<'practice' | 'calibrate'>('practice')

  const [selectedLabel, setSelectedLabel] = useState<string>('A')
  const [mastered, setMastered] = useState<Record<string, boolean>>({})
  const [autoAppend, setAutoAppend] = useState(true)
  const [composedText, setComposedText] = useState('')
  const [copied, setCopied] = useState(false)

  const [customSamples, setCustomSamples] = useState<CustomSample[]>(() => loadCustomSamples())
  const [calibrateNotice, setCalibrateNotice] = useState<string | null>(null)
  const [isRecordingBurst, setIsRecordingBurst] = useState(false)
  const latestHandsRef = useRef<Landmark[][]>([])

  const signs = useMemo(() => getSignList(system, category), [system, category])

  const selectedSign: SignGuide | undefined = useMemo(() => {
    return signs.find((s) => s.label === selectedLabel) ?? signs[0]
  }, [signs, selectedLabel])

  const handleSystemChange = (next: SignSystem) => {
    setSystem(next)
    setCalibrateNotice(null)
  }

  const handleCategoryChange = (next: SignCategory) => {
    setCategory(next)
    const nextList = getSignList(system, next)
    if (nextList.length > 0 && !nextList.some((s) => s.label === selectedLabel)) {
      setSelectedLabel(nextList[0].label)
    }
  }

  const handleStableCommit = useCallback((label: string) => {
    setComposedText((prev) => prev + label)
  }, [])

  const handleTargetMatched = useCallback(
    (label: string) => {
      const key = `${system}:${label}`
      setMastered((prev) => ({ ...prev, [key]: true }))
    },
    [system],
  )

  const handleSpeak = () => {
    if (!composedText.trim() || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(composedText.trim())
    utter.lang = 'id-ID'
    utter.rate = 0.95
    window.speechSynthesis.speak(utter)
  }

  const handleCopy = async () => {
    if (!composedText) return
    try {
      await navigator.clipboard.writeText(composedText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Ignore clipboard permission errors
    }
  }

  const handleRecordSample = () => {
    if (!selectedSign || isRecordingBurst) return
    if (latestHandsRef.current.length === 0) {
      setCalibrateNotice('Nyalakan kamera dan arahkan tangan terlebih dahulu sebelum merekam kalibrasi.')
      return
    }

    setIsRecordingBurst(true)
    const collected: CustomSample[] = []
    let ticks = 0

    const interval = window.setInterval(() => {
      ticks += 1
      const hands = latestHandsRef.current
      if (hands.length > 0) {
        const sample = createSampleFromHands(system, selectedSign.label, hands)
        if (sample) collected.push(sample)
      }

      if (ticks >= 5) {
        window.clearInterval(interval)
        setIsRecordingBurst(false)
        if (collected.length > 0) {
          setCustomSamples((prev) => {
            const updated = [...prev, ...collected]
            saveCustomSamples(updated)
            return updated
          })
          setCalibrateNotice(
            `${collected.length} sampel "${selectedSign.label}" (${system}, ${collected[0].handsCount} tangan) berhasil direkam! Coba arahkan tanganmu sekarang.`,
          )
        }
      }
    }, 110)
  }

  const handleClearLabelSamples = (label: string) => {
    const updated = customSamples.filter((s) => !(s.system === system && s.label === label))
    setCustomSamples(updated)
    saveCustomSamples(updated)
    setCalibrateNotice(`Sampel kalibrasi "${label}" (${system}) telah dihapus.`)
  }

  const handleResetAllSamples = () => {
    setCustomSamples([])
    saveCustomSamples([])
    setCalibrateNotice('Semua data kalibrasi telah direset ke deteksi bawaan.')
  }

  const samplesForSelected = selectedSign
    ? customSamples.filter((s) => s.system === system && s.label === selectedSign.label).length
    : 0

  const masteredCount = signs.filter((s) => mastered[`${system}:${s.label}`]).length

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Hand className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">SapaIsyarat</h1>
              <p className="text-xs text-slate-400">
                Deteksi & Belajar Huruf/Angka SIBI & BISINDO
              </p>
            </div>
          </div>

          {/* System & Category Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
              {(['SIBI', 'BISINDO'] as SignSystem[]).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => handleSystemChange(sys)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    system === sys
                      ? 'bg-cyan-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sys}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
              {(
                [
                  { id: 'LETTERS', label: 'Huruf A–Z' },
                  { id: 'NUMBERS', label: 'Angka 0–9' },
                  { id: 'ALL', label: 'Semua' },
                ] as { id: SignCategory; label: string }[]
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    category === cat.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left Column: Camera + Word Builder */}
        <section className="space-y-5 lg:col-span-7">
          <HandCamera
            system={system}
            category={category}
            customSamples={customSamples}
            autoAppend={autoAppend}
            targetLabel={selectedSign?.label ?? null}
            latestHandsRef={latestHandsRef}
            onStableCommit={handleStableCommit}
            onTargetMatched={handleTargetMatched}
          />

          {/* Word Builder / Communication Output */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white">Rangkai Kata & Suara</h2>
                <p className="text-xs text-slate-400">
                  Tahan gestur stabil ~1 detik untuk menambahkan huruf/angka otomatis.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAppend}
                  onChange={(e) => setAutoAppend(e.target.checked)}
                  className="h-4 w-4 accent-cyan-500 rounded"
                />
                Auto-ketik
              </label>
            </div>

            <div className="mt-3 min-h-[72px] rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 font-mono text-2xl font-bold tracking-widest text-cyan-200 break-all">
              {composedText || (
                <span className="font-sans text-sm font-normal tracking-normal text-slate-500">
                  Hasil ejaan isyarat akan muncul di sini...
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSpeak}
                disabled={!composedText.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition cursor-pointer disabled:opacity-40"
              >
                <Volume2 className="h-4 w-4" />
                Bacakan Suara
              </button>
              <button
                type="button"
                onClick={() => setComposedText((p) => p + ' ')}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition cursor-pointer"
              >
                + Spasi
              </button>
              <button
                type="button"
                onClick={() => setComposedText((p) => p.slice(0, -1))}
                disabled={!composedText}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition cursor-pointer disabled:opacity-40"
              >
                <Delete className="h-3.5 w-3.5" />
                Hapus
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!composedText}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition cursor-pointer disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Tersalin' : 'Salin'}
              </button>
              <button
                type="button"
                onClick={() => setComposedText('')}
                disabled={!composedText}
                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition cursor-pointer disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Practice Guide & Calibration */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            {/* Tabs */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('practice')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeTab === 'practice'
                      ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Latihan & Panduan
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('calibrate')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeTab === 'calibrate'
                      ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Kalibrasi ({customSamples.length})
                </button>
              </div>
              <span className="text-xs font-medium text-emerald-400">
                {masteredCount}/{signs.length} dikuasai
              </span>
            </div>

            {activeTab === 'practice' && selectedSign && (
              <div className="mt-4 space-y-4">
                {/* Selected Target Card with Visual Example */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
                    <SignVisual
                      system={system}
                      label={selectedSign.label}
                      className="h-36 w-full shrink-0 sm:h-32 sm:w-36"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-lg font-extrabold text-amber-300">
                          {selectedSign.label}
                        </span>
                        <span className="text-sm font-bold text-white">
                          ({selectedSign.category === 'NUMBERS' ? 'Angka' : 'Huruf'})
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                          {system}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                          {selectedSign.handsRequired} Tangan
                        </span>
                        {selectedSign.isDynamic && (
                          <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                            Gerak
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {selectedSign.instruction}
                      </p>
                    </div>
                  </div>

                  {/* Quick Calibration Button */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                    <span className="text-[11px] text-slate-400">
                      Sampel kalibrasi &quot;{selectedSign.label}&quot;: <strong className="text-slate-200">{samplesForSelected}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleRecordSample}
                        disabled={isRecordingBurst}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30 transition cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="h-3 w-3" />
                        {isRecordingBurst ? 'Merekam 5x...' : 'Kalibrasi Pose Ini (5x)'}
                      </button>
                      {samplesForSelected > 0 && (
                        <button
                          type="button"
                          onClick={() => handleClearLabelSamples(selectedSign.label)}
                          className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] text-slate-400 hover:text-rose-300 transition cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>

                  {calibrateNotice && (
                    <div className="mt-2.5 rounded-lg bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-200">
                      {calibrateNotice}
                    </div>
                  )}
                </div>

                {/* Grid of Letters / Numbers */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                    <span>Pilih target untuk dipraktikkan:</span>
                    {system === 'BISINDO' && (
                      <span className="text-[11px] text-pink-300">2T = 2 Tangan</span>
                    )}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-7">
                    {signs.map((item) => {
                      const isSelected = selectedSign.label === item.label
                      const isDone = Boolean(mastered[`${system}:${item.label}`])
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setSelectedLabel(item.label)
                            setCalibrateNotice(null)
                          }}
                          className={`relative flex h-11 flex-col items-center justify-center rounded-xl border text-sm font-bold transition cursor-pointer ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200 shadow-sm'
                              : isDone
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.handsRequired === 2 && (
                            <span className="text-[8px] font-semibold leading-none text-pink-300">
                              2T
                            </span>
                          )}
                          {isDone && (
                            <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'calibrate' && (
              <div className="mt-4 space-y-4 text-xs leading-relaxed text-slate-300">
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-amber-200">
                  <p className="font-semibold">Kenapa ada fitur Kalibrasi?</p>
                  <p className="mt-1 text-amber-100/90">
                    Bentuk tangan setiap orang dan variasi BISINDO antar daerah bisa sedikit berbeda. Dengan tombol <strong>Rekam Pose Ini</strong> di tab Latihan, browser menyimpan koordinat 21 sendi tanganmu secara lokal (KNN) agar deteksi makin akurat — termasuk untuk gestur 2 tangan!
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Total Sampel Tersimpan</span>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-cyan-300">
                      {customSamples.length} sampel
                    </span>
                  </div>
                  <p className="mt-1 text-slate-400">
                    Disimpan 100% di <code>localStorage</code> browser kamu.
                  </p>
                  {customSamples.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetAllSamples}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Semua Kalibrasi
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Info className="h-4 w-4 text-cyan-400" />
                    Perbedaan Singkat SIBI vs BISINDO
                  </div>
                  <p className="text-slate-400">
                    <strong className="text-slate-200">SIBI</strong> (Sistem Isyarat Bahasa Indonesia) adalah standar resmi pendidikan SLB dan memakai <strong>1 tangan</strong> untuk abjad A–Z dan angka 0–9.
                  </p>
                  <p className="text-slate-400">
                    <strong className="text-slate-200">BISINDO</strong> (Bahasa Isyarat Indonesia) adalah bahasa alami komunitas Tuli sehari-hari di Indonesia yang banyak memakai <strong>2 tangan</strong> (misalnya huruf A, B, D, G, H, K, M, N, T, X, Y dan angka 6–9).
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  )
}
