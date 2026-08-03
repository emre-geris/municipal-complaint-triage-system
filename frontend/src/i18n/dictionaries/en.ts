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
  'common.genericError': 'An unexpected error occurred, please try again.',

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

  // shared period labels
  'period.thisMonth': 'This month',
  'period.last3': 'Last 3 months',

  // tracking
  'track.pageTitle': 'Complaint Tracking',
  'track.pageSub': 'See exactly what stage your complaint is at with your reference number.',
  'track.queryLabel': 'Your reference number',
  'track.queryBtn': 'Track',
  'track.queryHint':
    'Enter your number in the ŞKT-2026-0001 format; it appears on screen and in your notifications after you submit.',
  'track.querying': 'Looking up…',
  'track.queryError': 'Something went wrong during the lookup, please try again.',
  'track.assessing': 'Your complaint is being assessed',
  'track.help.eyebrow': 'No reference number?',
  'track.help.title':
    'Your complaint number appears on screen and in your notifications after submission.',
  'track.help.text': 'If you cannot find it, the 24/7 Resolution Center can help.',
  'track.help.centerLabel': 'RESOLUTION CENTER',
  'track.history.eyebrow': 'Status history',
  'track.history.assessing':
    'Your complaint is being assessed; the summary will appear here once the AI analysis is complete.',
  'track.stage.eyebrow': 'Status stages',
  'track.stage.heading': 'How does your complaint progress?',
  'track.stage.1.desc': 'Your report was logged and taken up for assessment.',
  'track.stage.2.desc': 'Routed to the relevant department; a team is being planned.',
  'track.stage.3.desc': 'The issue was resolved; you will be notified.',
  'track.stage.4.desc': 'Your complaint is complete.',
  'track.recent.eyebrow': 'Recently resolved',
  'track.recent.heading': 'Resolved recently',
  'track.recent.empty': 'Resolved complaints will be listed here.',
  'track.recent.less': 'Show less',
  'track.recent.all': 'See all resolved',
  'track.sameDay': 'same day',
  'track.spark.empty': 'Weekly data accumulating',
  'track.perf.eyebrow': 'Performance Summary',
  'track.perf.periodAria': 'Select period',
  'track.perf.resolved': 'Complaints resolved',
  'track.perf.avgTime': 'Average resolution time',
  'track.perf.satisfaction': 'Satisfaction score',
  'track.perf.reviews': '{n} ratings',
  'track.perf.heading.30d': "This month's data",
  'track.perf.heading.90d': "The last 3 months' data",
  'track.perf.heading.all': 'All-time data',
  'track.points': 'pts',
  'track.delta.increase': 'increase',
  'track.delta.decrease': 'decrease',
  'track.delta.improve': 'improvement',
  'track.delta.slowdown': 'slowdown',
  'track.delta.drop': 'drop',
  'track.tl.alindi.desc': '{at} — your complaint was logged and taken up for assessment.',
  'track.tl.islemde.routed': 'routed to the relevant department.',
  'track.tl.islemde.doneDesc': 'routed to the relevant department; a team was assigned.',
  'track.tl.islemde.activeDesc': 'routed to the relevant department; team planning is underway.',
  'track.tl.islemde.todoDesc': 'Will be routed to the relevant department.',
  'track.tl.cozuldu.doneDesc': 'the issue was resolved.',
  'track.tl.cozuldu.todoDesc': 'You will be notified when the resolution is complete.',
  'track.tl.kapatildi.desc': 'the complaint was closed.',
  'track.tl.reddedildi.desc': 'your complaint was not found eligible after assessment.',

  // my complaints
  'mine.pageSub': 'Track the status of the issues you reported and rate resolutions.',
  'mine.loading': 'Loading your complaints…',
  'mine.loadError': 'Could not load your complaints, please try again.',
  'mine.emptyTitle': 'No complaints yet',
  'mine.emptyText':
    'Submit your first report to help resolve the issues in your neighbourhood.',
  'mine.aiPending': 'Awaiting AI analysis',
  'mine.aiPendingShort': 'Awaiting AI analysis',
  'mine.reportedBy': '{n} citizens reported this issue',
  'mine.reportsCount': '{n} reports',
  'mine.rejectionLabel': 'Rejection Reason',
  'mine.photos': 'Photos',
  'mine.history': 'Activity History',
  'mine.starLabel': '{n} stars',
  'mine.rating.your': 'Your rating',
  'mine.rating.thanks': 'Thank you for your rating.',
  'mine.rating.prompt': 'Were you satisfied with the resolution?',
  'mine.rating.hint': 'Your rating helps us improve service quality.',
  'mine.rating.error': 'Could not save your rating, please try again.',
  'mine.obj.title': 'Not resolved?',
  'mine.obj.hintWithDate':
    'You can use your right to object once, until {date}; your complaint will be reprocessed.',
  'mine.obj.hintNoDate':
    'You can use your right to object once; your complaint will be reprocessed.',
  'mine.obj.noteAria': 'Objection reason',
  'mine.obj.notePlaceholder': 'Briefly explain why the issue was not resolved…',
  'mine.obj.submit': 'Submit Objection',
  'mine.obj.open': 'Not resolved',
  'mine.obj.error': 'Could not submit your objection, please try again.',
  'mine.event.created': 'Your complaint was received.',
  'mine.event.statusChange': 'Status updated: {status}',
  'mine.event.statusChangeGeneric': 'Status updated.',
  'mine.event.categoryOverride': 'Category updated by staff: {category}',
  'mine.event.categoryOverrideGeneric': 'Category updated by staff.',
  'mine.event.kvkkReveal':
    'Your contact details were viewed by authorized staff (KVKK record).',
  'mine.event.objection': 'Your objection was recorded; your complaint is being reprocessed.',
  'mine.event.duplicateGrouped': 'Grouped with similar reports.',
  'mine.event.rated': 'Your rating was saved: {rating} stars.',
  'mine.event.ratedGeneric': 'Your rating was saved.',
  'mine.event.default': 'Activity record.',

  // KPI delta copy (shared: Overview + Reports)
  'delta.noPrior': 'no prior-period data',
  'delta.unchanged': 'same as last month',
  'delta.openDown': '↓ {n}% vs last month',
  'delta.openUp': '↑ {n}% vs last month',
  'delta.durImprove': '↓ {n} days faster',
  'delta.durUp': '↑ {n} days slower',
  'delta.resolvedUp': '↑ {n}% increase',
  'delta.resolvedDown': '↓ {n}% decrease',

  // staff overview (Command Center)
  'ov.eyebrow': 'İBB · İSTANBUL · COMMAND CENTER',
  'ov.title': 'Command Center',
  'ov.subtitle': 'Track reports and responses across Istanbul in real time.',
  'ov.canli': 'LIVE',
  'ov.liveError':
    'Live data could not be loaded. Check your connection; the panel retries automatically.',
  'ov.kpi.open': 'Open Complaints',
  'ov.kpi.avgTime': 'Avg. Resolution Time',
  'ov.kpi.resolved': 'Resolved This Month',
  'ov.kpi.critical': 'Critical Pending',
  'ov.kpi.criticalDelta': '— live tracking',
  'ov.card.locations': 'Complaint Locations',
  'ov.fullscreen': 'Full screen',
  'ov.card.durationDist': 'Resolution Time Distribution',
  'ov.seeReports': 'See in Reports →',
  'ov.queue.title': 'Response Queue',
  'ov.queue.seeAll': 'See all',
  'ov.noLocation': 'Location not specified',
  'ov.queue.empty': 'No critical or high-priority complaints awaiting response.',
  'ov.queue.openAll': 'Open the full triage queue →',
  'ov.units.title': 'Resolution Rate by Category',
  'ov.units.all': 'All Categories',
  'ov.units.collapse': 'Collapse',
  'ov.units.empty': 'No complaints assigned to a unit yet.',
  'ov.newRecord': 'New record',
  'ov.chart.barTitle': '{n} complaints',

  // reusable percent formatting
  'common.pct': '{n}%',

  // report period labels (Reports tabs + PDF + CSV)
  'rep.period.30d': 'Last 30 days',
  'rep.period.90d': 'Last 90 days',
  'rep.period.all': 'All time',

  // Reports — hero cover
  'rep.title': 'Complaint Report',
  'rep.subtitle': 'Periodic analysis of complaint operations · Updated: {at}',
  'rep.periodAria': 'Report period',
  'rep.csv': 'Download CSV',
  'rep.pdf': 'Download as PDF',
  'rep.ringAria': 'Resolution rate {n}%',
  'rep.ringLabel': 'overall resolution rate',
  'rep.heroOpen': 'Open complaints',
  'rep.heroSatisfaction': 'Satisfaction',
  'rep.loadError':
    'Report data could not be loaded. Check your connection; the page retries automatically.',

  // Reports — KPI band
  'rep.kpi.open': 'Open complaints',
  'rep.kpi.resolvedPeriod': 'Resolved this period',
  'rep.kpi.avgTime': 'Avg. resolution time',
  'rep.kpi.rate': 'Resolution rate',
  'rep.kpi.rateDelta': 'all time · cumulative',
  'rep.kpi.critical': 'Critical pending',
  'rep.kpi.criticalDelta': 'Target: 0 — live tracking',
  'rep.kpi.satisfaction': 'Satisfaction',
  'rep.feedbackCount': '{n} ratings',

  // Reports — sections
  'rep.sec.trend.eyebrow': 'TREND',
  'rep.sec.trend.title': 'Weekly Incoming and Resolved',
  'rep.sec.trend.note': 'last 8 weeks',
  'rep.sec.dist.eyebrow': 'DISTRIBUTIONS',
  'rep.sec.dist.title': 'Distributions',
  'rep.sec.perf.eyebrow': 'PERFORMANCE',
  'rep.sec.perf.title': 'Category Performance',
  'rep.sec.perf.note': 'all time',
  'rep.sec.sat.eyebrow': 'SATISFACTION',
  'rep.sec.sat.title': 'Satisfaction and Recent Resolutions',

  // Reports — distribution cards
  'rep.dist.category': 'Category',
  'rep.dist.priority': 'Urgency',
  'rep.dist.status': 'Status',
  'rep.dist.duration': 'Resolution Time',
  'rep.note.open': 'open complaints',
  'rep.note.all': 'all complaints',
  'rep.note.resolvedPeriod': 'resolved this period',
  'rep.empty.classifiedOpen': 'No classified open complaints.',
  'rep.empty.noComplaints': 'No complaints.',
  'rep.empty.resolvedPeriod': 'No complaints resolved this period.',

  // Reports — performance table
  'rep.perf.thCategory': 'Category',
  'rep.perf.thTotal': 'Total',
  'rep.perf.thResolved': 'Resolved',
  'rep.perf.thRate': 'Resolution rate',
  'rep.perf.thRateShort': 'Rate',
  'rep.perf.empty': 'No category performance data.',

  // Reports — satisfaction + recent
  'rep.sat.title': 'Citizen Satisfaction',
  'rep.sat.caption': '{count} ratings · {pct}% of resolutions rated',
  'rep.sat.empty': 'No rated resolutions this period.',
  'rep.recent.title': 'Recently Resolved Complaints',
  'rep.recent.empty': 'No complaints resolved this period.',

  // Reports — weekly trend chart
  'rep.trend.empty': 'No trend data.',
  'rep.trend.aria': 'Weekly trend: incoming {inc}; resolved {res}',
  'rep.trend.incoming': 'Incoming',
  'rep.trend.resolved': 'Resolved',
  'rep.trend.avgLine': 'Avg. resolution time (days)',

  // Reports — PDF cover + summary
  'rep.pdf.coverTitleTop': 'Complaint',
  'rep.pdf.coverTitleBottom': 'Periodic Report',
  'rep.pdf.generated': '{period} · Generated: {at}',
  'rep.pdf.statOpen': 'Open complaints',
  'rep.pdf.statRate': 'Overall resolution rate',
  'rep.pdf.statSatisfaction': 'Citizen satisfaction',
  'rep.pdf.summaryTitle': 'Complaint Periodic Summary',
  'rep.pdf.catDist': 'Category Distribution',
  'rep.pdf.urgDist': 'Urgency Distribution',
  'rep.pdf.statusDist': 'Status Distribution',
  'rep.pdf.footer': 'This summary was generated automatically by Şehir Masası · {at}',

  // Reports — CSV export
  'rep.csv.reportTitle': 'Şehir Masası - Complaint Periodic Report',
  'rep.csv.period': 'Period',
  'rep.csv.generated': 'Generated',
  'rep.csv.avgTimeUnit': 'Avg. resolution time (days)',
  'rep.csv.catDist': 'Category distribution (open complaints)',
  'rep.csv.count': 'Count',
  'rep.csv.urgDist': 'Urgency distribution (open complaints)',
  'rep.csv.percent': 'Percentage',
  'rep.csv.statusDist': 'Status distribution',
  'rep.csv.perf': 'Category performance',
  'rep.csv.ratingDist': 'Rating distribution',
  'rep.csv.star': 'Star',
  'rep.csv.recent': 'Recently resolved complaints',
  'rep.csv.text': 'Text',
  'rep.csv.durationCol': 'Duration (days)',
  'rep.csv.date': 'Date',

  // shared field labels (filters, legends)
  'common.category': 'Category',
  'common.urgency': 'Urgency',
  'common.status': 'Status',

  // triage queue
  'tri.filter.count': '{n} complaints · by urgency',
  'tri.loading': 'Loading complaints…',
  'tri.loadError':
    'Complaints could not be loaded. Check your connection; the list retries automatically.',
  'tri.empty': 'No complaints match the filters.',
  'tri.analysisFailed': 'Analysis failed',
  'tri.analysisPending': 'Awaiting AI analysis',
  'tri.badge.analyzing': 'ANALYZING',
  'tri.badge.error': 'ERROR',
  'tri.tag.reports': '+{n} reports',
  'tri.tag.duplicate': 'possible duplicate',
  'tri.tag.moderation': 'moderation',
  'tri.tag.review': 'review',
  'tri.tag.secondary': '+{n} related categories',
  'tri.detail.emptyTitle': 'Select a complaint to see details',
  'tri.detail.emptySub':
    'LLM reasoning, contact details and workflow actions appear here',

  // triage detail
  'tri.detail.loadError': 'Could not load the complaint detail, please try again.',
  'tri.detail.closeAria': 'Close detail',
  'tri.ai.title': 'AI ASSESSMENT',
  'tri.ai.confidence': 'Confidence score',
  'tri.ai.verifySuspect': 'Second assessment: needs review',
  'tri.ai.verifyConfirmed': 'Second assessment: confirmed',
  'tri.ai.photoFindings': 'Photo Findings',
  'tri.ai.photoFlagged': 'inappropriate image',
  'tri.ai.photoUnrelated': 'unrelated image',
  'tri.ai.failed': 'AI analysis failed. The periodic sweep will retry.',
  'tri.ai.running': 'AI analysis in progress…',
  'tri.ai.reanalyze': 'Re-analyze',
  'tri.seeOnMap': 'View on map',
  'tri.contact.title': 'Contact Details',
  'tri.contact.mask': 'Mask',
  'tri.contact.reveal': 'Show details',
  'tri.contact.kvkk':
    'Personal data is masked by default. Viewing is logged for the record (KVKK).',
  'tri.mod.title': 'Moderation',
  'tri.mod.defaultReason': 'AI flagged inappropriate content in this text.',
  'tri.mod.clear': 'Clear flag',
  'tri.mod.rejectHint': 'To reject: Update Status → Rejected (reason required).',
  'tri.dup.title': 'Duplicate Reports',
  'tri.dup.confirmedHint':
    'This record represents {n} reports; status updates apply to all of them.',
  'tri.dup.split': 'Split Group',
  'tri.dup.suggestHint': 'AI suggests these reports are copies of the same issue.',
  'tri.dup.merge': 'Merge',
  'tri.dup.splitShort': 'Split',
  'tri.cat.title': 'Correct Category',
  'tri.cat.overrideNote':
    'Staff correction applied — model suggestion: {category}. Corrections feed back into the model.',
  'tri.sec.title': 'Related Categories',
  'tri.sec.hint':
    'Other categories this complaint also touches — informational; does not change routing or priority.',
  'tri.sec.empty': 'No related categories added.',
  'tri.sec.removeAria': 'Remove the {category} tag',
  'tri.sec.addAria': 'Add related category',
  'tri.sec.addPlaceholder': '+ Add related category…',
  'tri.status.title': 'Update Status',
  'tri.status.rejectAria': 'Rejection reason',
  'tri.status.rejectPlaceholder': 'Rejection reason (shared with the citizen)…',
  'tri.status.reject': 'Reject',
  'tri.status.rejectedReason': 'Rejected — reason: {reason}',
  'tri.status.terminalHint': 'A closed or rejected complaint cannot be updated.',
  'tri.status.objection': 'Citizen objection — "{note}"',
  'tri.status.route': 'Route to Unit',

  // map (Map tab + density map)
  'map.viewAria': 'Map view',
  'map.pins': 'Pins',
  'map.heat': 'Heat Map',
  'map.loadError': 'Complaints could not be loaded; retrying automatically.',
  'map.visibleCount': '{n} complaints shown',
  'map.openInTriage': 'Open in triage',
  'map.mapLoading': 'Loading map…',
  'map.noPins': 'No located complaints to show on the map',
  'map.zoomIn': 'Zoom in',
  'map.zoomOut': 'Zoom out',
  'map.densityLegend': 'DENSITY',
  'map.heatLow': 'low',
  'map.heatHigh': 'high',
  'map.urgencyLegend': 'URGENCY',

  // notifications bell
  'notif.title': 'Notifications',
  'notif.markAll': 'Mark all as read',
  'notif.empty': 'You have no notifications yet.',

  // weather chip (WMO condition labels)
  'wx.clear': 'Clear',
  'wx.partly': 'Partly cloudy',
  'wx.overcast': 'Overcast',
  'wx.fog': 'Foggy',
  'wx.drizzle': 'Drizzle',
  'wx.rain': 'Rainy',
  'wx.snow': 'Snowy',
  'wx.showers': 'Showers',
  'wx.snowShowers': 'Snow showers',
  'wx.storm': 'Thunderstorm',
  'wx.cloudy': 'Cloudy',

  // error boundary (crash recovery screen)
  'err.title': 'Something went wrong',
  'err.text': 'An unexpected error occurred. Reloading the page usually fixes it.',
  'err.reload': 'Reload the page',

  // not-found (404) screen
  'nf.title': 'Page not found',
  'nf.text': 'The page you are looking for may have moved or never existed.',

  // on-demand free-text translation
  'xlate.action': 'Translate',
  'xlate.showOriginal': 'Show original',
  'xlate.loading': 'Translating…',
  'xlate.error': 'Translation failed, please try again.',
  'xlate.badge': 'translation',
}
