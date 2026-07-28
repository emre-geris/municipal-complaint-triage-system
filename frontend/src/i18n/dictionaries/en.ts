import type { TranslationKey } from './tr'

/**
 * English dictionary. Typed as `Record<TranslationKey, string>` so the
 * typecheck fails if any Turkish key is left untranslated (or an extra key
 * sneaks in). Keep the wording consistent and professional.
 */
export const en: Record<TranslationKey, string> = {
  // common
  'common.loading': 'Loading…',
  'common.retry': 'retries automatically',
  'common.all': 'All',
  'common.close': 'Close',
  'common.cancel': 'Cancel',

  // language switcher
  'locale.group': 'Language / Dil',

  // staff console navigation
  'staff.nav.overview': 'Overview',
  'staff.nav.triage': 'Triage',
  'staff.nav.map': 'Map',
  'staff.nav.reports': 'Reports',
  'staff.nav.menu': 'MENU',
  'staff.nav.collapse': 'Collapse menu',
  'staff.nav.expand': 'Expand menu',
  'staff.nav.open': 'Open menu',

  // staff topbar per-tab titles / subtitles
  'staff.sub.overview': 'Today · all units',
  'staff.sub.triage': 'Assess and route complaints',
  'staff.sub.map': 'Complaint distribution across Istanbul',
  'staff.sub.reports': 'periodic report',

  // staff topbar controls
  'staff.search.placeholder': 'Search: complaint, address, unit…',
  'staff.search.aria': 'Search complaints',
  'staff.notifications': 'Notifications',

  // staff user card
  'staff.user.role': 'Staff',
  'staff.user.nosession': 'No session',
  'staff.role.staff': 'Staff',
  'staff.role.admin': 'Administrator',
  'staff.role.citizen': 'Citizen',
  'staff.logout': 'Sign out',
}
