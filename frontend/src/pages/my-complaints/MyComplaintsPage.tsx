import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { apiErrorMessage, mediaUrl } from '../../api/client'
import {
  useComplaintEvents,
  useComplaintPhotos,
  useMyComplaints,
  useRateComplaint,
  useSubmitObjection,
} from '../../api/complaints'
import type { Complaint, ComplaintEvent } from '../../api/types'
import { AppShell } from '../../components/layout/AppShell'
import { CategoryTag, StatusBadge } from '../../components/ui/badges'
import { IconList } from '../../components/ui/icons'
import {
  categoryBySlug,
  categoryLabel,
  statusBySlug,
  statusLabel,
  type CategorySlug,
  type StatusSlug,
} from '../../domain/taxonomy'
import { STAR_VISUALS, STATUS_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'
import { useLocale, useT, type TFunction } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import { fmtDay, fmtDayTime } from '../../utils/dates'
import styles from './MyComplaintsPage.module.css'

/** Citizen-facing wording + dot color per audit-trail event. */
function eventLine(
  event: ComplaintEvent,
  t: TFunction,
  locale: Locale,
): { text: string; dot: string } {
  const payload = event.payload ?? {}
  const toSlug = typeof payload.to === 'string' ? payload.to : null
  switch (event.event_type) {
    case 'created':
      return { text: t('mine.event.created'), dot: STATUS_VISUALS.alindi.dot }
    case 'status_change': {
      const known = toSlug && toSlug in statusBySlug ? (toSlug as StatusSlug) : null
      const note = typeof payload.note === 'string' && payload.note ? ` — ${payload.note}` : ''
      return {
        text: known
          ? `${t('mine.event.statusChange', { status: statusLabel(known, locale) })}${note}`
          : t('mine.event.statusChangeGeneric'),
        dot: known ? STATUS_VISUALS[known].dot : STATUS_VISUALS.alindi.dot,
      }
    }
    case 'category_override': {
      const known = toSlug && toSlug in categoryBySlug ? (toSlug as CategorySlug) : null
      return {
        text: known
          ? t('mine.event.categoryOverride', { category: categoryLabel(known, locale) })
          : t('mine.event.categoryOverrideGeneric'),
        dot: STATUS_VISUALS.islemde.dot,
      }
    }
    case 'kvkk_reveal':
      return { text: t('mine.event.kvkkReveal'), dot: STATUS_VISUALS.islemde.dot }
    case 'objection':
      return { text: t('mine.event.objection'), dot: URGENCY_VISUALS.kritik.badgeBg }
    case 'duplicate_grouped':
      return { text: t('mine.event.duplicateGrouped'), dot: STATUS_VISUALS.alindi.dot }
    case 'rated': {
      const rating = typeof payload.rating === 'number' ? payload.rating : null
      return {
        text: rating
          ? t('mine.event.rated', { rating })
          : t('mine.event.ratedGeneric'),
        dot: STAR_VISUALS.on,
      }
    }
    default:
      return { text: t('mine.event.default'), dot: STATUS_VISUALS.alindi.dot }
  }
}

function Stars({
  value,
  onRate,
  disabled,
}: {
  value: number
  onRate?: (rating: number) => void
  disabled?: boolean
}) {
  const [hovered, setHovered] = useState(0)
  const t = useT()
  const shown = hovered || value
  return (
    <div className={styles.stars} onMouseLeave={() => setHovered(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`${styles.starBtn} ${n <= shown ? styles.starOn : styles.starOff}`}
          aria-label={t('mine.starLabel', { n })}
          disabled={disabled || !onRate}
          onMouseEnter={() => onRate && setHovered(n)}
          onFocus={() => onRate && setHovered(n)}
          onClick={() => onRate?.(n)}
        >
          {n <= shown ? '★' : '☆'}
        </button>
      ))}
    </div>
  )
}

function RatingBox({ complaint }: { complaint: Complaint }) {
  const rate = useRateComplaint(complaint.id)
  const t = useT()
  if (complaint.rating !== null) {
    return (
      <div className={styles.ratingBox}>
        <div className={styles.ratingTitle}>{t('mine.rating.your')}</div>
        <Stars value={complaint.rating} />
        <div className={styles.ratingThanks}>{t('mine.rating.thanks')}</div>
      </div>
    )
  }
  return (
    <div className={styles.ratingBox}>
      <div className={styles.ratingTitle}>{t('mine.rating.prompt')}</div>
      <div className={styles.ratingHint}>{t('mine.rating.hint')}</div>
      <Stars value={0} onRate={(n) => rate.mutate(n)} disabled={rate.isPending} />
      {rate.isError && (
        <div className={styles.errorBox} role="alert">
          {apiErrorMessage(rate.error, t('mine.rating.error'))}
        </div>
      )}
    </div>
  )
}

function ObjectionBox({ complaint }: { complaint: Complaint }) {
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState('')
  const objection = useSubmitObjection(complaint.id)
  const t = useT()
  const { locale } = useLocale()
  const deadline = complaint.objection_deadline
  return (
    <div className={styles.objectionBox}>
      <div className={styles.objectionTitle}>{t('mine.obj.title')}</div>
      <div className={styles.objectionHint}>
        {deadline
          ? t('mine.obj.hintWithDate', { date: fmtDay(deadline, locale) })
          : t('mine.obj.hintNoDate')}
      </div>
      {editing ? (
        <>
          <textarea
            className={styles.objectionNote}
            aria-label={t('mine.obj.noteAria')}
            placeholder={t('mine.obj.notePlaceholder')}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className={styles.objectionActions}>
            <button
              className={styles.objectionSubmitBtn}
              disabled={!note.trim() || objection.isPending}
              onClick={() => objection.mutate(note.trim())}
            >
              {objection.isPending ? t('form.submitting') : t('mine.obj.submit')}
            </button>
            <button className={styles.objectionCancelBtn} onClick={() => setEditing(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </>
      ) : (
        <button className={styles.objectionOpenBtn} onClick={() => setEditing(true)}>
          {t('mine.obj.open')}
        </button>
      )}
      {objection.isError && (
        <div className={styles.errorBox} role="alert">
          {apiErrorMessage(objection.error, t('mine.obj.error'))}
        </div>
      )}
    </div>
  )
}

function ComplaintDetail({ complaint }: { complaint: Complaint }) {
  const { data: events } = useComplaintEvents(complaint.id)
  const { data: photos } = useComplaintPhotos(complaint.id)
  const t = useT()
  const { locale } = useLocale()

  const analysisPending = complaint.analysis_status !== 'completed' && !complaint.category_slug
  const objectionOpen =
    complaint.status === 'cozuldu' &&
    !complaint.objection_used &&
    complaint.objection_deadline !== null &&
    new Date(complaint.objection_deadline) > new Date()

  return (
    <div className={styles.detail}>
      <div className={styles.detailRule} />
      <p className={styles.fullText}>{complaint.text}</p>

      <div className={styles.chipRow}>
        {complaint.category_slug && <CategoryTag category={complaint.category_slug} />}
        {analysisPending && (
          <span className={styles.aiPendingChip}>{t('mine.aiPending')}</span>
        )}
        {complaint.report_count > 1 && (
          <span className={styles.reportChipWide}>
            {t('mine.reportedBy', { n: complaint.report_count })}
          </span>
        )}
      </div>

      {complaint.address && (
        <div className={styles.addressRow}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={styles.addressPin}>
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {complaint.address}
        </div>
      )}

      {complaint.status === 'reddedildi' && complaint.rejection_reason && (
        <div className={styles.rejectionBox}>
          <span className={styles.rejectionLabel}>{t('mine.rejectionLabel')}</span>
          {complaint.rejection_reason}
        </div>
      )}

      {photos && photos.items.length > 0 && (
        <>
          <div className={styles.sectionLabel}>{t('mine.photos')}</div>
          <div className={styles.photoRow}>
            {photos.items.map((photo) => (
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
        </>
      )}

      <div className={styles.sectionLabel}>{t('mine.history')}</div>
      {events ? (
        <div className={styles.events}>
          {events.items.map((event) => {
            const line = eventLine(event, t, locale)
            return (
              <div key={event.id} className={styles.eventRow}>
                <span
                  className={styles.eventDot}
                  style={{ background: line.dot }}
                  aria-hidden="true"
                />
                <span className={styles.eventText}>{line.text}</span>
                <span className={styles.eventDate}>{fmtDayTime(event.created_at, locale)}</span>
              </div>
            )
          })}
        </div>
      ) : (
        <div className={styles.mutedNote}>{t('common.loading')}</div>
      )}

      {(complaint.status === 'cozuldu' || complaint.status === 'kapatildi') && (
        <RatingBox complaint={complaint} />
      )}
      {objectionOpen && <ObjectionBox complaint={complaint} />}
    </div>
  )
}

function ComplaintCard({
  complaint,
  open,
  onToggle,
}: {
  complaint: Complaint
  open: boolean
  onToggle: () => void
}) {
  const analysisPending = complaint.analysis_status !== 'completed' && !complaint.category_slug
  const t = useT()
  const { locale } = useLocale()
  return (
    <div
      className={styles.card}
      style={{ borderLeftColor: STATUS_VISUALS[complaint.status].dot }}
    >
      <button className={styles.cardHead} onClick={onToggle} aria-expanded={open}>
        <span className={styles.headTop}>
          <StatusBadge status={complaint.status} />
          {complaint.report_count > 1 && (
            <span className={styles.reportChip}>
              {t('mine.reportsCount', { n: complaint.report_count })}
            </span>
          )}
          <span className={styles.headDate}>{fmtDay(complaint.created_at, locale)}</span>
        </span>
        <span className={styles.headText}>{complaint.text}</span>
        <span className={styles.headMeta}>
          <span className={styles.headRef}>{complaint.reference}</span>
          <span aria-hidden="true">·</span>
          {complaint.category_slug ? (
            <CategoryTag category={complaint.category_slug} variant="plain" />
          ) : analysisPending ? (
            <span className={styles.headPending}>{t('mine.aiPendingShort')}</span>
          ) : null}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`${styles.headChevron} ${open ? styles.headChevronOpen : ''}`}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {open && <ComplaintDetail complaint={complaint} />}
    </div>
  )
}

export function MyComplaintsPage() {
  const navigate = useNavigate()
  const t = useT()
  const [searchParams] = useSearchParams()
  const { data, isLoading, isError, error } = useMyComplaints()
  const [openId, setOpenId] = useState<number | null>(null)

  // "?ac=<id>" — a notification click opens its complaint, also when the
  // page is already mounted and only the query param changes
  const acParam = Number(searchParams.get('ac'))
  useEffect(() => {
    if (Number.isInteger(acParam) && acParam > 0) setOpenId(acParam)
  }, [acParam])

  const items = data?.items ?? []

  return (
    <AppShell title={t('nav.myComplaints')}>
      <div data-screen-label="Şikayetlerim">
        <section className={styles.intro}>
          <h1 className={styles.pageTitle}>{t('nav.myComplaints')}</h1>
          <p className={styles.pageSub}>{t('mine.pageSub')}</p>
        </section>

        {isLoading ? (
          <div className={styles.stateBox}>
            <div>
              <div className={styles.stateTitle}>{t('mine.loading')}</div>
            </div>
          </div>
        ) : isError ? (
          <div className={styles.stateBox}>
            <div>
              <div className={styles.stateTitle} role="alert">
                {apiErrorMessage(error, t('mine.loadError'))}
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className={styles.stateBox}>
            <div>
              <div className={styles.stateIcon}>
                <IconList size={24} />
              </div>
              <div className={styles.stateTitle}>{t('mine.emptyTitle')}</div>
              <div className={styles.stateText}>{t('mine.emptyText')}</div>
              <button
                className={`spring ${styles.stateCta}`}
                onClick={() => navigate('/sikayet-bildir')}
              >
                {t('nav.report')}
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.list}>
            {items.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                open={openId === complaint.id}
                onToggle={() =>
                  setOpenId((current) => (current === complaint.id ? null : complaint.id))
                }
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
