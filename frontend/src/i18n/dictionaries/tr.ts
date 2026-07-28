/**
 * Turkish dictionary — the source of truth for translation *keys*. Every key
 * added here must get an English counterpart in en.ts (enforced by the type
 * `Record<TranslationKey, string>` there, so a missing translation fails the
 * typecheck). Keys are namespaced by area; grows screen by screen (L3).
 */
export const tr = {
  // common
  'common.loading': 'Yükleniyor…',
  'common.retry': 'otomatik yeniden dener',
  'common.all': 'Tümü',
  'common.close': 'Kapat',
  'common.cancel': 'Vazgeç',

  // language switcher
  'locale.group': 'Dil / Language',

  // staff console navigation
  'staff.nav.overview': 'Genel Bakış',
  'staff.nav.triage': 'Triyaj',
  'staff.nav.map': 'Harita',
  'staff.nav.reports': 'Raporlar',
  'staff.nav.menu': 'MENÜ',
  'staff.nav.collapse': 'Menüyü daralt',
  'staff.nav.expand': 'Menüyü genişlet',
  'staff.nav.open': 'Menüyü aç',

  // staff topbar per-tab titles / subtitles
  'staff.sub.overview': 'Bugün · tüm birimler',
  'staff.sub.triage': 'Şikayetleri değerlendirin ve yönlendirin',
  'staff.sub.map': 'İstanbul geneli şikayet dağılımı',
  'staff.sub.reports': 'dönemsel rapor',

  // staff topbar controls
  'staff.search.placeholder': 'Ara: Şikayet, adres, birim…',
  'staff.search.aria': 'Şikayet ara',
  'staff.notifications': 'Bildirimler',

  // staff user card
  'staff.user.role': 'Personel',
  'staff.user.nosession': 'Oturum yok',
  'staff.role.staff': 'Personel',
  'staff.role.admin': 'Yönetici',
  'staff.role.citizen': 'Vatandaş',
  'staff.logout': 'Çıkış',
} as const

export type TranslationKey = keyof typeof tr
