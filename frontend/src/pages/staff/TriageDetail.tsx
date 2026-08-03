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
import { CategoryTag } from '../../components/ui/badges'
import { TranslatableText } from '../../components/ui/TranslatableText'
import {
  CATEGORY_SLUGS,
  STATUS_SLUGS,
  categoryLabel,
  priorityBySlug,
  priorityLabelUpper,
  statusLabel,
  type StatusSlug,
} from '../../domain/taxonomy'
import {
  ANALYSIS_BADGES,
  STATUS_VISUALS,
  URGENCY_VISUALS,
} from '../../domain/visuals'
import { useLocale, useT, type TFunction } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import { fmtAgo } from '../../utils/dates'
import styles from './TriageTab.module.css'

/** Mutation error line: localized API detail, or the generic fallback. */
function errorText(error: unknown, t: TFunction): string | null {
  return error === null || error === undefined
    ? null
    : apiErrorMessage(error, t('common.genericError'))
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
  const t = useT()
  const { locale } = useLocale()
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
          {apiErrorMessage(error, t('tri.detail.loadError'))}
        </div>
      </div>
    )
  }

  if (!detail) {
    return (
      <div className={styles.detail} role="status">
        {t('common.loading')}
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
        <button className={styles.closeBtn} onClick={onClose} aria-label={t('tri.detail.closeAria')}>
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
            {priorityLabelUpper(detail.priority_slug, locale)}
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
              ? t('tri.badge.error')
              : t('tri.badge.analyzing')}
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
          {statusLabel(detail.status, locale)}
        </span>
        {detail.category_slug && <CategoryTag category={detail.category_slug} />}
        {detail.report_count > 1 && (
          <span className={styles.tagReports}>{t('tri.tag.reports', { n: detail.report_count })}</span>
        )}
        {detail.moderation_flagged && (
          <span className={styles.tagModeration}>{t('tri.tag.moderation')}</span>
        )}
      </div>

      <div className={styles.aiPanel}>
        <div className={styles.aiHead}>
          <span className={styles.aiChip} aria-hidden="true">
            AI
          </span>
          <span className={styles.aiTitle}>{t('tri.ai.title')}</span>
        </div>
        {detail.ai ? (
          <>
            {detail.ai.reasoning && (
              <TranslatableText
                text={detail.ai.reasoning}
                className={styles.aiReasoning}
                sourceLang="tr"
              />
            )}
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
                  <span>{t('tri.ai.confidence')}</span>
                  <span className={styles.confPct}>{t('common.pct', { n: detail.ai.confidence })}</span>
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
                    ? t('tri.ai.verifySuspect')
                    : t('tri.ai.verifyConfirmed')}
                </div>
                {detail.ai.verification_reason && (
                  <p className={styles.judgeReason}>{detail.ai.verification_reason}</p>
                )}
              </div>
            )}
            {detail.ai.photo_findings.length > 0 && (
              <>
                <div className={styles.aiPhotoTitle}>{t('tri.ai.photoFindings')}</div>
                {detail.ai.photo_findings.map((finding, index) => (
                  <p key={index} className={styles.aiPhotoLine}>
                    {finding.description}
                    {finding.inappropriate ? (
                      <span className={styles.photoFlag}>
                        {t('tri.ai.photoFlagged')}
                      </span>
                    ) : finding.matches_text === false ? (
                      <span className={styles.photoUnrelated}>
                        {t('tri.ai.photoUnrelated')}
                      </span>
                    ) : null}
                  </p>
                ))}
              </>
            )}
          </>
        ) : detail.analysis_status === 'failed' ? (
          <p className={styles.aiPendingNote}>{t('tri.ai.failed')}</p>
        ) : (
          <p className={styles.aiPendingNote}>{t('tri.ai.running')}</p>
        )}
        {detail.analysis_status === 'failed' && !terminal && (
          <div className={styles.pairActions}>
            <button
              className={styles.primaryBtn}
              onClick={() => reanalyze.mutate({ id: complaintId })}
              disabled={reanalyze.isPending}
            >
              {t('tri.ai.reanalyze')}
            </button>
          </div>
        )}
        {errorText(reanalyze.error, t) && (
          <div className={styles.actionError}>{errorText(reanalyze.error, t)}</div>
        )}
      </div>

      <TranslatableText
        text={detail.text}
        className={styles.fullText}
        sourceLang={(detail.ai?.detected_language as Locale) ?? 'tr'}
      />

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
        {detail.address ?? t('ov.noLocation')}
        {detail.lat !== null && detail.lon !== null && (
          <button
            className={styles.mapLink}
            onClick={() => navigate(`/personel/harita?ac=${detail.id}`)}
          >
            {t('tri.seeOnMap')}
          </button>
        )}
      </div>

      <div className={styles.cardBox}>
        <div className={styles.cardBoxHead}>
          <span className={styles.cardBoxTitle}>{t('tri.contact.title')}</span>
          <button
            className={styles.revealBtn}
            onClick={handleReveal}
            disabled={reveal.isPending}
          >
            {contactVisible ? t('tri.contact.mask') : t('tri.contact.reveal')}
          </button>
        </div>
        <div className={styles.contactLine}>{contact.name}</div>
        <div className={styles.contactLine}>{contact.phone ?? '—'}</div>
        <div className={styles.contactLine}>{contact.email}</div>
        {errorText(reveal.error, t) && (
          <div className={styles.actionError}>{errorText(reveal.error, t)}</div>
        )}
        <div className={styles.kvkkNote}>{t('tri.contact.kvkk')}</div>
      </div>

      {detail.moderation_flagged && (
        <div className={styles.moderationBox}>
          <div className={styles.moderationTitle}>{t('tri.mod.title')}</div>
          <p className={styles.moderationReason}>
            {detail.ai?.moderation_reason ?? t('tri.mod.defaultReason')}
          </p>
          <div className={styles.pairActions}>
            <button
              className={styles.ghostBtn}
              onClick={() => clearModeration.mutate({ id: complaintId })}
              disabled={clearModeration.isPending}
            >
              {t('tri.mod.clear')}
            </button>
          </div>
          {errorText(clearModeration.error, t) && (
            <div className={styles.actionError}>
              {errorText(clearModeration.error, t)}
            </div>
          )}
          <div className={styles.actionHint}>{t('tri.mod.rejectHint')}</div>
        </div>
      )}

      {detail.duplicate && (
        <div className={styles.cardBox}>
          <div className={styles.cardBoxTitle}>{t('tri.dup.title')}</div>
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
                  {statusLabel(member.status, locale)}
                </span>
                <span className={styles.memberTime}>{fmtAgo(member.created_at, locale)}</span>
              </div>
            ))}
          </div>
          {detail.duplicate.is_confirmed ? (
            <>
              <div className={styles.actionHint}>
                {t('tri.dup.confirmedHint', { n: detail.report_count })}
              </div>
              <div className={styles.pairActions}>
                <button
                  className={styles.ghostBtn}
                  onClick={() => splitDuplicate.mutate({ id: complaintId })}
                  disabled={splitDuplicate.isPending}
                >
                  {t('tri.dup.split')}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={styles.actionHint}>{t('tri.dup.suggestHint')}</div>
              <div className={styles.pairActions}>
                <button
                  className={styles.primaryBtn}
                  onClick={() => confirmDuplicate.mutate({ id: complaintId })}
                  disabled={confirmDuplicate.isPending}
                >
                  {t('tri.dup.merge')}
                </button>
                <button
                  className={styles.ghostBtn}
                  onClick={() => splitDuplicate.mutate({ id: complaintId })}
                  disabled={splitDuplicate.isPending}
                >
                  {t('tri.dup.splitShort')}
                </button>
              </div>
            </>
          )}
          {(errorText(confirmDuplicate.error, t) ?? errorText(splitDuplicate.error, t)) && (
            <div className={styles.actionError}>
              {errorText(confirmDuplicate.error, t) ?? errorText(splitDuplicate.error, t)}
            </div>
          )}
        </div>
      )}

      <div className={styles.cardBox}>
        <div className={styles.cardBoxTitle}>{t('tri.cat.title')}</div>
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
              {categoryLabel(slug, locale)}
            </button>
          ))}
        </div>
        {errorText(override.error, t) && (
          <div className={styles.actionError}>{errorText(override.error, t)}</div>
        )}
        {detail.is_category_overridden && detail.ai?.category_slug && (
          <div className={styles.overrideNote}>
            {t('tri.cat.overrideNote', {
              category: categoryLabel(detail.ai.category_slug, locale),
            })}
          </div>
        )}
      </div>

      {detail.category_slug && (
        <div className={styles.cardBox}>
          <div className={styles.cardBoxTitle}>{t('tri.sec.title')}</div>
          <p className={styles.actionHint}>{t('tri.sec.hint')}</p>
          <div className={styles.secondaryTags}>
            {detail.secondary_categories.length === 0 && (
              <span className={styles.secondaryEmpty}>{t('tri.sec.empty')}</span>
            )}
            {detail.secondary_categories.map((slug) => (
              <span key={slug} className={styles.secondaryTag}>
                {categoryLabel(slug, locale)}
                {!terminal && (
                  <button
                    className={styles.secondaryRemove}
                    aria-label={t('tri.sec.removeAria', { category: categoryLabel(slug, locale) })}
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
              aria-label={t('tri.sec.addAria')}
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
              <option value="">{t('tri.sec.addPlaceholder')}</option>
              {CATEGORY_SLUGS.filter(
                (slug) =>
                  slug !== detail.category_slug &&
                  !detail.secondary_categories.includes(slug),
              ).map((slug) => (
                <option key={slug} value={slug}>
                  {categoryLabel(slug, locale)}
                </option>
              ))}
            </select>
          )}
          {errorText(setSecondary.error, t) && (
            <div className={styles.actionError}>{errorText(setSecondary.error, t)}</div>
          )}
        </div>
      )}

      <div className={styles.cardBox}>
        <div className={styles.cardBoxTitle}>{t('tri.status.title')}</div>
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
                {statusLabel(slug, locale)}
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
              aria-label={t('tri.status.rejectAria')}
              placeholder={t('tri.status.rejectPlaceholder')}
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
                {t('tri.status.reject')}
              </button>
              <button className={styles.ghostBtn} onClick={() => setRejectionOpen(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
        {(errorText(statusUpdate.error, t) ?? errorText(route.error, t)) && (
          <div className={styles.actionError}>
            {errorText(statusUpdate.error, t) ?? errorText(route.error, t)}
          </div>
        )}
        {terminal && (
          <div className={styles.actionHint}>
            {detail.status === 'reddedildi' && detail.rejection_reason
              ? t('tri.status.rejectedReason', { reason: detail.rejection_reason })
              : t('tri.status.terminalHint')}
          </div>
        )}
        {detail.objection_used && detail.objection_note && (
          <div className={styles.actionHint}>
            {t('tri.status.objection', { note: detail.objection_note })}
          </div>
        )}
        {detail.status === 'alindi' && detail.department_slug && (
          <button
            className={styles.routeBtn}
            onClick={() => route.mutate({ id: complaintId })}
            disabled={route.isPending}
          >
            {t('tri.status.route')}
          </button>
        )}
      </div>
    </div>
  )
}
