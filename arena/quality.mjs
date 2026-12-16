export const QUALITY_MODES = ['auto', 'high', 'low']
const STORAGE_KEY = 'cns-quality'

/**
 * Detects an appropriate graphics quality tier for the current device.
 * Safe in headless/Node environments (defaults to 'high').
 */
export function detectDeviceQuality() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'high'
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'low'
    const coarseSmall =
      window.matchMedia?.('(pointer: coarse)').matches && (window.innerWidth || 1024) < 760
    const cores = navigator.hardwareConcurrency
    const mem = navigator.deviceMemory
    const lowCores = typeof cores === 'number' && cores <= 4
    const lowMem = typeof mem === 'number' && mem <= 4
    if (coarseSmall && (lowCores || lowMem)) return 'low'
    if (lowCores && lowMem) return 'low'
  } catch {
    return 'high'
  }
  return 'high'
}

export function readQualitySetting() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    return QUALITY_MODES.includes(raw) ? raw : 'auto'
  } catch {
    return 'auto'
  }
}

export function writeQualitySetting(mode) {
  const next = QUALITY_MODES.includes(mode) ? mode : 'auto'
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, next)
  } catch {}
  return next
}

export function resolveQuality(setting = readQualitySetting()) {
  if (setting === 'high' || setting === 'low') return setting
  return detectDeviceQuality()
}

export function qualityLabel(setting, resolved = resolveQuality(setting)) {
  if (setting === 'high') return 'High'
  if (setting === 'low') return 'Low'
  return `Auto · ${resolved === 'low' ? 'Low' : 'High'}`
}
