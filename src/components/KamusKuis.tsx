import {
  Award,
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { getSignList, type SignCategory, type SignGuide, type SignSystem } from '../data/signs'
import { SignVisual } from './SignVisual'

const DEAF_ETIQUETTE = [
  {
    title: 'Hadapkan wajah saat berbicara',
    desc: 'Banyak teman Tuli membaca gerak bibir dan ekspresi wajah. Hindari menutup mulut atau berbicara sambil membelakangi.',
  },
  {
    title: 'Tepuk bahu pelan atau lambaikan tangan',
    desc: 'Untuk menarik perhatian dari belakang/samping, tepuk bahu dengan lembut atau lambaikan tangan di area pandang mereka.',
  },
  {
    title: 'Bicara jelas tanpa berteriak',
    desc: 'Berteriak justru membuat bentuk bibir berubah dan sulit dibaca. Gunakan tempo normal yang artikulasinya jelas.',
  },
  {
    title: 'Gunakan teks atau isyarat sederhana',
    desc: 'Tidak hafal semua isyarat tidak masalah — manfaatkan mode Bantu Bicara (teks besar) atau ejaan jari.',
  },
  {
    title: 'Tetap jaga kontak mata',
    desc: 'Saat berkomunikasi lewat juru bahasa isyarat, tetap arahkan pandangan ke teman Tuli yang kamu ajak bicara.',
  },
]

interface KamusKuisProps {
  system: SignSystem
  category: SignCategory
  onPracticeSign: (label: string) => void
}

function buildQuestion(pool: SignGuide[]) {
  const target = pool[Math.floor(Math.random() * pool.length)]
  const options = new Set<string>([target.label])
  while (options.size < Math.min(4, pool.length)) {
    options.add(pool[Math.floor(Math.random() * pool.length)].label)
  }
  return {
    target,
    choices: Array.from(options).sort(() => Math.random() - 0.5),
  }
}

export function KamusKuis({ system, category, onPracticeSign }: KamusKuisProps) {
  const signs = useMemo(() => getSignList(system, category), [system, category])
  const [search, setSearch] = useState('')
  const [quizActive, setQuizActive] = useState(false)
  const [question, setQuestion] = useState(() => buildQuestion(signs))
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)

  const filteredSigns = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return signs
    return signs.filter(
      (s) => s.label.toLowerCase().includes(q) || s.instruction.toLowerCase().includes(q),
    )
  }, [signs, search])

  const startOrNextQuiz = () => {
    setQuizActive(true)
    setSelectedChoice(null)
    setQuestion(buildQuestion(signs))
  }

  const handleAnswer = (choice: string) => {
    if (selectedChoice !== null) return
    setSelectedChoice(choice)
    if (choice === question.target.label) {
      setScore((s) => s + 10)
      setStreak((st) => st + 1)
    } else {
      setStreak(0)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Row: Quick Quiz + Deaf Etiquette */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Visual Quiz (Works 100% without webcam) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Kuis Tebak Gestur ({system})
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                Uji hafalanmu tanpa perlu menyalakan kamera.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <Award className="h-3.5 w-3.5" />
                Skor: {score}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                Streak: {streak}
              </span>
            </div>
          </div>

          {!quizActive ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-950/60">
              <p className="max-w-sm text-sm text-slate-600 dark:text-slate-300">
                Lihat contoh ilustrasi gerakan {system}, lalu pilih huruf atau angka yang tepat dari 4 pilihan.
              </p>
              <button
                type="button"
                onClick={startOrNextQuiz}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Mulai Kuis Sekarang
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <SignVisual
                  system={system}
                  label={question.target.label}
                  className="h-48 w-full"
                />
              </div>

              <div className="space-y-3 sm:col-span-7">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Gestur {system} di samping melambangkan apa?
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {question.choices.map((choice) => {
                    const isPicked = selectedChoice === choice
                    const isCorrect = choice === question.target.label
                    let style =
                      'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
                    if (selectedChoice !== null) {
                      if (isCorrect) {
                        style =
                          'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                      } else if (isPicked) {
                        style =
                          'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                      } else {
                        style =
                          'border-slate-200 bg-slate-50 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-950'
                      }
                    }

                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleAnswer(choice)}
                        className={`flex h-12 items-center justify-center gap-1.5 rounded-xl border text-lg font-extrabold transition cursor-pointer ${style}`}
                      >
                        {choice}
                        {selectedChoice !== null && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {selectedChoice !== null && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                        )}
                      </button>
                    )
                  })}
                </div>

                {selectedChoice !== null && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {selectedChoice === question.target.label
                        ? 'Benar! +10 poin'
                        : `Jawaban tepat: ${question.target.label}`}
                    </span>
                    <button
                      type="button"
                      onClick={startOrNextQuiz}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Soal Berikutnya
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Etika Berkomunikasi dengan Teman Tuli */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <HeartHandshake className="h-5 w-5 text-rose-500" />
            Etika Berkomunikasi dengan Teman Tuli
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            5 hal sederhana agar komunikasi terasa nyaman dan saling menghargai.
          </p>

          <ul className="mt-4 space-y-3">
            {DEAF_ETIQUETTE.map((tip, idx) => (
              <li key={tip.title} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                  {idx + 1}
                </span>
                <div>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {tip.title}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {tip.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Dictionary Gallery */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <BookOpen className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              Kamus Visual {system} ({filteredSigns.length} gestur)
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Klik kartu mana pun untuk langsung mempraktikkannya dengan kamera.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari huruf, angka, atau kata kunci..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filteredSigns.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onPracticeSign(item.label)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/50 p-2.5 text-left transition hover:border-teal-400 hover:bg-white hover:shadow-md cursor-pointer dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-teal-500/50 dark:hover:bg-slate-900"
            >
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-lg font-extrabold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                  {item.label}
                </span>
                <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {item.handsRequired}T
                </span>
              </div>
              <SignVisual system={system} label={item.label} className="h-36 w-full" />
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
