import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { Camera, CameraOff, CheckCircle2, Loader2, RefreshCw } from 'lucide-react'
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
  latestHandsRef,
  onStableCommit,
  onTargetMatched,
}: HandCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const landmarkerRef = useRef<HandLandmarker | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const smootherRef = useRef(new PredictionSmoother(8))

  // Keep latest props in refs so RAF loop always reads fresh state without restarting camera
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

  // Reset smoother when switching system or category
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
        // Fallback to CPU if WebGL/GPU delegate is unavailable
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
        setErrorMsg('Browser ini tidak mendukung akses webcam (getUserMedia).')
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

        // Mirror draw video
        ctx.save()
        ctx.scale(-1, 1)
        ctx.drawImage(vid, -canvas.width, 0, canvas.width, canvas.height)
        ctx.restore()

        if (vid.currentTime !== lastVideoTime) {
          lastVideoTime = vid.currentTime
          const result = landmarker.detectForVideo(vid, performance.now())
          const detectedHands: Landmark[][] = (result.landmarks ?? []).map((hand) =>
            hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })), // mirrored x to match canvas
          )

          latestHandsRef.current = detectedHands
          setHandsCount(detectedHands.length)
          setFingerStates(detectedHands.length > 0 ? getFingerStates(detectedHands[0]) : null)

          // Draw hand skeletons
          const colors = [
            { line: '#22d3ee', dot: '#a5f3fc' }, // Hand 1: cyan
            { line: '#f472b6', dot: '#fbcfe8' }, // Hand 2: pink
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

          // Classify
          const cfg = configRef.current
          const rawPred = classifyHands(detectedHands, cfg.system, cfg.category, cfg.customSamples)
          const smoothPred = smootherRef.current.push(rawPred)
          setPrediction(smoothPred)

          const now = performance.now()
          const hold = holdStateRef.current

          if (smoothPred) {
            if (hold.label === smoothPred.label) {
              const elapsed = now - hold.since
              const holdDuration = 1100 // 1.1 seconds to commit

              // Target practice match
              if (cfg.targetLabel && smoothPred.label === cfg.targetLabel && elapsed >= 500 && !hold.committed) {
                hold.committed = true
                setMatchedFlash(true)
                setTimeout(() => setMatchedFlash(false), 1200)
                callbacksRef.current.onTargetMatched(smoothPred.label)
              }

              // Auto-append word builder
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
        setErrorMsg('Webcam tidak ditemukan di perangkat ini. Kamu tetap bisa membuka panduan SIBI & BISINDO di samping.')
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
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              cameraActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
            }`}
          />
          <span className="text-sm font-medium text-slate-200">
            {cameraActive
              ? `Kamera Aktif · ${handsCount} Tangan Terdeteksi`
              : modelStatus === 'loading'
                ? 'Memuat Model MediaPipe...'
                : 'Kamera Siap Dinyalakan'}
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-semibold text-cyan-300">
            {system}
          </span>
        </div>

        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          disabled={modelStatus === 'loading'}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50 ${
            cameraActive
              ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/30'
              : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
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
              Matikan Kamera
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              Nyalakan Kamera
            </>
          )}
        </button>
      </div>

      {/* Video & Canvas Viewport */}
      <div className="relative aspect-video w-full bg-slate-950">
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas
          ref={canvasRef}
          className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
        />

        {!cameraActive && (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/30">
              <Camera className="h-8 w-8" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h3 className="text-lg font-semibold text-white">
                Deteksi Isyarat {system} Real-Time di Browser
              </h3>
              <p className="text-sm text-slate-400">
                100% diproses lokal di perangkatmu menggunakan MediaPipe Hand Landmarker (21 titik sendi). Video tidak pernah dikirim ke server mana pun.
              </p>
            </div>
            {errorMsg && (
              <div className="max-w-md rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
                {errorMsg}
              </div>
            )}
            <button
              type="button"
              onClick={startCamera}
              disabled={modelStatus === 'loading'}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400 transition cursor-pointer disabled:opacity-50"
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
                  Mulai Deteksi Kamera
                </>
              )}
            </button>
          </div>
        )}

        {/* Live Detection HUD Overlay */}
        {cameraActive && (
          <>
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-cyan-500/15 text-3xl font-extrabold text-cyan-300 ring-1 ring-cyan-400/30">
                  {prediction ? prediction.label : '—'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Terdeteksi ({system})
                    </span>
                    {prediction?.source === 'custom' && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Kalibrasi
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-white">
                    {prediction
                      ? `Akurasi ${Math.round(prediction.confidence * 100)}%`
                      : handsCount === 0
                        ? 'Arahkan tangan ke kamera'
                        : 'Sesuaikan posisi jari...'}
                  </div>
                  {autoAppend && holdProgress > 0 && (
                    <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-75"
                        style={{ width: `${Math.round(holdProgress * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {targetLabel && (
                <div className="rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-right backdrop-blur-md">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">Target Latihan</div>
                  <div className="text-2xl font-bold text-amber-300">{targetLabel}</div>
                </div>
              )}
            </div>

            {matchedFlash && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-emerald-500/15 backdrop-blur-[1px]">
                <div className="flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-lg font-bold text-slate-950 shadow-2xl">
                  <CheckCircle2 className="h-6 w-6" />
                  Tepat! Gestur {targetLabel} Berhasil
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {/* Live Finger State Bar */}
      {cameraActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/90 px-4 py-2 text-[11px]">
          <span className="text-slate-400">Status Jari Terbaca (Tangan 1):</span>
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
                  className={`rounded-md px-2 py-0.5 font-medium transition ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                      : 'bg-slate-800/80 text-slate-500'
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
