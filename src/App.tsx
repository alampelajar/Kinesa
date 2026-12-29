import {
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Delete,
  Hand,
  MessageSquareHeart,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BantuBicara } from './components/BantuBicara'
import { HandCamera } from './components/HandCamera'
import { KamusKuis } from './components/KamusKuis'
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

type AppMode = 'practice' | 'communicate' | 'dictionary'

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kinesa_theme') === 'dark'
    } catch {
      return false
    }
  })

  const [mode, setMode] = useState<AppMode>('practice')
  const [system, setSystem] = useState<SignSystem>('SIBI')
  const [category, setCategory] = useState<SignCategory>('LETTERS')

  const [selectedLabel, setSelectedLabel] = useState<string>('A')
  const [mastered, setMastered] = useState<Record<string, boolean>>({})
  const [autoAppend, setAutoAppend] = useState(true)
  const [composedText, setComposedText] = useState('')
  const [copied, setCopied] = useState(false)

  const [showAdvanced, setShowAdvanced] = useState(false)
  const [customSamples, setCustomSamples] = useState<CustomSample[]>(() => loadCustomSamples())
  const [calibrateNotice, setCalibrateNotice] = useState<string | null>(null)
  const [isRecordingBurst, setIsRecordingBurst] = useState(false)
  const latestHandsRef = useRef<Landmark[][]>([])

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try {
      localStorage.setItem('kinesa_theme', darkMode ? 'dark' : 'light')
    } catch {
      // Ignore storage error
    }
  }, [darkMode])

  const signs = useMemo(() => getSignList(system, category), [system, category])

  const selectedIndex = useMemo(() => {
    const idx = signs.findIndex((s) => s.label === selectedLabel)
    return idx >= 0 ? idx : 0
  }, [signs, selectedLabel])

  const selectedSign: SignGuide | undefined = signs[selectedIndex]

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

  const handlePrevSign = () => {
    if (signs.length === 0) return
    const prevIdx = (selectedIndex - 1 + signs.length) % signs.length
    setSelectedLabel(signs[prevIdx].label)
    setCalibrateNotice(null)
  }

  const handleNextSign = () => {
    if (signs.length === 0) return
    const nextIdx = (selectedIndex + 1) % signs.length
    setSelectedLabel(signs[nextIdx].label)
    setCalibrateNotice(null)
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
            `${collected.length} sampel "${selectedSign.label}" (${system}, ${collected[0].handsCount} tangan) tersimpan. Coba arahkan tanganmu sekarang!`,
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
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Hand className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Kinesa
              </h1>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Jembatan Komunikasi & Belajar Isyarat
              </p>
            </div>
          </div>

          {/* 3 Focused Primary Modes */}
          <nav
            aria-label="Mode utama"
            className="order-3 flex w-full items-center gap-1 rounded-2xl border border-slate-200 bg-slate-100/80 p-1 sm:order-2 sm:w-auto dark:border-slate-800 dark:bg-slate-900"
          >
            {(
              [
                { id: 'practice', label: 'Belajar & Deteksi', icon: Camera },
                { id: 'communicate', label: 'Bantu Bicara', icon: MessageSquareHeart },
                { id: 'dictionary', label: 'Kamus & Kuis', icon: BookOpen },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = mode === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer sm:flex-none sm:text-sm ${
                    active
                      ? 'bg-white text-teal-700 shadow-xs dark:bg-slate-800 dark:text-teal-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>

          {/* Theme Toggle */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
              aria-label={darkMode ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Clean Context Bar (SIBI/BISINDO + Category) */}
      <div className="border-b border-slate-200/70 bg-white/60 dark:border-slate-800/60 dark:bg-slate-900/40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Sistem Isyarat:
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              {(['SIBI', 'BISINDO'] as SignSystem[]).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => handleSystemChange(sys)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    system === sys
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {sys}
                </button>
              ))}
            </div>
            <span className="hidden text-xs text-slate-500 md:inline dark:text-slate-400">
              {system === 'SIBI'
                ? '1 tangan · Standar kurikulum SLB'
                : '1 & 2 tangan · Bahasa alami komunitas Tuli'}
            </span>
          </div>

          {mode !== 'communicate' && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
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
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    category === cat.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {mode === 'practice' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Camera + Word Builder */}
            <section className="space-y-5 lg:col-span-7">
              <HandCamera
                system={system}
                category={category}
                customSamples={customSamples}
                autoAppend={autoAppend}
                targetLabel={selectedSign?.label ?? null}
                showFingerStatus={showAdvanced}
                latestHandsRef={latestHandsRef}
                onStableCommit={handleStableCommit}
                onTargetMatched={handleTargetMatched}
              />

              {/* Word Builder & Voice Output */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Rangkai Kata & Bacakan Suara
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tahan gestur stabil ~1 detik untuk menambahkan huruf otomatis.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={autoAppend}
                      onChange={(e) => setAutoAppend(e.target.checked)}
                      className="h-4 w-4 accent-teal-600 rounded"
                    />
                    Auto-ketik
                  </label>
                </div>

                <div className="mt-3 min-h-[72px] rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-2xl font-bold tracking-widest text-teal-800 break-all dark:border-slate-800 dark:bg-slate-950 dark:text-teal-300">
                  {composedText || (
                    <span className="font-sans text-sm font-normal tracking-normal text-slate-400 dark:text-slate-500">
                      Hasil ejaan isyarat akan muncul di sini...
                    </span>
                  )}
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSpeak}
                    disabled={!composedText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition cursor-pointer disabled:opacity-40"
                  >
                    <Volume2 className="h-4 w-4" />
                    Bacakan Suara
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposedText((p) => p + ' ')}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    + Spasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposedText((p) => p.slice(0, -1))}
                    disabled={!composedText}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Delete className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={!composedText}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? 'Tersalin' : 'Salin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposedText('')}
                    disabled={!composedText}
                    className="ml-auto inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-40 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Bersihkan
                  </button>
                </div>
              </div>
            </section>

            {/* Right: Focused Guided Practice */}
            <aside className="space-y-5 lg:col-span-5">
              {selectedSign && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  {/* Header with Prev / Next */}
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Panduan Latihan
                      </span>
                      <div className="mt-0.5 flex items-center gap-2">
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                          {selectedSign.category === 'NUMBERS' ? 'Angka' : 'Huruf'} {selectedSign.label}
                        </h2>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {selectedSign.handsRequired} Tangan
                        </span>
                        {selectedSign.isDynamic && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            Gerak
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevSign}
                        aria-label="Gestur sebelumnya"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextSign}
                        aria-label="Gestur berikutnya"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Large Clear Visual + Instruction */}
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <SignVisual
                      system={system}
                      label={selectedSign.label}
                      className="h-48 w-full shrink-0 sm:h-44 sm:w-44"
                    />
                    <div className="space-y-2.5">
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {selectedSign.instruction}
                      </p>
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        Progres: {masteredCount} / {signs.length} dikuasai
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Advanced / Calibration Section (Zero-clutter for beginners) */}
                  <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((s) => !s)}
                      className="flex w-full items-center justify-between text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer dark:text-slate-400 dark:hover:text-white"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Atur & Kalibrasi Pose ({customSamples.length} sampel)
                      </span>
                      {showAdvanced ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    {showAdvanced && (
                      <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          Jika bentuk tanganmu untuk <strong>{selectedSign.label}</strong> belum terbaca pas, arahkan tangan ke kamera lalu klik tombol di bawah.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleRecordSample}
                            disabled={isRecordingBurst}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 transition cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {isRecordingBurst
                              ? 'Merekam 5x...'
                              : `Kalibrasi "${selectedSign.label}" (5x)`}
                          </button>

                          {samplesForSelected > 0 && (
                            <button
                              type="button"
                              onClick={() => handleClearLabelSamples(selectedSign.label)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              Hapus &quot;{selectedSign.label}&quot; ({samplesForSelected})
                            </button>
                          )}

                          {customSamples.length > 0 && (
                            <button
                              type="button"
                              onClick={handleResetAllSamples}
                              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer dark:text-rose-400"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reset Semua
                            </button>
                          )}
                        </div>

                        {calibrateNotice && (
                          <div className="rounded-lg bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                            {calibrateNotice}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Jump Grid */}
                  <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <div className="mb-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold">Pilih cepat:</span>
                      {system === 'BISINDO' && (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          2T = 2 Tangan
                        </span>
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
                                ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                                : isDone
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <span>{item.label}</span>
                            {item.handsRequired === 2 && (
                              <span
                                className={`text-[8px] font-bold leading-none ${
                                  isSelected ? 'text-teal-100' : 'text-rose-500 dark:text-rose-400'
                                }`}
                              >
                                2T
                              </span>
                            )}
                            {isDone && !isSelected && (
                              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {mode === 'communicate' && <BantuBicara system={system} />}

        {mode === 'dictionary' && (
          <KamusKuis
            system={system}
            category={category}
            onPracticeSign={(label) => {
              setSelectedLabel(label)
              setMode('practice')
            }}
          />
        )}
      </main>
    </div>
  )
}
