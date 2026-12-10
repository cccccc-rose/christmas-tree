import { useEffect, useState } from 'react'

const KEY = 'xmas-tree-settings-v1'

export const ACCENTS = [
  { name: '金色', value: '#ffd27a' },
  { name: '酒红', value: '#d8344f' },
  { name: '冰蓝', value: '#8fd3ff' },
  { name: '玫粉', value: '#ff9ec7' },
  { name: '银白', value: '#e8ecf5' },
]

export const DEFAULT_SETTINGS = {
  ornaments: 70,
  giftsA: 8,
  giftsB: 6,
  accent: ACCENTS[0].value,
  snow: true,
  autoRotate: true,
  message: '愿今夜的星光，落在你身旁。',
}

function load() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return DEFAULT_SETTINGS
  }
}

// Settings live in localStorage so a refresh keeps the user's decorations.
export function useSettings() {
  const [settings, setSettings] = useState(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings))
  }, [settings])
  const update = (patch) => setSettings((s) => ({ ...s, ...patch }))
  const reset = () => setSettings(DEFAULT_SETTINGS)
  return [settings, update, reset]
}
