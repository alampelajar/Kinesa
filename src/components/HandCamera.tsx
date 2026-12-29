import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { Camera, CameraOff, CheckCircle2, Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SignCategory, SignSystem } from '../data/signs'
import type { CustomSample } from '../utils/customTrainer'
import { getFingerStates, type FingerStates, type Landmark } from '../utils/handGeometry'
import {
  classifyHands,
  PredictionSmoother,
  resetMotionTracker,
  type PredictionResult,
} from '../utils/signClassifier'

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

interface HandCameraProps {
  system: SignSystem
  category: SignCategory
  customSamples: CustomSample[]
  autoAppend: boolean
  targetLabel: string | null
  showFingerStatus?: boolean
  latestHandsRef: React.MutableRefObject<Landmark[][]>
  onStableCommit: (label: string) => void
  onTargetMatched: (label: string) => void
}

export function HandCamera({
  system,
  category,
  customSamples,
  autoAppend,
  targetLabel,
  showFingerStatus = false,
  latestHandsRef,
  onStableCommit,
  onTargetMatched,
}: HandCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const landmarkerRef = useRef<HandLandmarker | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const smootherRef = useRef(new PredictionSmoother(6))

  const configRef = useRef({ system, category, customSamples, autoAppend, targetLabel })
  configRef.current = { system, category, customSamples, autoAppend, targetLabel }

  const callbacksRef = useRef({ onStableCommit, onTargetMatched })
  callbacksRef.current = { onStableCommit, onTargetMatched }

  const holdStateRef = useRef<{ label: string | null; since: number; committed: boolean }>({
    label: null,
    since: 0,
    committed: false,
  })

  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [cameraActive, setCameraActive] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [prediction, setPrediction] = useState<PredictionResult | null>(null)
  const [handsCount, setHandsCount] = useState(0)
  const [fingerStates, setFingerStates] = useState<FingerStates | null>(null)
  const [holdProgress, setHoldProgress] = useState(0)
  const [matchedFlash, setMatchedFlash] = useState(false)

  useEffect(() => {
    smootherRef.current.reset()
    resetMotionTracker()
    holdStateRef.current = { label: null, since: 0, committed: false }
    setPrediction(null)
    setHoldProgress(0)
  }, [system, category])

  const initLandmarker = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current
    setModelStatus('loading')
    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL)
      let landmarker: HandLandmarker
      try {
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        })
      } catch {
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        })
      }
      landmarkerRef.current = landmarker
      setModelStatus('ready')
      return landmarker
    } catch (err) {
      setModelStatus('error')
      setErrorMsg(
        'Gagal memuat model AI MediaPipe. Pastikan koneksi internet aktif saat pertama kali memuat model.',
      )
      throw err
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    latestHandsRef.current = []
    smootherRef.current.reset()
    resetMotionTracker()
    setCameraActive(false)
    setHandsCount(0)
    setFingerStates(null)
    setPrediction(null)
    setHoldProgress(0)
  }, [latestHandsRef])

  const startCamera = useCallback(async () => {
    setErrorMsg(null)
    try {
      const landmarker = await initLandmarker()
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('Browser ini tidak mendukung akses webcam. Kamu tetap bisa memakai mode Kamus & Bantu Bicara.')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 } },
        audio: false,
      })
      streamRef.current = stream

      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play()
      setCameraActive(true)

      let lastVideoTime = -1

      const renderLoop = () => {
        const vid = videoRef.current
        const canvas = canvasRef.current
        if (!vid || !canvas || vid.readyState < 2) {
          rafRef.current = requestAnimationFrame(renderLoop)
          return
        }

        if (canvas.width !== vid.videoWidth || canvas.height !== vid.videoHeight) {
          canvas.width = vid.videoWidth
          canvas.height = vid.videoHeight
        }

        const ctx = canvas.getContext('2d')
        if (!ctx) return

        ctx.save()
        ctx.scale(-1, 1)
        ctx.drawImage(vid, -canvas.width, 0, canvas.width, canvas.height)
        ctx.restore()

        if (vid.currentTime !== lastVideoTime) {
          lastVideoTime = vid.currentTime
          const result = landmarker.detectForVideo(vid, performance.now())
          const detectedHands: Landmark[][] = (result.landmarks ?? []).map((hand) =>
            hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })),
          )

          latestHandsRef.current = detectedHands
          setHandsCount(detectedHands.length)
          setFingerStates(detectedHands.length > 0 ? getFingerStates(detectedHands[0]) : null)

          // Calm semantic skeleton colors: Teal (Hand 1) & Coral (Hand 2)
          const colors = [
            { line: '#14b8a6', dot: '#ccfbf1' },
            { line: '#f43f5e', dot: '#ffe4e6' },
          ]

          detectedHands.forEach((hand, handIdx) => {
            const palette = colors[handIdx % colors.length]
            ctx.strokeStyle = palette.line
            ctx.lineWidth = 3
            for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
              const a = hand[startIdx]
              const b = hand[endIdx]
              ctx.beginPath()
              ctx.moveTo(a.x * canvas.width, a.y * canvas.height)
              ctx.lineTo(b.x * canvas.width, b.y * canvas.height)
              ctx.stroke()
            }
            ctx.fillStyle = palette.dot
            for (const pt of hand) {
              ctx.beginPath()
              ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 4.5, 0, Math.PI * 2)
              ctx.fill()
            }
          })

          const cfg = configRef.current
          const rawPred = classifyHands(detectedHands, cfg.system, cfg.category, cfg.customSamples)
          const smoothPred = smootherRef.current.push(rawPred)
          setPrediction(smoothPred)

          const now = performance.now()
          const hold = holdStateRef.current

          if (smoothPred) {
            if (hold.label === smoothPred.label) {
              const elapsed = now - hold.since
              const holdDuration = 1100

              if (cfg.targetLabel && smoothPred.label === cfg.targetLabel && elapsed >= 480 && !hold.committed) {
                hold.committed = true
                setMatchedFlash(true)
                setTimeout(() => setMatchedFlash(false), 1200)
                callbacksRef.current.onTargetMatched(smoothPred.label)
              }

              if (cfg.autoAppend) {
                const progress = Math.min(1, elapsed / holdDuration)
                setHoldProgress(progress)
                if (elapsed >= holdDuration && !hold.committed) {
                  hold.committed = true
                  callbacksRef.current.onStableCommit(smoothPred.label)
                }
              } else {
                setHoldProgress(0)
              }
            } else {
              holdStateRef.current = { label: smoothPred.label, since: now, committed: false }
              setHoldProgress(0)
            }
          } else {
            holdStateRef.current = { label: null, since: 0, committed: false }
            setHoldProgress(0)
          }
        }

        rafRef.current = requestAnimationFrame(renderLoop)
      }

      rafRef.current = requestAnimationFrame(renderLoop)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setErrorMsg('Izin kamera ditolak. Aktifkan izin kamera di browser untuk mencoba deteksi gestur.')
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setErrorMsg('Webcam tidak ditemukan. Kamu tetap bisa membuka panduan Kamus & mode Bantu Bicara.')
      } else if (!errorMsg) {
        setErrorMsg('Tidak dapat membuka kamera. Pastikan kamera tidak sedang dipakai aplikasi lain.')
      }
      stopCamera()
    }
  }, [errorMsg, initLandmarker, latestHandsRef, stopCamera])

  useEffect(() => {
    return () => {
      stopCamera()
      landmarkerRef.current?.close()
      landmarkerRef.current = null
    }
  }, [stopCamera])

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              cameraActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'
            }`}
          />
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {cameraActive
              ? `Kamera Aktif · ${handsCount} Tangan`
              : modelStatus === 'loading'
                ? 'Menyiapkan AI Deteksi...'
                : 'Kamera Siap'}
          </span>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
            {system}
          </span>
        </div>

        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          disabled={modelStatus === 'loading'}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer disabled:opacity-50 ${
            cameraActive
              ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
              : 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm'
          }`}
        >
          {modelStatus === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat AI...
            </>
          ) : cameraActive ? (
            <>
              <CameraOff className="h-4 w-4" />
              Matikan
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              Nyalakan Kamera
            </>
          )}
        </button>
      </div>

      {/* Clean Video Viewport (no cluttered HUD covering hands) */}
      <div className="relative aspect-video w-full bg-slate-100 dark:bg-slate-950">
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas
          ref={canvasRef}
          className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
        />

        {!cameraActive && (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30">
              <Camera className="h-8 w-8" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Praktik Isyarat {system} Langsung di Browser
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Arahkan tangan ke kamera untuk melihat deteksi real-time. Semua proses berjalan lokal di perangkatmu.
              </p>
            </div>
            {errorMsg && (
              <div className="max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {errorMsg}
              </div>
            )}
            <button
              type="button"
              onClick={startCamera}
              disabled={modelStatus === 'loading'}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700 transition cursor-pointer disabled:opacity-50"
            >
              {modelStatus === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyiapkan AI...
                </>
              ) : errorMsg ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Coba Lagi
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  Mulai Kamera
                </>
              )}
            </button>
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              Privasi aman · Video tidak dikirim ke server
            </div>
          </div>
        )}

        {/* Soft Visual Match Toast (Deaf-friendly visual feedback without harsh flash) */}
        {cameraActive && matchedFlash && (
          <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-lg">
              <CheckCircle2 className="h-4 w-4" />
              Tepat! Gestur {targetLabel} berhasil
            </div>
          </div>
        )}
      </div>

      {/* Clean Detection Readout Bar (below camera so hands stay 100% unobstructed) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-teal-200 bg-teal-50 text-3xl font-extrabold text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300">
            {cameraActive && prediction ? prediction.label : '—'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Terdeteksi ({system})
              </span>
              {prediction?.source === 'custom' && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  Kalibrasi
                </span>
              )}
            </div>
            <div className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
              {!cameraActive
                ? 'Nyalakan kamera untuk mulai mendeteksi'
                : prediction
                  ? `Keyakinan ${Math.round(prediction.confidence * 100)}%`
                  : handsCount === 0
                    ? 'Arahkan tangan ke depan kamera'
                    : 'Sesuaikan posisi jari sesuai panduan...'}
            </div>
            {cameraActive && autoAppend && (
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-75"
                    style={{ width: `${Math.round(holdProgress * 100)}%` }}
                  />
                </div>
                {holdProgress > 0 && (
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Tahan...
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {targetLabel && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-right dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Target Latihan
            </div>
            <div className="text-xl font-extrabold text-amber-900 dark:text-amber-200">
              {targetLabel}
            </div>
          </div>
        )}
      </div>

      {/* Optional Collapsible Finger Status (for calibration / technical check) */}
      {cameraActive && showFingerStatus && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Status Jari Terbaca (Tangan 1):
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'thumb', label: 'Ibu Jari' },
                { key: 'index', label: 'Telunjuk' },
                { key: 'middle', label: 'Tengah' },
                { key: 'ring', label: 'Manis' },
                { key: 'pinky', label: 'Kelingking' },
              ] as const
            ).map(({ key, label }) => {
              const active = fingerStates?.[key] ?? false
              return (
                <span
                  key={key}
                  className={`rounded-lg px-2.5 py-0.5 font-semibold transition ${
                    active
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                      : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  {label}
                </span>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
