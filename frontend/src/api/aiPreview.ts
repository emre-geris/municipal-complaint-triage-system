import { useEffect, useRef, useState } from 'react'

import { appConfig } from '../config/appConfig'
import { api, ApiError } from './client'
import type { AIPreview } from './types'

export type PreviewStatus = 'hint' | 'loading' | 'ready' | 'unavailable'

export interface PreviewState {
  status: PreviewStatus
  result: AIPreview | null
}

/**
 * Debounced live AI preview over /ai/preview — the same LLM path as the
 * real analysis. In-flight requests are aborted on new input; failures
 * flip to "unavailable" and never block submission.
 */
export function useAiPreview(text: string): PreviewState {
  const [state, setState] = useState<PreviewState>({ status: 'hint', result: null })
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const trimmed = text.trim()
    controllerRef.current?.abort()
    controllerRef.current = null

    if (trimmed.length < appConfig.previewMinLength) {
      setState({ status: 'hint', result: null })
      return
    }

    const timer = window.setTimeout(async () => {
      const controller = new AbortController()
      controllerRef.current = controller
      setState((prev) => ({ status: 'loading', result: prev.result }))
      try {
        const result = await api.post<AIPreview>(
          '/ai/preview',
          { text: trimmed },
          controller.signal,
        )
        if (!controller.signal.aborted) setState({ status: 'ready', result })
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof ApiError) {
          setState({ status: 'unavailable', result: null })
        } else if ((error as DOMException).name !== 'AbortError') {
          setState({ status: 'unavailable', result: null })
        }
      }
    }, appConfig.previewDebounceMs)

    return () => {
      window.clearTimeout(timer)
      controllerRef.current?.abort()
    }
  }, [text])

  return state
}
