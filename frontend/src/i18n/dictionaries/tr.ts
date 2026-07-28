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

  // common (cont.)
  'common.days': 'gün',

  // landing
  'landing.citizenLogin': 'Vatandaş Girişi',
  'landing.staffLogin': 'Personel Girişi',
  'landing.hero.line1': 'Bir bildirimle,',
  'landing.hero.line3': 'sorunlarını çözelim.',
  'landing.hero.text':
    'Sorununuzu anlatın; yapay zekâ kategoriyi ve aciliyeti saniyeler içinde belirleyip doğru müdürlüğe iletsin. Girişinizle çözüm bildirimlerini anında alın.',
  'landing.cta.report': 'Şikayet Bildir',
  'landing.cta.track': 'Şikayet Sorgula',
  'landing.step1.title': 'Bildirin',
  'landing.step1.desc': 'Sorunu yazın, konumu işaretleyin.',
  'landing.step2.title': 'Yönlendirilir',
  'landing.step2.desc': 'Yapay zekâ değerlendirir, personel doğrular.',
  'landing.step3.title': 'Çözülür',
  'landing.step3.desc': 'İlgili birim çözer, bildirimle haberdar olursunuz.',
  'landing.stat.resolved': 'çözülen şikayet',
  'landing.stat.avg': 'ort. çözüm',
  'landing.stat.satisfaction': 'memnuniyet',

  // auth — shared
  'auth.back': 'Geri',
  'auth.role.citizen': 'VATANDAŞ',
  'auth.role.staff': 'PERSONEL',
  'auth.password': 'Parola',
  'auth.pw.show': 'Parolayı göster',
  'auth.pw.hide': 'Parolayı gizle',
  'auth.remember': 'Beni hatırla',
  'auth.forgot': 'Şifremi unuttum',
  'auth.signingIn': 'Giriş yapılıyor…',
  'auth.signIn': 'Giriş Yap',
  'auth.saving': 'Kaydediliyor…',
  'auth.demoBtn': 'Demo hesabıyla incele',
  'auth.kvkk': 'Tüm oturumlar KVKK kapsamında kayıt altına alınır.',
  'auth.citizenLogin': 'Vatandaş girişi',
  'auth.staffLogin': 'Personel girişi',
  'auth.or': 'VEYA',
  'auth.optional': '(isteğe bağlı)',
  'auth.connError': 'Bağlantı hatası oluştu.',
  // auth — staff login
  'auth.staff.heading': 'Komuta merkezine giriş',
  'auth.staff.sub':
    'Şikayetleri değerlendirin ve birimlere yönlendirin. Bu alan yalnızca yetkili İBB personeline açıktır.',
  'auth.staff.emailLabel': 'Kurumsal e-posta',
  'auth.staff.resetNote':
    'Demo sürümünde parola sıfırlama bulunmuyor. Demo hesabıyla giriş yapabilirsiniz.',
  'auth.staff.citizenPrompt': 'Vatandaş mısınız?',
  'auth.staff.notAuthorized': 'Bu alan yalnızca yetkili İBB personeline açıktır.',
  // auth — citizen login/register
  'auth.citizen.loginHeading': 'Hoş geldiniz',
  'auth.citizen.registerHeading': 'Üye olun',
  'auth.citizen.loginSub':
    'TC kimlik numaranız veya e-postanızla giriş yapın. Girişte şikayet geçmişiniz tek panelde toplanır.',
  'auth.citizen.registerSub':
    'Şikayet bildirmek ve süreçleri takip etmek için kısa bir kayıt yeterli. Bilgileriniz KVKK kapsamında korunur.',
  'auth.citizen.edevlet': 'e-Devlet ile Giriş Yap',
  'auth.citizen.edevletNote':
    'Demo sürümünde e-Devlet entegrasyonu bulunmuyor. TC kimlik numaranız ve parolanızla giriş yapabilirsiniz.',
  'auth.citizen.identifierLabel': 'TC Kimlik No veya E-posta',
  'auth.citizen.fullName': 'Ad Soyad',
  'auth.citizen.tckn': 'TC Kimlik No',
  'auth.citizen.email': 'E-posta',
  'auth.citizen.phone': 'Telefon',
  'auth.citizen.passwordPlaceholder': 'En az 8 karakter',
  'auth.citizen.register': 'Üye Ol',
  'auth.citizen.toRegister': 'Üye değil misiniz? Hemen üye olun',
  'auth.citizen.toLogin': 'Zaten üye misiniz? Giriş yapın',
  'auth.citizen.track': 'Takip numarasıyla şikayet sorgula',
  'auth.citizen.footer': 'KVKK kapsamında korunur · İBB Şehir Masası',
  'auth.citizen.staffPrompt': 'Personel misiniz?',
  'auth.citizen.invalidTckn': 'Geçerli bir TC kimlik numarası giriniz.',
} as const

export type TranslationKey = keyof typeof tr
