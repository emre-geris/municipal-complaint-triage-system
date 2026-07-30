import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { useAiPreview } from '../../api/aiPreview'
import { useMe, useUpdateProfile } from '../../api/auth'
import { ApiError } from '../../api/client'
import { uploadPhotos, useCreateComplaint } from '../../api/complaints'
import { AppShell } from '../../components/layout/AppShell'
import { appConfig } from '../../config/appConfig'
import { categoryLabel, priorityBySlug, priorityLabelUpper } from '../../domain/taxonomy'
import { CATEGORY_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'
import { useLocale, useT } from '../../i18n/LocaleContext'
import styles from './ComplaintFormPage.module.css'
import { LocationPicker, type LatLon } from './LocationPicker'

/** "Sık bildirilen sorunlar" — prototype quick picks (per-locale label/text + dot color). */
const QUICK_PICKS = [
  {
    fg: '#4A6B2E',
    label: { tr: 'Yol / Kaldırım', en: 'Roads / Pavement' },
    text: {
      tr: 'Kaldırımda büyük bir çukur oluştu, yayalar için tehlike yaratıyor.',
      en: 'A large pothole has formed on the pavement, creating a danger for pedestrians.',
    },
  },
  {
    fg: '#4E7E86',
    label: { tr: 'Çöp / Temizlik', en: 'Waste / Cleaning' },
    text: {
      tr: 'Sokağımızdaki çöp konteyneri günlerdir boşaltılmadı, etrafa kötü koku yayılıyor.',
      en: 'The bin on our street has not been emptied for days and a bad smell is spreading.',
    },
  },
  {
    fg: '#3C5C7D',
    label: { tr: 'Su / Kanalizasyon', en: 'Water / Sewerage' },
    text: {
      tr: 'Cadde üzerinde su borusu patladı, yol su altında kaldı.',
      en: 'A water pipe burst on the street and the road is flooded.',
    },
  },
  {
    fg: '#9A7326',
    label: { tr: 'Aydınlatma', en: 'Lighting' },
    text: {
      tr: 'Sokak lambası günlerdir yanmıyor, akşamları çok karanlık oluyor.',
      en: 'The streetlight has been out for days; it gets very dark in the evenings.',
    },
  },
  {
    fg: '#4A6B2E',
    label: { tr: 'Park / Yeşil Alan', en: 'Parks / Green Space' },
    text: {
      tr: 'Parktaki oyun grubu kırılmış, çocuklar için tehlikeli durumda.',
      en: 'The playground equipment in the park is broken and dangerous for children.',
    },
  },
  {
    fg: '#A2564A',
    label: { tr: 'Gürültü / Zabıta', en: 'Noise / Enforcement' },
    text: {
      tr: 'Gece geç saatlerde yüksek sesle gürültü yapılıyor, uyuyamıyoruz.',
      en: 'There is loud noise late at night and we cannot sleep.',
    },
  },
] as const

type QuickPick = (typeof QUICK_PICKS)[number]

function AiPreviewPanel({ text }: { text: string }) {
  const preview = useAiPreview(text)
  const { locale } = useLocale()
  const t = useT()

  if (preview.status === 'hint') {
    return (
      <div className={styles.aiHint}>
        <span className={styles.aiHintMark} aria-hidden="true">
          AI
        </span>
        {t('form.ai.hint')}
      </div>
    )
  }

  if (preview.status === 'unavailable') {
    return (
      <div className={styles.aiHint}>
        <span className={styles.aiHintMark} aria-hidden="true">
          AI
        </span>
        {t('form.ai.unavailable')}
      </div>
    )
  }

  const result = preview.result
  const urgency = result ? URGENCY_VISUALS[result.priority_slug] : null

  return (
    <div className={`pop ${styles.aiPanel}`}>
      <div className={styles.aiHead}>
        <span className={styles.aiMark} aria-hidden="true">
          AI
        </span>
        <span className={styles.aiTitle}>{t('form.ai.title')}</span>
        <span className={styles.aiLive}>
          <span className={styles.aiLiveDot} aria-hidden="true" />
          {t('form.ai.live')}
        </span>
      </div>

      {preview.status === 'loading' && !result && (
        <div className={styles.aiLoadingText}>
          <span className={styles.aiSpinner} aria-hidden="true" />
          {t('form.ai.loading')}
        </div>
      )}

      {result && urgency && (
        <>
          <div className={styles.aiChips} style={{ opacity: preview.status === 'loading' ? 0.55 : 1 }}>
            <span
              className={styles.aiChip}
              style={{ background: CATEGORY_VISUALS[result.category_slug].bg }}
            >
              <span className={styles.aiChipTag}>{t('form.ai.category')}</span>
              <span style={{ color: CATEGORY_VISUALS[result.category_slug].ink }}>
                {categoryLabel(result.category_slug, locale)}
              </span>
            </span>
            <span
              className={styles.aiUrgBadge}
              style={{ background: urgency.badgeBg, color: urgency.badgeFg }}
            >
              <span aria-hidden="true">{priorityBySlug[result.priority_slug].icon}</span>
              {priorityLabelUpper(result.priority_slug, locale)}
            </span>
          </div>
          <div style={{ marginTop: 12 }}>
            <div className={styles.aiConfRow}>
              <span>{t('form.ai.confidence')}</span>
              <span>{t('common.pct', { n: result.confidence })}</span>
            </div>
            <div className={styles.aiConfTrack}>
              <div className={styles.aiConfFill} style={{ width: `${result.confidence}%` }} />
            </div>
          </div>
          <div className={styles.aiDisclaimer}>{t('form.ai.disclaimer')}</div>
        </>
      )}
    </div>
  )
}

export function ComplaintFormPage() {
  const navigate = useNavigate()
  const t = useT()
  const { locale } = useLocale()
  const { data: user } = useMe()
  const createComplaint = useCreateComplaint()
  const updateProfile = useUpdateProfile()

  const [text, setText] = useState('')
  const [location, setLocation] = useState<LatLon | null>(null)
  const [pickMode, setPickMode] = useState(false)
  const [gpsUsed, setGpsUsed] = useState(false)
  const [photos, setPhotos] = useState<File[]>([])
  const [contactOpen, setContactOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [dupWarning, setDupWarning] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [pendingPick, setPendingPick] = useState<QuickPick | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const previewUrlsRef = useRef<Map<File, string>>(new Map())

  useEffect(() => {
    if (user?.phone) setPhone(user.phone)
  }, [user?.phone])

  useEffect(() => {
    const urls = previewUrlsRef.current
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url)
    }
  }, [])

  const previewUrl = (file: File): string => {
    let url = previewUrlsRef.current.get(file)
    if (!url) {
      url = URL.createObjectURL(file)
      previewUrlsRef.current.set(file, url)
    }
    return url
  }

  const addPhotos = (list: FileList | null) => {
    if (!list) return
    setError(null)
    const next = [...photos]
    for (const file of Array.from(list)) {
      if (next.length >= appConfig.maxPhotoCount) {
        setError(t('form.err.maxPhotos', { n: appConfig.maxPhotoCount }))
        break
      }
      if (file.size > appConfig.maxPhotoSizeMb * 1024 * 1024) {
        setError(
          t('form.err.photoTooBig', { name: file.name, mb: appConfig.maxPhotoSizeMb }),
        )
        continue
      }
      next.push(file)
    }
    setPhotos(next)
  }

  const removePhoto = (file: File) => {
    const url = previewUrlsRef.current.get(file)
    if (url) {
      URL.revokeObjectURL(url)
      previewUrlsRef.current.delete(file)
    }
    setPhotos((current) => current.filter((f) => f !== file))
  }

  const applyPick = (pick: QuickPick) => {
    const value = pick.text[locale]
    setText(value)
    setPendingPick(null)
    const el = textareaRef.current
    if (el) {
      el.focus()
      // Caret to the end once React has applied the new value
      requestAnimationFrame(() => el.setSelectionRange(value.length, value.length))
    }
  }

  const handlePick = (pick: QuickPick) => {
    // Hand-typed text is never overwritten silently; templates are fair game
    const isTemplate = QUICK_PICKS.some((p) => p.text.tr === text || p.text.en === text)
    const handTyped = text.trim() !== '' && !isTemplate
    if (handTyped) setPendingPick(pick)
    else applyPick(pick)
  }

  const useMyLocation = () => {
    setError(null)
    if (!navigator.geolocation) {
      setError(t('form.err.geoUnsupported'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lon: position.coords.longitude })
        setGpsUsed(true)
      },
      () => {
        setError(t('form.err.geoFailed'))
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  const submit = async (force: boolean) => {
    setError(null)
    setDupWarning(null)
    if (text.trim().length < 10) {
      setError(t('form.err.tooShort'))
      return
    }
    if (!location) {
      setError(t('form.err.noLocation'))
      return
    }
    setSubmitting(true)
    try {
      const complaint = await createComplaint.mutateAsync({
        text: text.trim(),
        lat: location.lat,
        lon: location.lon,
        force,
      })
      const trimmedPhone = phone.trim()
      if (user && trimmedPhone !== (user.phone ?? '')) {
        try {
          await updateProfile.mutateAsync({ phone: trimmedPhone || null })
        } catch {
          // Profile update is best-effort; the complaint itself succeeded
        }
      }
      if (photos.length > 0) {
        try {
          await uploadPhotos(complaint.id, photos)
        } catch {
          // Photos are optional; surface on the tracking screen is unaffected
        }
      }
      navigate(`/sorgula?ref=${encodeURIComponent(complaint.reference)}&yeni=1`)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setDupWarning(err.message)
      } else {
        setError(err instanceof ApiError ? err.message : t('auth.connError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell title={t('nav.report')}>
      <section className={styles.intro}>
        <h1 className={styles.pageTitle}>{t('nav.report')}</h1>
        <p className={styles.pageSub}>{t('form.pageSub')}</p>
      </section>

      <section className={`rg2 ${styles.grid}`}>
        <div className={styles.formCard}>
          <label style={{ display: 'block' }}>
            <span className={styles.sectionLabel}>
              01 · {t('form.section.problem')} <span className={styles.required}>*</span>
            </span>
            <textarea
              ref={textareaRef}
              rows={4}
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setPendingPick(null)
              }}
              placeholder={t('form.textarea.placeholder')}
              className={styles.textarea}
            />
          </label>

          <AiPreviewPanel text={text} />

          <div>
            <span className={styles.sectionLabel}>
              02 · {t('form.section.location')} <span className={styles.required}>*</span>
            </span>
            <div className={styles.mapBox}>
              <div className={styles.mapCanvas}>
                <LocationPicker
                  value={location}
                  pickMode={pickMode}
                  onPick={(position) => {
                    setLocation(position)
                    setGpsUsed(false)
                  }}
                />
                {!location && !pickMode && (
                  <div className={styles.mapOverlay}>
                    <span>{t('form.map.notMarked')}</span>
                  </div>
                )}
              </div>
              <div className={styles.mapButtons}>
                <button
                  type="button"
                  onClick={useMyLocation}
                  className={`${styles.mapBtn} ${location && gpsUsed ? styles.mapBtnActive : ''}`}
                >
                  {location && gpsUsed
                    ? `✓ ${t('form.map.gotLocation')}`
                    : `⌖ ${t('form.map.useMyLocation')}`}
                </button>
                <button
                  type="button"
                  onClick={() => setPickMode((value) => !value)}
                  className={`${styles.mapBtn} ${pickMode ? styles.mapBtnActive : ''}`}
                >
                  {pickMode ? `✓ ${t('form.map.marking')}` : t('form.map.pickFromMap')}
                </button>
              </div>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                addPhotos(event.target.files)
                event.target.value = ''
              }}
            />
            {photos.length > 0 && (
              <div className={styles.photoGrid} style={{ marginBottom: 10 }}>
                {photos.map((file) => (
                  <div key={previewUrl(file)} className={styles.photoThumb}>
                    <img src={previewUrl(file)} alt={file.name} />
                    <button
                      type="button"
                      onClick={() => removePhoto(file)}
                      aria-label={t('form.photo.remove', { name: file.name })}
                      className={styles.photoRemove}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {photos.length < appConfig.maxPhotoCount && (
              <button
                type="button"
                className={styles.photoBtn}
                onClick={() => fileInputRef.current?.click()}
              >
                ＋ {t('form.photo.add')}
              </button>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setContactOpen((value) => !value)}
              className={styles.contactToggle}
            >
              <span className={styles.contactArrow} aria-hidden="true">
                {contactOpen ? '▾' : '▸'}
              </span>
              {t('form.contact.toggle')}{' '}
              <span className={styles.contactHint}>{t('form.contact.hint')}</span>
            </button>
            {contactOpen && (
              <div className={styles.contactFields}>
                <input
                  type="text"
                  value={user?.full_name ?? ''}
                  disabled
                  aria-label={t('auth.citizen.fullName')}
                  className={styles.contactInput}
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-label={t('auth.citizen.phone')}
                  placeholder={t('form.contact.phonePlaceholder')}
                  className={styles.contactInput}
                />
                <div className={styles.contactNote}>
                  <span aria-hidden="true">🔒</span>
                  {t('form.contact.note')}
                </div>
              </div>
            )}
          </div>

          {error && <div className={styles.errorBox}>{error}</div>}
          {dupWarning && (
            <div className={styles.dupBox}>
              {dupWarning}
              <div className={styles.dupActions}>
                <button
                  type="button"
                  className={styles.dupForce}
                  onClick={() => submit(true)}
                  disabled={submitting}
                >
                  {t('form.dup.force')}
                </button>
                <button
                  type="button"
                  className={styles.dupCancel}
                  onClick={() => setDupWarning(null)}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          )}

          <button
            className={`spring ${styles.submitBtn}`}
            onClick={() => submit(false)}
            disabled={submitting}
          >
            {submitting ? t('form.submitting') : t('form.submit')}{' '}
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className={styles.sideCol}>
          <div className={styles.card153}>
            <div aria-hidden="true" className={styles.card153Glow} />
            <div className={styles.card153Body}>
              <div className={styles.card153Eyebrow}>{t('form.side.eyebrow153')}</div>
              <div className={styles.card153Number}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.92)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 11.5a16 16 0 0 0 6 6l1-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z" />
                </svg>
                <div className={styles.card153Digits}>153</div>
              </div>
              <div className={styles.card153Text}>{t('form.side.text153')}</div>
            </div>
          </div>

          <div className={styles.sideCard}>
            <div className={styles.sideEyebrow}>{t('form.process.eyebrow')}</div>
            <div className={styles.sideTitle}>{t('form.process.title')}</div>
            <div className={styles.processList}>
              <div className={styles.processRow}>
                <span className={`${styles.processIcon} ${styles.processIconGreen}`}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className={styles.processHead}>
                    <span className={styles.processTitle}>{t('form.process.1.title')}</span>
                    <span className={styles.processNo}>01</span>
                  </div>
                  <div className={styles.processDesc}>{t('form.process.1.desc')}</div>
                </div>
              </div>
              <div className={styles.processRow}>
                <span className={`${styles.processIcon} ${styles.processIconTeal}`}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
                    <rect x="7" y="7" width="10" height="10" rx="2.5" />
                  </svg>
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className={styles.processHead}>
                    <span className={styles.processTitle}>{t('form.process.2.title')}</span>
                    <span className={styles.processNo}>02</span>
                  </div>
                  <div className={styles.processDesc}>{t('form.process.2.desc')}</div>
                </div>
              </div>
              <div className={styles.processRow}>
                <span className={`${styles.processIcon} ${styles.processIconGreen}`}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className={styles.processHead}>
                    <span className={styles.processTitle}>{t('form.process.3.title')}</span>
                    <span className={styles.processNo}>03</span>
                  </div>
                  <div className={styles.processDesc}>{t('form.process.3.desc')}</div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.sideCard}>
            <div className={styles.sideEyebrow}>{t('form.quick.eyebrow')}</div>
            <div className={styles.sideTitle}>{t('form.quick.title')}</div>
            <p className={styles.sideSub}>{t('form.quick.sub')}</p>
            {pendingPick && (
              <div className={styles.quickConfirm} role="status">
                {t('form.quick.confirm', { label: pendingPick.label[locale] })}
                <div className={styles.dupActions}>
                  <button
                    type="button"
                    className={styles.dupForce}
                    onClick={() => applyPick(pendingPick)}
                  >
                    {t('form.quick.replace')}
                  </button>
                  <button
                    type="button"
                    className={styles.dupCancel}
                    onClick={() => setPendingPick(null)}
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            )}
            <div className={styles.quickList}>
              {QUICK_PICKS.map((pick) => (
                <button
                  key={pick.label.tr}
                  type="button"
                  onClick={() => handlePick(pick)}
                  className={styles.quickBtn}
                >
                  <span
                    className={styles.quickDot}
                    style={{ background: pick.fg }}
                    aria-hidden="true"
                  />
                  <span className={styles.quickLabel}>{pick.label[locale]}</span>
                  <span className={styles.quickPlus} aria-hidden="true">
                    ＋
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
