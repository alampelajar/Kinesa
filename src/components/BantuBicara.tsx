import {
  Maximize2,
  MessageSquareText,
  Mic,
  MicOff,
  RotateCcw,
  Type,
  Volume2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { SignSystem } from '../data/signs'
import { SignVisual } from './SignVisual'

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: {
    length: number
    [index: number]: {
      isFinal: boolean
      0: { transcript: string }
    }
  }
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

const QUICK_CARDS = [
  'Halo, saya Tuli. Bisa bicara pelan atau ketik di sini?',
  'Maaf, boleh tolong diulangi sekali lagi?',
  'Berapa total harganya?',
  'Boleh tolong tuliskan di layar ini?',
  'Terima kasih banyak atas bantuannya!',
  'Permisi, di mana arah menuju lokasi ini?',
]

interface BantuBicaraProps {
  system: SignSystem
}

export function BantuBicara({ system }: BantuBicaraProps) {
  const [captionText, setCaptionText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(true)
  const [speechError, setSpeechError] = useState<string | null>(null)
  const [textSize, setTextSize] = useState<'normal' | 'large' | 'xl'>('large')
  const [fullscreenCard, setFullscreenCard] = useState<string | null>(null)
  const [spellInput, setSpellInput] = useState('HALO')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false)
    }
    return () => {
      recognitionRef.current?.stop()
    }
  }, [])

  const toggleListening = () => {
    setSpeechError(null)
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) {
      setSpeechSupported(false)
      return
    }

    try {
      const rec = new SpeechRec()
      rec.lang = 'id-ID'
      rec.continuous = true
      rec.interimResults = true

      rec.onresult = (event) => {
        let finalChunk = ''
        let interimChunk = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i]
          if (res.isFinal) {
            finalChunk += res[0].transcript + ' '
          } else {
            interimChunk += res[0].transcript
          }
        }
        if (finalChunk) {
          setCaptionText((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()))
        }
        setInterimText(interimChunk)
      }

      rec.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setSpeechError('Izin mikrofon ditolak. Aktifkan mikrofon di browser atau ketik pesan langsung di kotak bawah.')
        } else {
          setSpeechError('Mikrofon berhenti sementara. Klik tombol mikrofon untuk mulai lagi.')
        }
        setIsListening(false)
      }

      rec.onend = () => {
        setIsListening(false)
        setInterimText('')
      }

      recognitionRef.current = rec
      rec.start()
      setIsListening(true)
    } catch {
      setSpeechError('Gagal mengaktifkan pengenalan suara di browser ini.')
      setIsListening(false)
    }
  }

  const speakText = (text: string) => {
    if (!text.trim() || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text.trim())
    utter.lang = 'id-ID'
    utter.rate = 0.95
    window.speechSynthesis.speak(utter)
  }

  const sizeClass =
    textSize === 'xl'
      ? 'text-3xl sm:text-4xl leading-snug'
      : textSize === 'large'
        ? 'text-2xl leading-relaxed'
        : 'text-lg leading-relaxed'

  const spellChars = spellInput
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12)
    .split('')

  return (
    <div className="space-y-6">
      {/* Row 1: Live Caption (Suara -> Teks Besar) & Quick Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Caption */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Mic className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                Suara ke Teks Besar (Live Caption)
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                Bantu teman Tuli membaca ucapan lawan bicara secara langsung dengan huruf besar.
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
              {(
                [
                  { id: 'normal', label: 'A' },
                  { id: 'large', label: 'A+' },
                  { id: 'xl', label: 'A++' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTextSize(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    textSize === opt.id
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 min-h-[170px] rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
            {captionText || interimText ? (
              <p className={`font-bold text-slate-900 dark:text-white ${sizeClass}`}>
                {captionText}{' '}
                {interimText && (
                  <span className="text-teal-600 dark:text-teal-400">{interimText}</span>
                )}
              </p>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Klik <strong>Mulai Dengar</strong> lalu biarkan lawan bicara berbicara ke mikrofon, atau ketik pesan di bawah.
              </p>
            )}
          </div>

          {speechError && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              {speechError}
            </div>
          )}

          {/* Direct Type Fallback + Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {speechSupported && (
              <button
                type="button"
                onClick={toggleListening}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-teal-600 text-white hover:bg-teal-700'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    Berhenti Dengar
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Mulai Dengar (ID)
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => speakText(captionText)}
              disabled={!captionText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Volume2 className="h-4 w-4" />
              Bacakan
            </button>

            <button
              type="button"
              onClick={() => captionText.trim() && setFullscreenCard(captionText)}
              disabled={!captionText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Maximize2 className="h-4 w-4" />
              Layar Penuh
            </button>

            <button
              type="button"
              onClick={() => {
                setCaptionText('')
                setInterimText('')
              }}
              disabled={!captionText && !interimText}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:text-rose-600 transition cursor-pointer disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <RotateCcw className="h-4 w-4" />
              Hapus
            </button>
          </div>

          <div className="mt-3">
            <input
              type="text"
              value={captionText}
              onChange={(e) => setCaptionText(e.target.value)}
              placeholder="Atau ketik pesan langsung di sini untuk ditunjukkan ke lawan bicara..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </section>

        {/* Quick Cards */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <MessageSquareText className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            Kartu Komunikasi Cepat
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Klik kartu untuk menampilkan teks besar layar penuh atau bacakan dengan suara.
          </p>

          <div className="mt-4 space-y-2.5">
            {QUICK_CARDS.map((card) => (
              <div
                key={card}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-teal-500/40"
              >
                <button
                  type="button"
                  onClick={() => setFullscreenCard(card)}
                  className="flex-1 text-left text-sm font-semibold text-slate-800 hover:text-teal-700 transition cursor-pointer dark:text-slate-200 dark:hover:text-teal-300"
                >
                  {card}
                </button>
                <button
                  type="button"
                  onClick={() => speakText(card)}
                  title="Bacakan dengan suara"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition cursor-pointer dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: Text to Fingerspelling Visual Translator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Type className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              Eja Nama atau Kata dalam Isyarat ({system})
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Ketik nama atau kata singkat (maks. 12 huruf/angka) untuk melihat urutan contoh gerakannya.
            </p>
          </div>
          <input
            type="text"
            value={spellInput}
            onChange={(e) => setSpellInput(e.target.value)}
            maxLength={12}
            placeholder="Ketik kata, misal: KINESA"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none sm:w-64 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        {spellChars.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {spellChars.map((ch, idx) => (
              <div key={`${ch}-${idx}`} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    #{idx + 1}
                  </span>
                  <span className="text-base font-extrabold text-teal-700 dark:text-teal-300">
                    {ch}
                  </span>
                </div>
                <SignVisual system={system} label={ch} className="h-40 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Ketik huruf A–Z atau angka 0–9 di atas untuk melihat urutan isyaratnya.
          </p>
        )}
      </section>

      {/* Fullscreen High-Contrast Card Modal */}
      {fullscreenCard && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setFullscreenCard(null)}
            className="absolute right-6 top-6 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
            Tutup
          </button>

          <p className="max-w-4xl text-4xl font-extrabold leading-snug text-white sm:text-5xl md:text-6xl">
            {fullscreenCard}
          </p>

          <button
            type="button"
            onClick={() => speakText(fullscreenCard)}
            className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-teal-500 px-6 py-3.5 text-base font-bold text-slate-950 hover:bg-teal-400 transition cursor-pointer"
          >
            <Volume2 className="h-5 w-5" />
            Bacakan dengan Suara
          </button>
        </div>
      )}
    </div>
  )
}
