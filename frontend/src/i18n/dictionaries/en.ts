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

  // common (cont.)
  'common.days': 'days',

  // landing
  'landing.citizenLogin': 'Citizen Login',
  'landing.staffLogin': 'Staff Login',
  'landing.hero.line1': 'One report to fix',
  'landing.hero.line3': 'in your neighbourhood.',
  'landing.hero.text':
    'Describe your issue; AI determines its category and urgency in seconds and routes it to the right department. Sign in to get resolution updates instantly.',
  'landing.cta.report': 'Submit a Complaint',
  'landing.cta.track': 'Track a Complaint',
  'landing.step1.title': 'Report',
  'landing.step1.desc': 'Describe the issue, mark the location.',
  'landing.step2.title': 'Routed',
  'landing.step2.desc': 'AI assesses it, staff confirm.',
  'landing.step3.title': 'Resolved',
  'landing.step3.desc': 'The right unit resolves it; you are notified.',
  'landing.stat.resolved': 'complaints resolved',
  'landing.stat.avg': 'avg. resolution',
  'landing.stat.satisfaction': 'satisfaction',
}
