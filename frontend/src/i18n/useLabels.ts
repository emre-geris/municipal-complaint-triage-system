import type {
  CategorySlug,
  DepartmentSlug,
  PrioritySlug,
  StatusSlug,
} from '../domain/taxonomy'
import {
  categoryLabel,
  categoryLabelByDepartment,
  departmentLabel,
  priorityLabel,
  priorityLabelUpper,
  statusLabel,
} from '../domain/taxonomy'
import { useLocale } from './LocaleContext'

/** Locale-bound taxonomy label accessors — the ergonomic way for components
 *  to render category/priority/status/department names in the active language. */
export function useLabels() {
  const { locale } = useLocale()
  return {
    category: (slug: CategorySlug) => categoryLabel(slug, locale),
    categoryByDepartment: (slug: DepartmentSlug) => categoryLabelByDepartment(slug, locale),
    department: (slug: DepartmentSlug) => departmentLabel(slug, locale),
    priority: (slug: PrioritySlug) => priorityLabel(slug, locale),
    priorityUpper: (slug: PrioritySlug) => priorityLabelUpper(slug, locale),
    status: (slug: StatusSlug) => statusLabel(slug, locale),
  }
}
