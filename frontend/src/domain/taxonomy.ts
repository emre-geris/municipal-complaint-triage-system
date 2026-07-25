/**
 * Typed wrapper over shared/domain.json — the single source of truth.
 * Slugs are pinned here so TypeScript can narrow them to literal unions;
 * a runtime check fails fast at app boot if domain.json ever drifts.
 */
import domain from '@shared/domain.json'

export const CATEGORY_SLUGS = [
  'guvenlik_ve_istismar',
  'yapi_ve_altyapi',
  'su_ve_kanalizasyon',
  'cevre_ve_temizlik',
  'ulasim_ve_trafik',
  'zabita_ve_kamu_duzeni',
  'veterinerlik',
  'genel_diger',
] as const

export const DEPARTMENT_SLUGS = [
  'sosyal_hizmetler',
  'fen_isleri',
  'su_ve_kanalizasyon_md',
  'temizlik_isleri',
  'ulasim_hizmetleri',
  'zabita',
  'veteriner_isleri',
  'beyaz_masa',
] as const

export const PRIORITY_SLUGS = ['kritik', 'yuksek', 'orta', 'dusuk'] as const

export const STATUS_SLUGS = ['alindi', 'islemde', 'cozuldu', 'kapatildi', 'reddedildi'] as const

export type CategorySlug = (typeof CATEGORY_SLUGS)[number]
export type DepartmentSlug = (typeof DEPARTMENT_SLUGS)[number]
export type PrioritySlug = (typeof PRIORITY_SLUGS)[number]
export type StatusSlug = (typeof STATUS_SLUGS)[number]

export interface Category {
  slug: CategorySlug
  label: string
  department: DepartmentSlug
  defaultPriority: PrioritySlug | null
}

export interface Department {
  slug: DepartmentSlug
  label: string
}

export interface Priority {
  slug: PrioritySlug
  label: string
  labelUpper: string
  icon: string
  order: number
}

export interface Status {
  slug: StatusSlug
  label: string
  order: number
  terminal: boolean
}

function assertSlugs(group: string, actual: readonly string[], expected: readonly string[]): void {
  const same =
    actual.length === expected.length && actual.every((slug, i) => slug === expected[i])
  if (!same) {
    throw new Error(
      `shared/domain.json drift in ${group}: expected [${expected.join(', ')}], got [${actual.join(', ')}]`,
    )
  }
}

function asMember<T extends string>(
  value: string,
  allowed: readonly T[],
  context: string,
): T {
  if (!(allowed as readonly string[]).includes(value)) {
    throw new Error(`shared/domain.json drift: ${context} references unknown slug ${value}`)
  }
  return value as T
}

assertSlugs('categories', domain.categories.map((c) => c.slug), CATEGORY_SLUGS)
assertSlugs('departments', domain.departments.map((d) => d.slug), DEPARTMENT_SLUGS)
assertSlugs('priorities', domain.priorities.map((p) => p.slug), PRIORITY_SLUGS)
assertSlugs('statuses', domain.statuses.map((s) => s.slug), STATUS_SLUGS)

export const categories: readonly Category[] = domain.categories.map((c) => ({
  slug: asMember(c.slug, CATEGORY_SLUGS, `category ${c.slug}`),
  label: c.label,
  department: asMember(c.department, DEPARTMENT_SLUGS, `category ${c.slug}`),
  defaultPriority:
    c.default_priority === null
      ? null
      : asMember(c.default_priority, PRIORITY_SLUGS, `category ${c.slug}`),
}))

export const departments: readonly Department[] = domain.departments.map((d) => ({
  slug: asMember(d.slug, DEPARTMENT_SLUGS, `department ${d.slug}`),
  label: d.label,
}))

export const priorities: readonly Priority[] = domain.priorities.map((p) => ({
  slug: asMember(p.slug, PRIORITY_SLUGS, `priority ${p.slug}`),
  label: p.label,
  labelUpper: p.label_upper,
  icon: p.icon,
  order: p.order,
}))

export const statuses: readonly Status[] = domain.statuses.map((s) => ({
  slug: asMember(s.slug, STATUS_SLUGS, `status ${s.slug}`),
  label: s.label,
  order: s.order,
  terminal: s.terminal,
}))

function bySlug<S extends string, T extends { slug: S }>(items: readonly T[]): Record<S, T> {
  return Object.fromEntries(items.map((item) => [item.slug, item])) as Record<S, T>
}

export const categoryBySlug = bySlug<CategorySlug, Category>(categories)
export const departmentBySlug = bySlug<DepartmentSlug, Department>(departments)

/**
 * Department → its category. Category maps 1:1 to department, so this lets the
 * UI speak in categories even where only a department_slug is available.
 */
export const categoryByDepartment = Object.fromEntries(
  categories.map((category) => [category.department, category]),
) as Record<DepartmentSlug, Category>
export const priorityBySlug = bySlug<PrioritySlug, Priority>(priorities)
export const statusBySlug = bySlug<StatusSlug, Status>(statuses)
