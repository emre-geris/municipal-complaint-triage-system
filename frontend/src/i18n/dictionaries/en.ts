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

  // citizen shell navigation
  'nav.report': 'Submit a Complaint',
  'nav.myComplaints': 'My Complaints',
  'nav.track': 'Track a Complaint',

  // complaint form
  'form.pageSub':
    'Describe your issue in a few sentences; AI assesses the category and urgency instantly and routes it to the right department.',
  'form.section.problem': 'Your issue',
  'form.section.location': 'Location',
  'form.textarea.placeholder': 'e.g. The manhole cover on our street is open and dangerous…',
  'form.ai.hint': 'Start typing; category and urgency will be predicted here instantly.',
  'form.ai.unavailable':
    'Live assessment is currently unavailable; you can still submit your complaint.',
  'form.ai.title': 'LIVE ASSESSMENT',
  'form.ai.live': 'live',
  'form.ai.loading': 'AI is assessing…',
  'form.ai.category': 'CATEGORY',
  'form.ai.confidence': 'prediction confidence',
  'form.ai.disclaimer':
    'This preliminary assessment is verified by staff and may change after submission.',
  'form.map.notMarked': 'Location not marked',
  'form.map.gotLocation': 'Location captured',
  'form.map.useMyLocation': 'Use my location',
  'form.map.marking': 'Tap the map to mark',
  'form.map.pickFromMap': 'Pick from map',
  'form.photo.add': 'Add a photo (optional)',
  'form.photo.remove': 'Remove photo {name}',
  'form.contact.toggle': 'Leave contact info',
  'form.contact.hint': '(optional · for status notifications)',
  'form.contact.phonePlaceholder': 'Phone (05__ ___ __ __)',
  'form.contact.note':
    'Your info is used only to track this complaint and appears masked on the staff screen.',
  'form.dup.force': 'Submit anyway',
  'form.submit': 'Submit Complaint',
  'form.submitting': 'Submitting…',
  'form.side.eyebrow153': '24/7 Resolution Center',
  'form.side.text153':
    'If typing is hard, report by phone; our team logs it for you.',
  'form.process.eyebrow': 'Process',
  'form.process.title': 'What happens after you submit?',
  'form.process.1.title': 'Logged',
  'form.process.1.desc': 'Your report enters the system instantly and a reference number is created.',
  'form.process.2.title': 'Prioritized',
  'form.process.2.desc':
    'AI determines the category and urgency and routes it to the right unit.',
  'form.process.3.title': 'Resolved',
  'form.process.3.desc':
    'The field team responds; you are notified at every step.',
  'form.quick.eyebrow': 'Quick start',
  'form.quick.title': 'Common issues',
  'form.quick.sub': 'Pick a topic and a description is prepared for you.',
  'form.quick.confirm': 'Replace what you wrote with the "{label}" template?',
  'form.quick.replace': 'Replace',
  'form.err.maxPhotos': 'You can add at most {n} photos.',
  'form.err.photoTooBig': '"{name}" is too large; each photo can be at most {mb} MB.',
  'form.err.geoUnsupported':
    'Your browser does not support location services; you can pick from the map.',
  'form.err.geoFailed': 'Could not access your location; you can mark it from the map.',
  'form.err.tooShort': 'The complaint text must be at least 10 characters.',
  'form.err.noLocation':
    'Please mark the location; teams need it to reach the right address.',

  // citizen shell chrome
  'shell.guest': 'Guest',
  'shell.backHome': 'Back to home',
  'shell.home': 'Home',
  'shell.kvkkFootnote': 'Personal data protected under KVKK · İBB Şehir Masası',
}
