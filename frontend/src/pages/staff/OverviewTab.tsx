import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { useStaffQueue, useStaffStats } from '../../api/staff'
import type { StaffStats } from '../../api/types'
import { CommandBackdrop } from '../../components/layout/EditorialBackdrops'
import { EditorialHero } from '../../components/layout/EditorialHero'
import {
  ComplaintDensityMap,
  type DensityPoint,
} from '../../components/map/ComplaintDensityMap'
import { CountUp, formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import {
  IconChat,
  IconChevronDown,
  IconClock,
  IconExpand,
  IconFlag,
  IconPlus,
  IconTrendUp,
} from '../../components/ui/icons'
import { categoryByDepartment, priorityBySlug } from '../../domain/taxonomy'
import {
  CATEGORY_VISUALS,
  DURATION_BAR_GRADIENTS,
  UNIT_RATE_GRADIENTS,
  URGENCY_VISUALS,
} from '../../domain/visuals'
import { fmtAgo } from '../../utils/dates'
import {
  durationDeltaCopy,
  openDeltaCopy,
  resolvedDeltaCopy,
  type DeltaCopy,
  type DeltaTone,
} from './deltaCopy'
import styles from './OverviewTab.module.css'

const PERIOD_OPTIONS: { value: StaffStats['period']; label: string }[] = [
  { value: '30d', label: 'Bu Ay' },
  { value: '90d', label: 'Son 3 Ay' },
  { value: 'all', label: 'Tümü' },
]

const TOP_DEPARTMENTS = 5

function KpiCard({
  tileClass,
  icon,
  label,
  value,
  delta,
}: {
  tileClass: string
  icon: ReactNode
  label: string
  value: ReactNode
  delta: ReactNode
}) {
  return (
    <div className={styles.kpiCard}>
      <div className={styles.kpiHead}>
        <div className={`${styles.kpiTile} ${tileClass}`}>{icon}</div>
        <div className={styles.kpiMeta}>
          <div className={styles.kpiLabel}>{label}</div>
          <div className={styles.kpiValue}>{value}</div>
        </div>
      </div>
      <div className={styles.kpiDelta}>{delta}</div>
    </div>
  )
}

const DELTA_CLASS: Record<DeltaTone, string> = {
  good: styles.deltaGood,
  bad: styles.deltaBad,
  muted: styles.deltaMuted,
}

function Delta({ copy }: { copy: DeltaCopy }) {
  return <span className={DELTA_CLASS[copy.tone]}>{copy.text}</span>
}

/**
 * Genel Bakış (Komuta Merkezi): live KPI cards, real-coordinate density
 * mini-map, resolution duration histogram with a working period selector,
 * kritik/yüksek intervention queue and department resolution rates.
 */
export function OverviewTab() {
  const navigate = useNavigate()
  const { data: stats, isLoading: statsLoading, isError: statsError } = useStaffStats('30d')
  const [chartPeriod, setChartPeriod] = useState<StaffStats['period']>('30d')
  const { data: chartStats } = useStaffStats(chartPeriod)
  const { data: queue, isLoading: queueLoading, isError: queueError } = useStaffQueue()
  const [periodOpen, setPeriodOpen] = useState(false)
  const [unitsExpanded, setUnitsExpanded] = useState(false)
  const periodRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!periodOpen) return
    const onDown = (event: MouseEvent) => {
      if (periodRef.current && !periodRef.current.contains(event.target as Node)) {
        setPeriodOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [periodOpen])

  const items = queue?.items ?? []
  const urgent = items
    .filter(
      (item) =>
        (item.priority_slug === 'kritik' || item.priority_slug === 'yuksek') &&
        (item.status === 'alindi' || item.status === 'islemde'),
    )
    .slice(0, 4)

  const mapPoints: DensityPoint[] = items
    .filter(
      (item) =>
        item.lat !== null && item.lon !== null && item.priority_slug !== null,
    )
    .map((item) => ({
      id: item.id,
      lat: item.lat as number,
      lon: item.lon as number,
      priority_slug: item.priority_slug!,
      label: `${priorityBySlug[item.priority_slug!].label}: ${item.text}`,
    }))

  const buckets = chartStats?.duration_histogram ?? []
  const maxCount = Math.max(1, ...buckets.map((bucket) => bucket.count))
  const periodLabel =
    PERIOD_OPTIONS.find((option) => option.value === chartPeriod)?.label ?? 'Bu Ay'

  const departmentRates = stats?.department_rates ?? []
  const visibleUnits = unitsExpanded
    ? departmentRates
    : departmentRates.slice(0, TOP_DEPARTMENTS)

  const openTriage = (id: number) => navigate(`/personel/triyaj?ac=${id}`)

  return (
    <div className="tabpane">
      <div className={styles.heroWrap}>
        <EditorialHero
          compact
          backdrop={<CommandBackdrop />}
          eyebrow="İBB · İSTANBUL · KOMUTA MERKEZİ"
          title="Komuta Merkezi"
          subtitle="İstanbul genelindeki bildirim ve müdahaleleri anlık olarak takip edin."
          aside={
            <span className={`live-pulse ${styles.heroLivePill}`}>
              <span className={styles.heroLiveDot} aria-hidden="true" />
              CANLI
            </span>
          }
        />
        {(statsError || queueError) && (
          <p className={styles.loadError} role="alert">
            Canlı veriler yüklenemedi. Bağlantınızı kontrol edin; panel otomatik
            olarak yeniden dener.
          </p>
        )}
      </div>

      <section className={`rg4 ${styles.kpiGrid}`}>
        <KpiCard
          tileClass={styles.tileGreen}
          icon={<IconChat size={24} strokeWidth={2} />}
          label="Açık Şikayet"
          value={stats ? <CountUp value={stats.open_count} format={formatInt} /> : '—'}
          delta={<Delta copy={openDeltaCopy(stats?.open_delta_pct ?? null)} />}
        />
        <KpiCard
          tileClass={styles.tileTeal}
          icon={<IconClock size={24} />}
          label="Ort. Çözüm Süresi"
          value={
            stats?.avg_resolution_days != null ? (
              <>
                <CountUp value={stats.avg_resolution_days} format={formatOneDecimal} />
                <span className={styles.kpiUnit}> gün</span>
              </>
            ) : (
              '—'
            )
          }
          delta={
            <Delta copy={durationDeltaCopy(stats?.avg_resolution_delta_days ?? null)} />
          }
        />
        <KpiCard
          tileClass={styles.tileTeal}
          icon={<IconTrendUp size={24} />}
          label="Bu Ay Çözülen"
          value={
            stats ? <CountUp value={stats.resolved_count} format={formatInt} /> : '—'
          }
          delta={<Delta copy={resolvedDeltaCopy(stats?.resolved_delta_pct ?? null)} />}
        />
        <KpiCard
          tileClass={styles.tileRed}
          icon={<IconFlag size={24} strokeWidth={2} />}
          label="Kritik Bekleyen"
          value={
            stats ? <CountUp value={stats.critical_pending} format={formatInt} /> : '—'
          }
          delta={
            <span className={styles.deltaBad}>
              <b>0</b> <span className={styles.deltaMuted}>— anlık takipte</span>
            </span>
          }
        />
      </section>

      <section className={`rg2 ${styles.grid}`}>
        <div className={styles.column}>
          <div className={`${styles.card} ${styles.mapCard}`}>
            <div className={styles.cardHead}>
              <div className={styles.cardTitle}>Şikayet Yoğunluğu</div>
              <button
                className={styles.fullscreenBtn}
                onClick={() => navigate('/personel/harita')}
              >
                Tam ekran <IconExpand size={14} />
              </button>
            </div>
            <div className={styles.mapBody}>
              <ComplaintDensityMap
                points={mapPoints}
                onSelect={openTriage}
                loading={queueLoading}
              />
            </div>
          </div>

          <div className={`${styles.card} ${styles.chartCard}`}>
            <div className={styles.chartHead}>
              <div className={styles.cardTitle}>Çözüm Süresi Dağılımı</div>
              <button
                className={styles.reportLink}
                onClick={() => navigate('/personel/raporlar')}
              >
                Raporlarda gör →
              </button>
              <div className={styles.periodWrap} ref={periodRef}>
                <button
                  className={styles.periodBtn}
                  onClick={() => setPeriodOpen((value) => !value)}
                  aria-expanded={periodOpen}
                >
                  {periodLabel} <IconChevronDown size={13} />
                </button>
                {periodOpen && (
                  <div className={`pop ${styles.periodMenu}`} role="menu">
                    {PERIOD_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        role="menuitem"
                        className={
                          option.value === chartPeriod
                            ? `${styles.periodOption} ${styles.periodOptionActive}`
                            : styles.periodOption
                        }
                        onClick={() => {
                          setChartPeriod(option.value)
                          setPeriodOpen(false)
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div
              key={chartPeriod}
              className={`anim in ${styles.chartRow}`}
              role="img"
              aria-label={`Çözüm süresi dağılımı (${periodLabel}): ${buckets
                .map((bucket) => `${bucket.label} ${bucket.count}`)
                .join(', ')}`}
            >
              <div className={styles.yAxis}>
                <span>{maxCount}</span>
                <span>{maxCount >= 2 ? Math.round(maxCount / 2) : ' '}</span>
                <span>0</span>
              </div>
              <div className={styles.plot}>
                <div className={styles.gridLines} aria-hidden="true">
                  <div className={styles.gridTop} />
                  <div className={styles.gridMid} />
                  <div className={styles.gridBottom} />
                </div>
                <div className={`barsrow ${styles.bars}`}>
                  {buckets.map((bucket, index) => (
                    <div
                      key={bucket.label}
                      className={styles.barCell}
                      title={`${bucket.count} şikayet`}
                    >
                      <div
                        className={`gbar ${styles.bar}`}
                        style={{
                          height: `${(bucket.count / maxCount) * 100}%`,
                          background:
                            DURATION_BAR_GRADIENTS[index] ??
                            DURATION_BAR_GRADIENTS[DURATION_BAR_GRADIENTS.length - 1],
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className={styles.barLabels}>
                  {buckets.map((bucket) => (
                    <span key={bucket.label} className={styles.barLabel}>
                      {bucket.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.column}>
          <div className={`${styles.card} ${styles.queueCard}`}>
            <div className={styles.queueHead}>
              <div className={styles.cardTitle}>Müdahale Kuyruğu</div>
              <button
                className={styles.linkBtn}
                onClick={() => navigate('/personel/triyaj')}
              >
                Tümünü gör
              </button>
            </div>
            {urgent.map((item) => {
              const priority = priorityBySlug[item.priority_slug!]
              const visual = URGENCY_VISUALS[item.priority_slug!]
              return (
                <button
                  key={item.id}
                  className={styles.queueRow}
                  onClick={() => openTriage(item.id)}
                >
                  <span
                    className={styles.urgBadge}
                    style={{ background: visual.badgeBg, color: visual.badgeFg }}
                  >
                    <span aria-hidden="true">{priority.icon}</span>
                    {priority.labelUpper}
                  </span>
                  <span className={styles.queueText}>
                    <span className={styles.queueTitle}>{item.text}</span>
                    <span className={styles.queueLoc}>
                      {item.address ?? 'Konum belirtilmedi'}
                    </span>
                  </span>
                  <span className={styles.queueTime}>{fmtAgo(item.created_at)}</span>
                  <span className={styles.queueArrow} aria-hidden="true">
                    →
                  </span>
                </button>
              )
            })}
            {urgent.length === 0 && (
              <div className={styles.queueEmpty} role={queueLoading ? 'status' : undefined}>
                {queueLoading
                  ? 'Yükleniyor…'
                  : 'Müdahale bekleyen kritik veya yüksek öncelikli şikayet yok.'}
              </div>
            )}
            <button
              className={styles.queueFootBtn}
              onClick={() => navigate('/personel/triyaj')}
            >
              Tüm triyaj kuyruğunu aç →
            </button>
          </div>

          <div className={`anim in ${styles.card} ${styles.unitCard}`}>
            <div className={styles.chartHead}>
              <div className={styles.cardTitle}>Kategorilere Göre Çözüm Oranı</div>
              <button
                className={styles.reportLink}
                onClick={() => navigate('/personel/raporlar')}
              >
                Raporlarda gör →
              </button>
              {departmentRates.length > TOP_DEPARTMENTS && (
                <button
                  className={styles.linkBtn}
                  onClick={() => setUnitsExpanded((value) => !value)}
                >
                  {unitsExpanded ? 'Daralt' : 'Tüm Kategoriler'}
                </button>
              )}
            </div>
            <div className={styles.unitRows}>
              {visibleUnits.map((unit, index) => (
                <div key={unit.department_slug} className={`perfrow ${styles.perfRow}`}>
                  <span
                    className={styles.unitLabel}
                    style={{
                      color:
                        CATEGORY_VISUALS[categoryByDepartment[unit.department_slug].slug]
                          .ink,
                    }}
                  >
                    {categoryByDepartment[unit.department_slug].label}
                  </span>
                  <div className={styles.unitTrack}>
                    <div
                      className={`gfill ${styles.unitFill}`}
                      style={
                        {
                          '--w': `${unit.rate_pct}%`,
                          background:
                            UNIT_RATE_GRADIENTS[index] ??
                            UNIT_RATE_GRADIENTS[UNIT_RATE_GRADIENTS.length - 1],
                        } as React.CSSProperties
                      }
                    />
                  </div>
                  <span className={styles.unitPct}>%{unit.rate_pct}</span>
                </div>
              ))}
              {departmentRates.length === 0 && (
                <div className={styles.unitEmpty} role={statsLoading ? 'status' : undefined}>
                  {statsLoading ? 'Yükleniyor…' : 'Henüz birime atanmış şikayet yok.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className={styles.spacer} />

      <button
        className={`spring ${styles.fab}`}
        onClick={() => navigate('/sikayet-bildir')}
        aria-label="Yeni kayıt"
        title="Yeni kayıt"
      >
        <IconPlus size={26} />
      </button>
    </div>
  )
}
