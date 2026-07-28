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

  // auth — shared
  'auth.back': 'Back',
  'auth.role.citizen': 'CITIZEN',
  'auth.role.staff': 'STAFF',
  'auth.password': 'Password',
  'auth.pw.show': 'Show password',
  'auth.pw.hide': 'Hide password',
  'auth.remember': 'Remember me',
  'auth.forgot': 'Forgot password',
  'auth.signingIn': 'Signing in…',
  'auth.signIn': 'Sign In',
  'auth.saving': 'Saving…',
  'auth.demoBtn': 'Explore with the demo account',
  'auth.kvkk': 'All sessions are logged under KVKK (data protection).',
  'auth.citizenLogin': 'Citizen login',
  'auth.staffLogin': 'Staff login',
  'auth.or': 'OR',
  'auth.optional': '(optional)',
  'auth.connError': 'A connection error occurred.',
  // auth — staff login
  'auth.staff.heading': 'Sign in to the command center',
  'auth.staff.sub':
    'Assess complaints and route them to units. This area is for authorized İBB staff only.',
  'auth.staff.emailLabel': 'Corporate email',
  'auth.staff.resetNote':
    'Password reset is not available in the demo. You can sign in with the demo account.',
  'auth.staff.citizenPrompt': 'Are you a citizen?',
  'auth.staff.notAuthorized': 'This area is for authorized İBB staff only.',
  // auth — citizen login/register
  'auth.citizen.loginHeading': 'Welcome',
  'auth.citizen.registerHeading': 'Create an account',
  'auth.citizen.loginSub':
    'Sign in with your national ID (TC) or email. Your complaint history is gathered in one place.',
  'auth.citizen.registerSub':
    'A short registration is enough to submit complaints and track them. Your data is protected under KVKK.',
  'auth.citizen.edevlet': 'Sign in with e-Devlet',
  'auth.citizen.edevletNote':
    'e-Devlet integration is not available in the demo. You can sign in with your national ID (TC) and password.',
  'auth.citizen.identifierLabel': 'National ID (TC) or Email',
  'auth.citizen.fullName': 'Full Name',
  'auth.citizen.tckn': 'National ID (TC)',
  'auth.citizen.email': 'Email',
  'auth.citizen.phone': 'Phone',
  'auth.citizen.passwordPlaceholder': 'At least 8 characters',
  'auth.citizen.register': 'Sign Up',
  'auth.citizen.toRegister': 'No account? Create one now',
  'auth.citizen.toLogin': 'Already have an account? Sign in',
  'auth.citizen.track': 'Track a complaint by reference number',
  'auth.citizen.footer': 'Protected under KVKK · İBB Şehir Masası',
  'auth.citizen.staffPrompt': 'Are you staff?',
  'auth.citizen.invalidTckn': 'Please enter a valid national ID (TC).',
}
