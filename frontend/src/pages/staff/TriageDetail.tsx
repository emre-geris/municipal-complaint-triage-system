import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { apiErrorMessage, mediaUrl } from '../../api/client'
import { useComplaintPhotos } from '../../api/complaints'
import {
  useCategoryOverride,
  useClearModeration,
  useConfirmDuplicate,
  useReanalyzeComplaint,
  useRevealContact,
  useRouteToDepartment,
  useSetSecondaryCategories,
  useSplitDuplicate,
  useStaffComplaint,
  useUpdateComplaintStatus,
} from '../../api/staff'
import type { StaffContact } from '../../api/types'
import {
  CATEGORY_SLUGS,
  STATUS_SLUGS,
  categoryBySlug,
  departmentBySlug,
  priorityBySlug,
  statusBySlug,
  type StatusSlug,
} from '../../domain/taxonomy'
import {
  ANALYSIS_BADGES,
  STATUS_VISUALS,
  URGENCY_VISUALS,
} from '../../domain/visuals'
import { fmtAgo } from '../../utils/dates'
import styles from './TriageTab.module.css'

/** Mutation error line: Turkish API detail, or a Turkish fallback. */
function errorText(error: unknown): string | null {
  return error === null || error === undefined ? null : apiErrorMessage(error)
}

/** Mirrors backend MAX_SECONDARY_CATEGORIES — the add control hides at the cap. */
const MAX_SECONDARY = 2

/**
 * Triage detail aside: complaint header + badges, original text and
 * photos, KVKK-audited contact reveal, the AI assessment panel, and the
 * staff actions (category override, 5-status update with rejection
 * reason, route-to-department, duplicate merge/split, moderation clear).
 */
export function TriageDetail({
  complaintId,
  onClose,
}: {
  complaintId: number
  onClose: () => void
}) {
  const navigate = useNavigate()
  const { data: detail, isError, error } = useStaffComplaint(complaintId)
  const { data: photos } = useComplaintPhotos(complaintId)

  const [revealedContact, setRevealedContact] = useState<StaffContact | null>(null)
  const [contactVisible, setContactVisible] = useState(false)
  const [rejectionOpen, setRejectionOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')

  const override = useCategoryOverride()
  const setSecondary = useSetSecondaryCategories()
  const statusUpdate = useUpdateComplaintStatus()
  const route = useRouteToDepartment()
  const reveal = useRevealContact()
  const clearModeration = useClearModeration()
  const confirmDuplicate = useConfirmDuplicate()
  const splitDuplicate = useSplitDuplicate()
  const reanalyze = useReanalyzeComplaint()

  useEffect(() => {
    setRevealedContact(null)
    setContactVisible(false)
    setRejectionOpen(false)
    setRejectionReason('')
  }, [complaintId])

  if (isError) {
    return (
      <div className={styles.detail}>
        <div className={styles.actionError} role="alert">
          {apiErrorMessage(error, 'Şikayet detayı yüklenemedi, lütfen tekrar deneyin.')}
        </div>
      </div>
    )
  }

  if (!detail) {
    return (
      <div className={styles.detail} role="status">
        Yükleniyor…
      </div>
    )
  }

  const statusVisual = STATUS_VISUALS[detail.status]
  const terminal = detail.status === 'kapatildi' || detail.status === 'reddedildi'
  const contact = contactVisible && revealedContact ? revealedContact : detail.contact
  const photoItems = photos?.items ?? []

  const handleReveal = () => {
    if (contactVisible) {
      setContactVisible(false)
      return
    }
    if (revealedContact) {
      setContactVisible(true)
      return
    }
    reveal.mutate(
      { id: complaintId },
      {
        onSuccess: (data) => {
          setRevealedContact(data)
          setContactVisible(true)
        },
      },
    )
  }

  const handleStatus = (slug: StatusSlug) => {
    if (slug === 'reddedildi') {
      setRejectionOpen(true)
      return
    }
    setRejectionOpen(false)
    statusUpdate.mutate({ id: complaintId, status: slug })
  }

  const statusDisabled = (slug: StatusSlug) =>
    statusUpdate.isPending ||
    terminal ||
    slug === detail.status ||
    (slug === 'alindi' && detail.status !== 'alindi')

  return (
    <div className={styles.detail}>
      <div className={styles.detailHead}>
        <div className={styles.detailHeadText}>
          <div className={styles.detailRef}>{detail.reference}</div>
          <h2 className={styles.detailTitle}>{detail.text}</h2>
        </div>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Detayı kapat">
          ✕
        </button>
      </div>

      <div className={styles.badges}>
        {detail.priority_slug ? (
          <span
            className={styles.detailUrg}
            style={{
              background: URGENCY_VISUALS[detail.priority_slug].badgeBg,
              color: URGENCY_VISUALS[detail.priority_slug].badgeFg,
            }}
          >
            <span aria-hidden="true">{priorityBySlug[detail.priority_slug].icon}</span>
            {priorityBySlug[detail.priority_slug].labelUpper}
          </span>
        ) : (
          <span
            className={styles.detailUrg}
            style={{
              background:
                detail.analysis_status === 'failed'
                  ? ANALYSIS_BADGES.failed.bg
                  : ANALYSIS_BADGES.pending.bg,
              color:
                detail.analysis_status === 'failed'
                  ? ANALYSIS_BADGES.failed.fg
                  : ANALYSIS_BADGES.pending.fg,
            }}
          >
            {detail.analysis_status === 'failed'
              ? ANALYSIS_BADGES.failed.label
              : ANALYSIS_BADGES.pending.label}
          </span>
        )}
        <span
          className={styles.detailStatus}
          style={{ background: statusVisual.bg, color: statusVisual.fg }}
        >
          <span
            className={styles.statusDot}
            style={{ background: statusVisual.dot }}
            aria-hidden="true"
          />
          {statusBySlug[detail.status].label}
        </span>
        {detail.category_slug && (
          <span className={styles.detailCat}>
            {categoryBySlug[detail.category_slug].label}
          </span>
        )}
        {detail.report_count > 1 && (
          <span className={styles.tagReports}>+{detail.report_count} bildirim</span>
        )}
        {detail.moderation_flagged && (
          <span className={styles.tagModeration}>moderasyon</span>
        )}
      </div>

      <p className={styles.fullText}>{detail.text}</p>

      {photoItems.length > 0 && (
        <div className={styles.photoGrid}>
          {photoItems.map((photo) => (
            <a
              key={photo.id}
              href={mediaUrl(photo.id)}
              target="_blank"
              rel="noreferrer"
            >
              <img
                className={styles.photoThumb}
                src={mediaUrl(photo.id)}
                alt={photo.original_name}
              />
            </a>
          ))}
        </div>
      )}

      <div className={styles.locRow}>
        <span aria-hidden="true" className={styles.locPin}>
          📍
        </span>
        {detail.address ?? 'Konum belirtilmedi'}
        {detail.lat !== null && detail.lon !== null && (
          <button
            className={styles.mapLink}
            onClick={() => navigate(`/personel/harita?ac=${detail.id}`)}
          >
            Haritada gör
          </button>
        )}
      </div>

      <div className={styles.cardBox}>
        <div className={styles.cardBoxHead}>
          <span className={styles.cardBoxTitle}>İletişim Bilgileri</span>
          <button
            className={styles.revealBtn}
            onClick={handleReveal}
            disabled={reveal.isPending}
          >
            {contactVisible ? 'Maskele' : 'Bilgileri Gör'}
          </button>
        </div>
        <div className={styles.contactLine}>{contact.name}</div>
        <div className={styles.contactLine}>{contact.phone ?? '—'}</div>
        <div className={styles.contactLine}>{contact.email}</div>
        {errorText(reveal.error) && (
          <div className={styles.actionError}>{errorText(reveal.error)}</div>
        )}
        <div className={styles.kvkkNote}>
          Kişisel veriler varsayılan olarak maskelidir. Görüntüleme işlemi kayıt
          altına alınır (KVKK).
        </div>
      </div>

      <div className={styles.aiPanel}>
        <div className={styles.aiHead}>
          <span className={styles.aiChip} aria-hidden="true">
            AI
          </span>
          <span className={styles.aiTitle}>YAPAY ZEKÂ DEĞERLENDİRMESİ</span>
        </div>
        {detail.ai ? (
          <>
            <p className={styles.aiReasoning}>{detail.ai.reasoning}</p>
            {detail.ai.signals.length > 0 && (
              <div className={styles.aiSignals}>
                {detail.ai.signals.map((signal) => (
                  <span key={signal} className={styles.aiSignal}>
                    "{signal}"
                  </span>
                ))}
              </div>
            )}
            {detail.ai.confidence !== null && (
              <div className={styles.confBlock}>
                <div className={styles.confLabelRow}>
                  <span>Güven skoru</span>
                  <span className={styles.confPct}>{detail.ai.confidence}%</span>
                </div>
                <div className={styles.confTrack}>
                  <div
                    className={styles.confFill}
                    style={{ width: `${detail.ai.confidence}%` }}
                  />
                </div>
              </div>
            )}
            {detail.ai.verification_verdict && (
              <div
                className={
                  detail.ai.verification_verdict === 'supheli'
                    ? styles.judgeSuspect
                    : styles.judgeConfirmed
                }
              >
                <div className={styles.judgeHead}>
                  <span aria-hidden="true">
                    {detail.ai.verification_verdict === 'supheli' ? '⚠' : '✓'}
                  </span>
                  {detail.ai.verification_verdict === 'supheli'
                    ? 'İkinci değerlendirme: incelenmeli'
                    : 'İkinci değerlendirme: onaylandı'}
                </div>
                {detail.ai.verification_reason && (
                  <p className={styles.judgeReason}>{detail.ai.verification_reason}</p>
                )}
              </div>
            )}
            {detail.ai.photo_findings.length > 0 && (
              <>
                <div className={styles.aiPhotoTitle}>Fotoğraf Bulguları</div>
                {detail.ai.photo_findings.map((finding, index) => (
                  <p key={index} className={styles.aiPhotoLine}>
                    {finding.description}
                  </p>
                ))}
              </>
            )}
          </>
        ) : detail.analysis_status === 'failed' ? (
          <p className={styles.aiPendingNote}>
            AI analizi başarısız oldu. Periyodik tarama yeniden deneyecek.
          </p>
        ) : (
          <p className={styles.aiPendingNote}>AI analizi sürüyor…</p>
        )}
        {detail.analysis_status === 'failed' && !terminal && (
          <div className={styles.pairActions}>
            <button
              className={styles.primaryBtn}
              onClick={() => reanalyze.mutate({ id: complaintId })}
              disabled={reanalyze.isPending}
            >
              Yeniden Analiz Et
            </button>
          </div>
        )}
        {errorText(reanalyze.error) && (
          <div className={styles.actionError}>{errorText(reanalyze.error)}</div>
        )}
      </div>

      {detail.moderation_flagged && (
        <div className={styles.moderationBox}>
          <div className={styles.moderationTitle}>Moderasyon</div>
          <p className={styles.moderationReason}>
            {detail.ai?.moderation_reason ??
              'Yapay zekâ bu metinde uygunsuz içerik işaretledi.'}
          </p>
          <div className={styles.pairActions}>
            <button
              className={styles.ghostBtn}
              onClick={() => clearModeration.mutate({ id: complaintId })}
              disabled={clearModeration.isPending}
            >
              İşareti Kaldır
            </button>
          </div>
          {errorText(clearModeration.error) && (
            <div className={styles.actionError}>
              {errorText(clearModeration.error)}
            </div>
          )}
          <div className={styles.actionHint}>
            Reddetmek için: Durumu Güncelle → Reddedildi (gerekçe zorunlu).
          </div>
        </div>
      )}

      {detail.duplicate && (
        <div className={styles.cardBox}>
          <div className={styles.cardBoxTitle}>Mükerrer Bildirimler</div>
          <div className={styles.memberList}>
            {detail.duplicate.members.map((member) => (
              <div key={member.id} className={styles.memberRow}>
                <span>{member.reference}</span>
                <span
                  className={styles.statusPill}
                  style={{
                    background: STATUS_VISUALS[member.status].bg,
                    color: STATUS_VISUALS[member.status].fg,
                  }}
                >
                  {statusBySlug[member.status].label}
                </span>
                <span className={styles.memberTime}>{fmtAgo(member.created_at)}</span>
              </div>
            ))}
          </div>
          {detail.duplicate.is_confirmed ? (
            <>
              <div className={styles.actionHint}>
                Bu kayıt {detail.report_count} bildirimi temsil ediyor; durum
                güncellemeleri tüm bildirimlere uygulanır.
              </div>
              <div className={styles.pairActions}>
                <button
                  className={styles.ghostBtn}
                  onClick={() => splitDuplicate.mutate({ id: complaintId })}
                  disabled={splitDuplicate.isPending}
                >
                  Grubu Ayır
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={styles.actionHint}>
                Yapay zekâ bu bildirimleri aynı sorunun kopyaları olarak öneriyor.
              </div>
              <div className={styles.pairActions}>
                <button
                  className={styles.primaryBtn}
                  onClick={() => confirmDuplicate.mutate({ id: complaintId })}
                  disabled={confirmDuplicate.isPending}
                >
                  Birleştir
                </button>
                <button
                  className={styles.ghostBtn}
                  onClick={() => splitDuplicate.mutate({ id: complaintId })}
                  disabled={splitDuplicate.isPending}
                >
                  Ayır
                </button>
              </div>
            </>
          )}
          {(errorText(confirmDuplicate.error) ?? errorText(splitDuplicate.error)) && (
            <div className={styles.actionError}>
              {errorText(confirmDuplicate.error) ?? errorText(splitDuplicate.error)}
            </div>
          )}
        </div>
      )}

      <div className={styles.cardBox}>
        <div className={styles.cardBoxTitle}>Kategoriyi Düzelt</div>
        <div className={styles.chipRowTight}>
          {CATEGORY_SLUGS.map((slug) => (
            <button
              key={slug}
              className={
                detail.category_slug === slug
                  ? `${styles.chip} ${styles.chipActive}`
                  : styles.chip
              }
              onClick={() => {
                if (detail.category_slug !== slug) {
                  override.mutate({ id: complaintId, category_slug: slug })
                }
              }}
              disabled={override.isPending || terminal}
            >
              {categoryBySlug[slug].label}
            </button>
          ))}
        </div>
        {errorText(override.error) && (
          <div className={styles.actionError}>{errorText(override.error)}</div>
        )}
        {detail.is_category_overridden && detail.ai?.category_slug && (
          <div className={styles.overrideNote}>
            Personel düzeltmesi uygulandı — model önerisi:{' '}
            {categoryBySlug[detail.ai.category_slug].label}. Düzeltmeler modelin
            eğitimine geri beslenir.
          </div>
        )}
      </div>

      {detail.category_slug && (
        <div className={styles.cardBox}>
          <div className={styles.cardBoxTitle}>İlgili Kategoriler</div>
          <p className={styles.actionHint}>
            Şikayetin ayrıca girdiği diğer kategoriler — bilgi amaçlıdır,
            yönlendirmeyi ve önceliği değiştirmez.
          </p>
          <div className={styles.secondaryTags}>
            {detail.secondary_categories.length === 0 && (
              <span className={styles.secondaryEmpty}>İlgili kategori eklenmemiş.</span>
            )}
            {detail.secondary_categories.map((slug) => (
              <span key={slug} className={styles.secondaryTag}>
                {categoryBySlug[slug].label}
                {!terminal && (
                  <button
                    className={styles.secondaryRemove}
                    aria-label={`${categoryBySlug[slug].label} etiketini kaldır`}
                    disabled={setSecondary.isPending}
                    onClick={() =>
                      setSecondary.mutate({
                        id: complaintId,
                        category_slugs: detail.secondary_categories.filter(
                          (s) => s !== slug,
                        ),
                      })
                    }
                  >
                    ✕
                  </button>
                )}
              </span>
            ))}
          </div>
          {!terminal && detail.secondary_categories.length < MAX_SECONDARY && (
            <select
              className={styles.secondaryAdd}
              value=""
              disabled={setSecondary.isPending}
              aria-label="İlgili kategori ekle"
              onChange={(event) => {
                const slug = event.target.value
                if (!slug) return
                setSecondary.mutate({
                  id: complaintId,
                  category_slugs: [
                    ...detail.secondary_categories,
                    slug as (typeof detail.secondary_categories)[number],
                  ],
                })
              }}
            >
              <option value="">+ İlgili kategori ekle…</option>
              {CATEGORY_SLUGS.filter(
                (slug) =>
                  slug !== detail.category_slug &&
                  !detail.secondary_categories.includes(slug),
              ).map((slug) => (
                <option key={slug} value={slug}>
                  {categoryBySlug[slug].label}
                </option>
              ))}
            </select>
          )}
          {errorText(setSecondary.error) && (
            <div className={styles.actionError}>{errorText(setSecondary.error)}</div>
          )}
        </div>
      )}

      <div className={styles.cardBox}>
        <div className={styles.cardBoxTitle}>Durumu Güncelle</div>
        <div className={styles.statusGrid}>
          {STATUS_SLUGS.map((slug) => {
            const active = detail.status === slug
            const visual = STATUS_VISUALS[slug]
            return (
              <button
                key={slug}
                className={
                  active
                    ? `${styles.statusOption} ${styles.statusOptionActive}`
                    : styles.statusOption
                }
                style={
                  active
                    ? {
                        borderColor: visual.fg,
                        background: visual.bg,
                        color: visual.fg,
                      }
                    : undefined
                }
                onClick={() => handleStatus(slug)}
                disabled={statusDisabled(slug)}
              >
                {statusBySlug[slug].label}
              </button>
            )
          })}
        </div>
        {rejectionOpen && !terminal && (
          <div className={styles.reasonBox}>
            <textarea
              className={styles.reasonInput}
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              aria-label="Reddetme gerekçesi"
              placeholder="Reddetme gerekçesi (vatandaşa iletilir)…"
            />
            <div className={styles.reasonActions}>
              <button
                className={styles.dangerBtn}
                disabled={!rejectionReason.trim() || statusUpdate.isPending}
                onClick={() =>
                  statusUpdate.mutate(
                    {
                      id: complaintId,
                      status: 'reddedildi',
                      rejection_reason: rejectionReason.trim(),
                    },
                    {
                      onSuccess: () => {
                        setRejectionOpen(false)
                        setRejectionReason('')
                      },
                    },
                  )
                }
              >
                Reddet
              </button>
              <button className={styles.ghostBtn} onClick={() => setRejectionOpen(false)}>
                Vazgeç
              </button>
            </div>
          </div>
        )}
        {(errorText(statusUpdate.error) ?? errorText(route.error)) && (
          <div className={styles.actionError}>
            {errorText(statusUpdate.error) ?? errorText(route.error)}
          </div>
        )}
        {terminal && (
          <div className={styles.actionHint}>
            {detail.status === 'reddedildi' && detail.rejection_reason
              ? `Reddedildi — gerekçe: ${detail.rejection_reason}`
              : 'Kapatılmış veya reddedilmiş şikayet güncellenemez.'}
          </div>
        )}
        {detail.objection_used && detail.objection_note && (
          <div className={styles.actionHint}>
            Vatandaş itirazı — "{detail.objection_note}"
          </div>
        )}
        {detail.status === 'alindi' && detail.department_slug && (
          <button
            className={styles.routeBtn}
            onClick={() => route.mutate({ id: complaintId })}
            disabled={route.isPending}
          >
            Birime Yönlendir → {departmentBySlug[detail.department_slug].label}
          </button>
        )}
      </div>
    </div>
  )
}
