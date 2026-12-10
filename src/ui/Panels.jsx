import { useRef } from 'react'
import { ACCENTS } from '../lib/settings'
import { CloseIcon, TrashIcon } from './Icons'
import { isTouch } from '../lib/device'

export function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet" role="dialog" aria-label={title} onPointerDown={(e) => e.stopPropagation()}>
      <div className="sheet-head">
        <h2>{title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label="关闭">
          <CloseIcon />
        </button>
      </div>
      <div className="sheet-body custom-scrollbar">{children}</div>
    </div>
  )
}

function Slider({ label, value, min, max, onChange }) {
  return (
    <label className="field">
      <span>
        {label}
        <b>{value}</b>
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i />
    </label>
  )
}

export function DecorPanel({ settings, update, reset, onClose }) {
  return (
    <Sheet title="圣诞布置" onClose={onClose}>
      <Slider label="彩球" value={settings.ornaments} min={0} max={160} onChange={(v) => update({ ornaments: v })} />
      <Slider label="礼盒 A（方盒）" value={settings.giftsA} min={0} max={16} onChange={(v) => update({ giftsA: v })} />
      <Slider label="礼盒 B（扁盒）" value={settings.giftsB} min={0} max={16} onChange={(v) => update({ giftsB: v })} />
      <div className="field">
        <span>点缀色</span>
        <div className="swatches">
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              className={a.value === settings.accent ? 'swatch on' : 'swatch'}
              style={{ '--c': a.value }}
              onClick={() => update({ accent: a.value })}
              aria-label={a.name}
              title={a.name}
            />
          ))}
        </div>
      </div>
      <Toggle label="飘雪" checked={settings.snow} onChange={(v) => update({ snow: v })} />
      <Toggle label="自动旋转" checked={settings.autoRotate} onChange={(v) => update({ autoRotate: v })} />
      <label className="field">
        <span>祝福语</span>
        <input className="text" maxLength={40} value={settings.message} onChange={(e) => update({ message: e.target.value })} />
      </label>
      <button className="ghost-btn" onClick={reset}>
        恢复默认
      </button>
    </Sheet>
  )
}

export function PhotoPanel({ photos, onAdd, onDelete, onClose }) {
  const input = useRef()
  return (
    <Sheet title="回忆相册" onClose={onClose}>
      <p className="hint">支持 JPG / PNG / WEBP / HEIC，照片只保存在这台设备的浏览器里。{isTouch ? '点右上角删除。' : '悬停可删除。'}</p>
      <div className="photo-grid">
        {photos.map((p) => (
          <div className="photo-thumb" key={p.id}>
            <img src={p.url} alt="" />
            <button className="del" onClick={() => onDelete(p.id)} aria-label="删除照片">
              <TrashIcon />
            </button>
          </div>
        ))}
        <button className="photo-add" onClick={() => input.current.click()}>
          + 添加照片
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          onAdd([...e.target.files])
          e.target.value = ''
        }}
      />
    </Sheet>
  )
}

export function MusicPanel({ playing, title, onToggle, onFile, onBuiltin, isBuiltin, onClose }) {
  const input = useRef()
  return (
    <Sheet title="圣诞音乐" onClose={onClose}>
      <div className="now-playing">
        <span className={playing ? 'eq on' : 'eq'}>
          <i />
          <i />
          <i />
        </span>
        <div>
          <small>{playing ? '正在播放' : '已暂停'}</small>
          <strong>{title}</strong>
        </div>
      </div>
      <button className="primary-btn" onClick={onToggle}>
        {playing ? '暂停音乐' : '播放音乐'}
      </button>
      <button className="ghost-btn" onClick={() => input.current.click()}>
        上传本地音乐
      </button>
      {!isBuiltin && (
        <button className="ghost-btn" onClick={onBuiltin}>
          换回内置八音盒
        </button>
      )}
      <p className="hint">灯带会随音乐律动。本地音乐不会上传到任何地方。</p>
      <input
        ref={input}
        type="file"
        accept="audio/*"
        hidden
        onChange={(e) => {
          if (e.target.files[0]) onFile(e.target.files[0])
          e.target.value = ''
        }}
      />
    </Sheet>
  )
}
