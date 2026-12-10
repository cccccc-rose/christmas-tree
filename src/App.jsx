import { useCallback, useEffect, useRef, useState } from 'react'
import Scene from './scene/Scene'
import { useSettings } from './lib/settings'
import { listPhotos, addPhoto, deletePhoto, shrinkImage } from './lib/photoStore'
import { MusicPlayer, BUILTIN_TITLE } from './lib/music'
import { startGestures } from './lib/gestures'
import { usePressControls } from './lib/usePressControls'
import { isTouch } from './lib/device'
import { DecorPanel, PhotoPanel, MusicPanel } from './ui/Panels'
import { TreeIcon, SparkIcon, MusicIcon, MuteIcon, PhotoIcon, SlidersIcon, HandIcon, CloseIcon } from './ui/Icons'

const player = new MusicPlayer()

export default function App() {
  const [settings, update, reset] = useSettings()
  const [entered, setEntered] = useState(false)
  const [mode, setMode] = useState('tree') // 'tree' | 'float'
  const [panel, setPanel] = useState(null) // 'decor' | 'photos' | 'music' | null
  const [photos, setPhotos] = useState([])
  const [lightbox, setLightbox] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [trackTitle, setTrackTitle] = useState(BUILTIN_TITLE)
  const [gesture, setGesture] = useState({ status: 'off' }) // off | loading | on
  const [toast, setToast] = useState('')
  const [showHelp, setShowHelp] = useState(true)

  // Shared animation values read every frame by the 3D scene (refs avoid re-renders).
  const targetRef = useRef(0)
  const mixRef = useRef(0)
  const spinRef = useRef(0)
  const energyRef = useRef(0)
  const holdRef = useRef(false)
  const videoRef = useRef()
  const stopGestureRef = useRef(null)

  const applyTarget = useCallback((m = mode) => {
    targetRef.current = holdRef.current || m === 'float' ? 1 : 0
  }, [mode])
  useEffect(() => applyTarget(mode), [mode, applyTarget])

  const toastTimer = useRef(0)
  const flash = (msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3000)
  }

  // Photos: load from IndexedDB, keep object URLs for textures and thumbnails.
  useEffect(() => {
    let urls = []
    listPhotos().then((rows) => {
      const list = rows.map((r) => ({ id: r.id, url: URL.createObjectURL(r.blob) }))
      urls = list.map((p) => p.url)
      setPhotos(list)
    })
    return () => urls.forEach(URL.revokeObjectURL)
  }, [])

  const onAddPhotos = async (files) => {
    for (const f of files) {
      try {
        const blob = await shrinkImage(f)
        const row = await addPhoto(blob)
        setPhotos((p) => [...p, { id: row.id, url: URL.createObjectURL(blob) }])
      } catch {
        flash(`「${f.name}」无法读取，换一张 JPG / PNG 试试`)
      }
    }
  }
  const onDeletePhoto = async (id) => {
    await deletePhoto(id)
    setPhotos((list) => {
      const gone = list.find((p) => p.id === id)
      if (gone) URL.revokeObjectURL(gone.url)
      return list.filter((p) => p.id !== id)
    })
  }

  // Music energy → light pulse, smoothed.
  useEffect(() => {
    let raf
    const tick = () => {
      energyRef.current += (player.energy() - energyRef.current) * 0.25
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])

  const toggleMusic = async () => {
    if (player.playing) player.pause()
    else await player.play().catch(() => flash('浏览器拦截了声音，再点一次试试'))
    setPlaying(player.playing)
  }

  const enter = async () => {
    setEntered(true)
    setTimeout(() => setShowHelp(false), 8000)
    await player.play().catch(() => {})
    setPlaying(player.playing)
  }

  const toggleMode = useCallback(() => setMode((m) => (m === 'tree' ? 'float' : 'tree')), [])

  const press = usePressControls({
    onHoldStart: () => {
      holdRef.current = true
      applyTarget()
    },
    onHoldEnd: () => {
      holdRef.current = false
      applyTarget()
    },
    onDoubleTap: toggleMode,
  })

  // Keyboard shortcuts on Mac.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (e.code === 'Space') {
        e.preventDefault()
        toggleMode()
      } else if (e.key === 'm' || e.key === 'M') toggleMusic()
      else if (e.key === 'Escape') {
        setPanel(null)
        setLightbox(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const toggleGesture = async () => {
    if (gesture.status === 'on' || gesture.status === 'loading') {
      stopGestureRef.current?.()
      stopGestureRef.current = null
      spinRef.current = 0
      setGesture({ status: 'off' })
      return
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      flash('摄像头需要 https 或 localhost 打开（手机请用 npm run phone）')
      return
    }
    setGesture({ status: 'loading' })
    try {
      stopGestureRef.current = await startGestures(videoRef.current, (g) => {
        if (!g.hand) {
          spinRef.current *= 0.9
          setGesture((s) => (s.label === '未检测到手' ? s : { status: 'on', label: '未检测到手' }))
          return
        }
        if (g.pose === 'open') setMode('float')
        if (g.pose === 'fist') setMode('tree')
        // Hand near the left/right edge spins the tree that way.
        const off = g.x - 0.5
        spinRef.current = Math.abs(off) > 0.12 ? off * 3.2 : 0
        const label = g.pose === 'open' ? '张开手掌 · 星光漂浮' : g.pose === 'fist' ? '握拳 · 聚成圣诞树' : '手势识别中'
        setGesture((s) => (s.label === label ? s : { status: 'on', label }))
      })
      setGesture({ status: 'on', label: '手势识别中' })
    } catch (err) {
      console.error(err)
      stopGestureRef.current = null
      setGesture({ status: 'off' })
      flash(err?.name === 'NotAllowedError' ? '摄像头权限被拒绝' : err?.name === 'NotFoundError' ? '摄像头不可用' : '手势引擎加载失败')
    }
  }
  useEffect(() => () => stopGestureRef.current?.(), [])

  const openPanel = (name) => setPanel((p) => (p === name ? null : name))

  return (
    <div className="app">
      <Scene
        settings={settings}
        photos={photos}
        targetRef={targetRef}
        mixRef={mixRef}
        spinRef={spinRef}
        energyRef={energyRef}
        onOpenPhoto={setLightbox}
        onCanvasPointer={press}
      />

      <header className="title">
        <h1 className="font-display">Merry Christmas</h1>
        <p className="shimmer">{settings.message}</p>
      </header>

      {entered && showHelp && (
        <p className="help">
          {isTouch ? '单指拖动旋转 · 双指缩放 · 长按绽放星光 · 双击切换' : '拖动旋转 · 滚轮/双指缩放 · 按住绽放星光 · 双击或空格切换'}
        </p>
      )}

      <nav className="dock" onPointerDown={(e) => e.stopPropagation()}>
        <button className={mode === 'float' ? 'dock-btn on' : 'dock-btn'} onClick={toggleMode}>
          {mode === 'tree' ? <SparkIcon /> : <TreeIcon />}
          <span>{mode === 'tree' ? '星光漂浮' : '圣诞树'}</span>
        </button>
        <button className={panel === 'decor' ? 'dock-btn on' : 'dock-btn'} onClick={() => openPanel('decor')}>
          <SlidersIcon />
          <span>布置</span>
        </button>
        <button className={panel === 'photos' ? 'dock-btn on' : 'dock-btn'} onClick={() => openPanel('photos')}>
          <PhotoIcon />
          <span>相册{photos.length ? ` ${photos.length}` : ''}</span>
        </button>
        <button className={panel === 'music' ? 'dock-btn on' : 'dock-btn'} onClick={() => openPanel('music')}>
          {playing ? <MusicIcon /> : <MuteIcon />}
          <span>音乐</span>
        </button>
        <button className={gesture.status === 'on' ? 'dock-btn on' : 'dock-btn'} onClick={toggleGesture}>
          <HandIcon />
          <span>{gesture.status === 'loading' ? '加载中' : '手势'}</span>
        </button>
      </nav>

      {panel === 'decor' && <DecorPanel settings={settings} update={update} reset={reset} onClose={() => setPanel(null)} />}
      {panel === 'photos' && <PhotoPanel photos={photos} onAdd={onAddPhotos} onDelete={onDeletePhoto} onClose={() => setPanel(null)} />}
      {panel === 'music' && (
        <MusicPanel
          playing={playing}
          title={trackTitle}
          isBuiltin={trackTitle === BUILTIN_TITLE}
          onToggle={toggleMusic}
          onFile={async (f) => {
            await player.useFile(f).catch(() => flash('这个音频格式播放不了'))
            setTrackTitle(player.title)
            setPlaying(player.playing)
          }}
          onBuiltin={async () => {
            await player.useBuiltin()
            setTrackTitle(player.title)
            setPlaying(player.playing)
          }}
          onClose={() => setPanel(null)}
        />
      )}

      <div className={gesture.status === 'on' || gesture.status === 'loading' ? 'cam on' : 'cam'}>
        <video ref={videoRef} playsInline muted />
        <span>{gesture.status === 'loading' ? '手势引擎加载中…' : gesture.label}</span>
      </div>
      {toast && <div className="toast">{toast}</div>}

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="" />
          <button className="icon-btn" aria-label="关闭">
            <CloseIcon />
          </button>
        </div>
      )}

      {!entered && (
        <div className="intro" onClick={enter}>
          <h1 className="font-display">Merry Christmas</h1>
          <p>璀璨圣诞树 · 点亮冬日心愿</p>
          <span className="shimmer">{isTouch ? '轻触任意处' : '点击任意处'} · 进入并开启音乐</span>
        </div>
      )}
    </div>
  )
}
