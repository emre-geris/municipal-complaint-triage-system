import { useMutation } from '@tanstack/react-query'

import { api } from './client'

interface TranslateOut {
  text: string
}

/** On-demand LLM translation of free text into a target language (server-cached). */
export function useTranslate() {
  return useMutation<TranslateOut, unknown, { text: string; targetLang: string }>({
    mutationFn: ({ text, targetLang }) =>
      api.post<TranslateOut>('/ai/translate', { text, target_lang: targetLang }),
  })
}
