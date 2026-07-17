import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { useAiPreview } from '../../api/aiPreview'
import { useMe, useUpdateProfile } from '../../api/auth'
import { ApiError } from '../../api/client'
import { uploadPhotos, useCreateComplaint } from '../../api/complaints'
import { AppShell } from '../../components/layout/AppShell'
import { appConfig } from '../../config/appConfig'
import { categoryBySlug, departmentBySlug, priorityBySlug } from '../../domain/taxonomy'
import { URGENCY_VISUALS } from '../../domain/visuals'
import styles from './ComplaintFormPage.module.css'
import { LocationPicker, type LatLon } from './LocationPicker'

/** "Sık bildirilen sorunlar" — prototype quick picks (label/text/dot color). */
const QUICK_PICKS = [
  { label: 'Yol / Kaldırım', text: 'Kaldırımda büyük bir çukur oluştu, yayalar için tehlike yaratıyor.', fg: '#4A6B2E' },
  { label: 'Çöp / Temizlik', text: 'Sokağımızdaki çöp konteyneri günlerdir boşaltılmadı, etrafa kötü koku yayılıyor.', fg: '#4E7E86' },
  { label: 'Su / Kanalizasyon', text: 'Cadde üzerinde su borusu patladı, yol su altında kaldı.', fg: '#3C5C7D' },
  { label: 'Aydınlatma', text: 'Sokak lambası günlerdir yanmıyor, akşamları çok karanlık oluyor.', fg: '#9A7326' },
  { label: 'Park / Yeşil Alan', text: 'Parktaki oyun grubu kırılmış, çocuklar için tehlikeli durumda.', fg: '#4A6B2E' },
  { label: 'Gürültü / Zabıta', text: 'Gece geç saatlerde yüksek sesle gürültü yapılıyor, uyuyamıyoruz.', fg: '#A2564A' },
]

function AiPreviewPanel({ text }: { text: string }) {
  const preview = useAiPreview(text)

  if (preview.status === 'hint') {
    return (
      <div className={styles.aiHint}>
        <span className={styles.aiHintMark} aria-hidden="true">
          AI
        </span>
        Yazmaya başlayın; kategori ve aciliyet anında burada tahmin edilecek.
      </div>
    )
  }

  if (preview.status === 'unavailable') {
    return (
      <div className={styles.aiHint}>
        <span className={styles.aiHintMark} aria-hidden="true">
          AI
        </span>
        Anlık değerlendirme şu anda kullanılamıyor; şikayetinizi yine de
        gönderebilirsiniz.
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
        <span className={styles.aiTitle}>ANLIK DEĞERLENDİRME</span>
        <span className={styles.aiLive}>
          <span className={styles.aiLiveDot} aria-hidden="true" />
          canlı
        </span>
      </div>

      {preview.status === 'loading' && !result && (
        <div className={styles.aiLoadingText}>
          <span className={styles.aiSpinner} aria-hidden="true" />
          Yapay zekâ değerlendiriyor…
        </div>
      )}

      {result && urgency && (
        <>
          <div className={styles.aiChips} style={{ opacity: preview.status === 'loading' ? 0.55 : 1 }}>
            <span className={styles.aiChip}>
              <span className={styles.aiChipTag}>KATEGORİ</span>
              {categoryBySlug[result.category_slug].label}
            </span>
            <span
              className={styles.aiUrgBadge}
              style={{ background: urgency.badgeBg, color: urgency.badgeFg }}
            >
              <span aria-hidden="true">{priorityBySlug[result.priority_slug].icon}</span>
              {priorityBySlug[result.priority_slug].labelUpper}
            </span>
            <span className={styles.aiChip}>
              <span className={styles.aiChipTag}>BİRİM</span>
              {result.department_slug
                ? departmentBySlug[result.department_slug].label
                : '—'}
            </span>
          </div>
          <div style={{ marginTop: 12 }}>
            <div className={styles.aiConfRow}>
              <span>tahmin güveni</span>
              <span>{result.confidence}%</span>
            </div>
            <div className={styles.aiConfTrack}>
              <div className={styles.aiConfFill} style={{ width: `${result.confidence}%` }} />
            </div>
          </div>
          <div className={styles.aiDisclaimer}>
            Bu ön değerlendirme personel tarafından doğrulanır; gönderdikten sonra
            değişebilir.
          </div>
        </>
      )}
    </div>
  )
}

export function ComplaintFormPage() {
  const navigate = useNavigate()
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
  const [pendingPick, setPendingPick] = useState<(typeof QUICK_PICKS)[number] | null>(null)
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
        setError(`En fazla ${appConfig.maxPhotoCount} fotoğraf ekleyebilirsiniz.`)
        break
      }
      if (file.size > appConfig.maxPhotoSizeMb * 1024 * 1024) {
        setError(
          `"${file.name}" çok büyük; her fotoğraf en fazla ${appConfig.maxPhotoSizeMb} MB olabilir.`,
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

  const applyPick = (pick: (typeof QUICK_PICKS)[number]) => {
    setText(pick.text)
    setPendingPick(null)
    const el = textareaRef.current
    if (el) {
      el.focus()
      // Caret to the end once React has applied the new value
      requestAnimationFrame(() => el.setSelectionRange(pick.text.length, pick.text.length))
    }
  }

  const handlePick = (pick: (typeof QUICK_PICKS)[number]) => {
    // Hand-typed text is never overwritten silently; templates are fair game
    const handTyped = text.trim() !== '' && !QUICK_PICKS.some((p) => p.text === text)
    if (handTyped) setPendingPick(pick)
    else applyPick(pick)
  }

  const useMyLocation = () => {
    setError(null)
    if (!navigator.geolocation) {
      setError('Tarayıcınız konum servisini desteklemiyor; haritadan seçebilirsiniz.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lon: position.coords.longitude })
        setGpsUsed(true)
      },
      () => {
        setError(
          'Konumunuza erişilemedi; haritadan seçerek işaretleyebilirsiniz.',
        )
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  const submit = async (force: boolean) => {
    setError(null)
    setDupWarning(null)
    if (text.trim().length < 10) {
      setError('Şikayet metni en az 10 karakter olmalıdır.')
      return
    }
    if (!location) {
      setError('Lütfen konumu işaretleyin; ekiplerin doğru adrese gitmesi için gerekli.')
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
        setError(err instanceof ApiError ? err.message : 'Bağlantı hatası oluştu.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell title="Şikayet Bildir">
      <section className={styles.intro}>
        <h1 className={styles.pageTitle}>Şikayet Bildir</h1>
        <p className={styles.pageSub}>
          Sorununuzu birkaç cümleyle anlatın; yapay zekâ kategoriyi ve aciliyeti anında
          değerlendirsin, doğru müdürlüğe iletsin.
        </p>
      </section>

      <section className={`rg2 ${styles.grid}`}>
        <div className={styles.formCard}>
          <label style={{ display: 'block' }}>
            <span className={styles.sectionLabel}>
              01 · Sorununuz <span className={styles.required}>*</span>
            </span>
            <textarea
              ref={textareaRef}
              rows={4}
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setPendingPick(null)
              }}
              placeholder="Örn. Sokağımızdaki rögar kapağı açık, tehlike yaratıyor…"
              className={styles.textarea}
            />
          </label>

          <AiPreviewPanel text={text} />

          <div>
            <span className={styles.sectionLabel}>
              02 · Konum <span className={styles.required}>*</span>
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
                    <span>Konum işaretlenmedi</span>
                  </div>
                )}
              </div>
              <div className={styles.mapButtons}>
                <button
                  type="button"
                  onClick={useMyLocation}
                  className={`${styles.mapBtn} ${location && gpsUsed ? styles.mapBtnActive : ''}`}
                >
                  {location && gpsUsed ? '✓ Konum alındı' : '⌖ Konumumu kullan'}
                </button>
                <button
                  type="button"
                  onClick={() => setPickMode((value) => !value)}
                  className={`${styles.mapBtn} ${pickMode ? styles.mapBtnActive : ''}`}
                >
                  {pickMode ? '✓ Haritaya dokunarak işaretleyin' : 'Haritadan seç'}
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
                      aria-label={`${file.name} fotoğrafını kaldır`}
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
                ＋ Fotoğraf ekle (isteğe bağlı)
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
              İletişim bilgisi bırak{' '}
              <span className={styles.contactHint}>
                (isteğe bağlı · durum bildirimleri için)
              </span>
            </button>
            {contactOpen && (
              <div className={styles.contactFields}>
                <input
                  type="text"
                  value={user?.full_name ?? ''}
                  disabled
                  aria-label="Ad Soyad"
                  className={styles.contactInput}
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-label="Telefon"
                  placeholder="Telefon (05__ ___ __ __)"
                  className={styles.contactInput}
                />
                <div className={styles.contactNote}>
                  <span aria-hidden="true">🔒</span>
                  Bilgileriniz yalnızca bu şikayetin takibi için kullanılır ve personel
                  ekranında maskeli görünür.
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
                  Yine de Gönder
                </button>
                <button
                  type="button"
                  className={styles.dupCancel}
                  onClick={() => setDupWarning(null)}
                >
                  Vazgeç
                </button>
              </div>
            </div>
          )}

          <button
            className={`spring ${styles.submitBtn}`}
            onClick={() => submit(false)}
            disabled={submitting}
          >
            {submitting ? 'Gönderiliyor…' : 'Şikayeti Gönder'}{' '}
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className={styles.sideCol}>
          <div className={styles.card153}>
            <div aria-hidden="true" className={styles.card153Glow} />
            <div className={styles.card153Body}>
              <div className={styles.card153Eyebrow}>7/24 Çözüm Merkezi</div>
              <div className={styles.card153Number}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.92)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 11.5a16 16 0 0 0 6 6l1-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z" />
                </svg>
                <div className={styles.card153Digits}>153</div>
              </div>
              <div className={styles.card153Text}>
                Yazmakta zorlanıyorsanız telefonla bildirin; bizim ekibimiz sizin için
                kaydeder.
              </div>
            </div>
          </div>

          <div className={styles.sideCard}>
            <div className={styles.sideEyebrow}>Süreç</div>
            <div className={styles.sideTitle}>Gönderdikten sonra ne oluyor?</div>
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
                    <span className={styles.processTitle}>Kaydedilir</span>
                    <span className={styles.processNo}>01</span>
                  </div>
                  <div className={styles.processDesc}>
                    Bildiriminiz anında sisteme düşer ve takip numarası oluşturulur.
                  </div>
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
                    <span className={styles.processTitle}>Önceliklendirilir</span>
                    <span className={styles.processNo}>02</span>
                  </div>
                  <div className={styles.processDesc}>
                    Yapay zekâ kategoriyi ve aciliyeti belirler, doğru birime yönlendirir.
                  </div>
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
                    <span className={styles.processTitle}>Çözülür</span>
                    <span className={styles.processNo}>03</span>
                  </div>
                  <div className={styles.processDesc}>
                    Saha ekibi müdahale eder; her aşamada bildirimle bilgilendirilirsiniz.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.sideCard}>
            <div className={styles.sideEyebrow}>Hızlı başla</div>
            <div className={styles.sideTitle}>Sık bildirilen sorunlar</div>
            <p className={styles.sideSub}>Bir konu seçin, açıklama sizin için hazırlansın.</p>
            {pendingPick && (
              <div className={styles.quickConfirm} role="status">
                Yazdığınız açıklama "{pendingPick.label}" şablonuyla değiştirilsin mi?
                <div className={styles.dupActions}>
                  <button
                    type="button"
                    className={styles.dupForce}
                    onClick={() => applyPick(pendingPick)}
                  >
                    Değiştir
                  </button>
                  <button
                    type="button"
                    className={styles.dupCancel}
                    onClick={() => setPendingPick(null)}
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}
            <div className={styles.quickList}>
              {QUICK_PICKS.map((pick) => (
                <button
                  key={pick.label}
                  type="button"
                  onClick={() => handlePick(pick)}
                  className={styles.quickBtn}
                >
                  <span
                    className={styles.quickDot}
                    style={{ background: pick.fg }}
                    aria-hidden="true"
                  />
                  <span className={styles.quickLabel}>{pick.label}</span>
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
