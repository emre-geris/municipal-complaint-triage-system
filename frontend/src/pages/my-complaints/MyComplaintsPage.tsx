import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { mediaUrl } from '../../api/client'
import {
  useComplaintEvents,
  useComplaintPhotos,
  useMyComplaints,
  useRateComplaint,
  useSubmitObjection,
} from '../../api/complaints'
import type { Complaint, ComplaintEvent } from '../../api/types'
import { AppShell } from '../../components/layout/AppShell'
import { StatusBadge } from '../../components/ui/badges'
import { IconList } from '../../components/ui/icons'
import {
  categoryBySlug,
  departmentBySlug,
  statusBySlug,
  type CategorySlug,
  type StatusSlug,
} from '../../domain/taxonomy'
import { STAR_VISUALS, STATUS_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'
import { fmtDay, fmtDayTime } from '../../utils/dates'
import styles from './MyComplaintsPage.module.css'

/** Citizen-facing wording + dot color per audit-trail event. */
function eventLine(event: ComplaintEvent): { text: string; dot: string } {
  const payload = event.payload ?? {}
  const toSlug = typeof payload.to === 'string' ? payload.to : null
  switch (event.event_type) {
    case 'created':
      return { text: 'Şikayetiniz alındı.', dot: STATUS_VISUALS.alindi.dot }
    case 'status_change': {
      const known = toSlug && toSlug in statusBySlug ? (toSlug as StatusSlug) : null
      const note = typeof payload.note === 'string' && payload.note ? ` — ${payload.note}` : ''
      return {
        text: known
          ? `Durum güncellendi: ${statusBySlug[known].label}${note}`
          : 'Durum güncellendi.',
        dot: known ? STATUS_VISUALS[known].dot : STATUS_VISUALS.alindi.dot,
      }
    }
    case 'category_override': {
      const known = toSlug && toSlug in categoryBySlug ? (toSlug as CategorySlug) : null
      return {
        text: known
          ? `Kategori personel tarafından güncellendi: ${categoryBySlug[known].label}`
          : 'Kategori personel tarafından güncellendi.',
        dot: STATUS_VISUALS.islemde.dot,
      }
    }
    case 'kvkk_reveal':
      return {
        text: 'İletişim bilgileriniz yetkili personel tarafından görüntülendi (KVKK kaydı).',
        dot: STATUS_VISUALS.islemde.dot,
      }
    case 'reanalysis':
      return { text: 'Yapay zekâ analizi yenilendi.', dot: STATUS_VISUALS.islemde.dot }
    case 'objection':
      return {
        text: 'İtirazınız kaydedildi; şikayetiniz yeniden işleme alındı.',
        dot: URGENCY_VISUALS.kritik.badgeBg,
      }
    case 'moderation_decision':
      return { text: 'Moderasyon değerlendirmesi sonuçlandı.', dot: STATUS_VISUALS.alindi.dot }
    case 'duplicate_grouped':
      return { text: 'Benzer bildirimlerle gruplandı.', dot: STATUS_VISUALS.alindi.dot }
    case 'rated': {
      const rating = typeof payload.rating === 'number' ? payload.rating : null
      return {
        text: rating
          ? `Değerlendirmeniz kaydedildi: ${rating} yıldız.`
          : 'Değerlendirmeniz kaydedildi.',
        dot: STAR_VISUALS.on,
      }
    }
    default:
      return { text: 'İşlem kaydı.', dot: STATUS_VISUALS.alindi.dot }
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
  const shown = hovered || value
  return (
    <div className={styles.stars} onMouseLeave={() => setHovered(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`${styles.starBtn} ${n <= shown ? styles.starOn : styles.starOff}`}
          aria-label={`${n} yıldız`}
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
  if (complaint.rating !== null) {
    return (
      <div className={styles.ratingBox}>
        <div className={styles.ratingTitle}>Değerlendirmeniz</div>
        <Stars value={complaint.rating} />
        <div className={styles.ratingThanks}>Değerlendirmeniz için teşekkürler.</div>
      </div>
    )
  }
  return (
    <div className={styles.ratingBox}>
      <div className={styles.ratingTitle}>Çözümden memnun kaldınız mı?</div>
      <div className={styles.ratingHint}>
        Değerlendirmeniz hizmet kalitesini artırmamıza yardımcı olur.
      </div>
      <Stars value={0} onRate={(n) => rate.mutate(n)} disabled={rate.isPending} />
      {rate.isError && (
        <div className={styles.errorBox} role="alert">
          {rate.error instanceof Error ? rate.error.message : 'Puan kaydedilemedi.'}
        </div>
      )}
    </div>
  )
}

function ObjectionBox({ complaint }: { complaint: Complaint }) {
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState('')
  const objection = useSubmitObjection(complaint.id)
  const deadline = complaint.objection_deadline
  return (
    <div className={styles.objectionBox}>
      <div className={styles.objectionTitle}>Sorun çözülmedi mi?</div>
      <div className={styles.objectionHint}>
        İtiraz hakkınızı{deadline ? ` ${fmtDay(deadline)} tarihine kadar` : ''} bir kez
        kullanabilirsiniz; şikayetiniz yeniden işleme alınır.
      </div>
      {editing ? (
        <>
          <textarea
            className={styles.objectionNote}
            placeholder="Sorunun neden çözülmediğini kısaca açıklayın…"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className={styles.objectionActions}>
            <button
              className={styles.objectionSubmitBtn}
              disabled={!note.trim() || objection.isPending}
              onClick={() => objection.mutate(note.trim())}
            >
              {objection.isPending ? 'Gönderiliyor…' : 'İtirazı Gönder'}
            </button>
            <button className={styles.objectionCancelBtn} onClick={() => setEditing(false)}>
              Vazgeç
            </button>
          </div>
        </>
      ) : (
        <button className={styles.objectionOpenBtn} onClick={() => setEditing(true)}>
          Sorun çözülmedi
        </button>
      )}
      {objection.isError && (
        <div className={styles.errorBox} role="alert">
          {objection.error instanceof Error
            ? objection.error.message
            : 'İtiraz gönderilemedi.'}
        </div>
      )}
    </div>
  )
}

function ComplaintDetail({ complaint }: { complaint: Complaint }) {
  const { data: events } = useComplaintEvents(complaint.id)
  const { data: photos } = useComplaintPhotos(complaint.id)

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
        {complaint.category_slug && (
          <span className={styles.metaChip}>
            {categoryBySlug[complaint.category_slug].label}
          </span>
        )}
        {complaint.department_slug && (
          <span className={styles.metaChip}>
            {departmentBySlug[complaint.department_slug].label}
          </span>
        )}
        {analysisPending && (
          <span className={styles.aiPendingChip}>Yapay zekâ analizi bekleniyor</span>
        )}
        {complaint.report_count > 1 && (
          <span className={styles.reportChipWide}>
            Bu sorunu {complaint.report_count} vatandaş bildirdi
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
          <span className={styles.rejectionLabel}>Ret Gerekçesi</span>
          {complaint.rejection_reason}
        </div>
      )}

      {photos && photos.items.length > 0 && (
        <>
          <div className={styles.sectionLabel}>Fotoğraflar</div>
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

      <div className={styles.sectionLabel}>İşlem Geçmişi</div>
      {events ? (
        <div className={styles.events}>
          {events.items.map((event) => {
            const line = eventLine(event)
            return (
              <div key={event.id} className={styles.eventRow}>
                <span
                  className={styles.eventDot}
                  style={{ background: line.dot }}
                  aria-hidden="true"
                />
                <span className={styles.eventText}>{line.text}</span>
                <span className={styles.eventDate}>{fmtDayTime(event.created_at)}</span>
              </div>
            )
          })}
        </div>
      ) : (
        <div className={styles.mutedNote}>Yükleniyor…</div>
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
  return (
    <div
      className={styles.card}
      style={{ borderLeftColor: STATUS_VISUALS[complaint.status].dot }}
    >
      <button className={styles.cardHead} onClick={onToggle} aria-expanded={open}>
        <span className={styles.headTop}>
          <StatusBadge status={complaint.status} />
          {complaint.report_count > 1 && (
            <span className={styles.reportChip}>{complaint.report_count} bildirim</span>
          )}
          <span className={styles.headDate}>{fmtDay(complaint.created_at)}</span>
        </span>
        <span className={styles.headText}>{complaint.text}</span>
        <span className={styles.headMeta}>
          <span className={styles.headRef}>{complaint.reference}</span>
          <span aria-hidden="true">·</span>
          {complaint.category_slug ? (
            <span className={styles.headCat}>
              {categoryBySlug[complaint.category_slug].label}
            </span>
          ) : analysisPending ? (
            <span className={styles.headPending}>AI analizi bekleniyor</span>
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
    <AppShell title="Şikayetlerim">
      <div data-screen-label="Şikayetlerim">
        <section className={styles.intro}>
          <h1 className={styles.pageTitle}>Şikayetlerim</h1>
          <p className={styles.pageSub}>
            Bildirdiğiniz sorunların durumunu takip edin, çözümleri değerlendirin.
          </p>
        </section>

        {isLoading ? (
          <div className={styles.stateBox}>
            <div>
              <div className={styles.stateTitle}>Şikayetleriniz yükleniyor…</div>
            </div>
          </div>
        ) : isError ? (
          <div className={styles.stateBox}>
            <div>
              <div className={styles.stateTitle} role="alert">
                {error instanceof Error
                  ? error.message
                  : 'Şikayetleriniz yüklenemedi, lütfen tekrar deneyin.'}
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className={styles.stateBox}>
            <div>
              <div className={styles.stateIcon}>
                <IconList size={24} />
              </div>
              <div className={styles.stateTitle}>Henüz şikayetiniz yok</div>
              <div className={styles.stateText}>
                İlk bildiriminizi yaparak mahallenizdeki sorunların çözülmesine katkıda
                bulunun.
              </div>
              <button
                className={`spring ${styles.stateCta}`}
                onClick={() => navigate('/sikayet-bildir')}
              >
                Şikayet Bildir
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
