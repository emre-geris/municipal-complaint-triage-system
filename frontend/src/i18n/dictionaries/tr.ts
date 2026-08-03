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
  'common.genericError': 'Beklenmeyen bir hata oluştu, lütfen tekrar deneyin.',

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

  // citizen shell navigation
  'nav.report': 'Şikayet Bildir',
  'nav.myComplaints': 'Şikayetlerim',
  'nav.track': 'Şikayet Sorgula',

  // complaint form
  'form.pageSub':
    'Sorununuzu birkaç cümleyle anlatın; yapay zekâ kategoriyi ve aciliyeti anında değerlendirsin, doğru müdürlüğe iletsin.',
  'form.section.problem': 'Sorununuz',
  'form.section.location': 'Konum',
  'form.textarea.placeholder': 'Örn. Sokağımızdaki rögar kapağı açık, tehlike yaratıyor…',
  'form.ai.hint': 'Yazmaya başlayın; kategori ve aciliyet anında burada tahmin edilecek.',
  'form.ai.unavailable':
    'Anlık değerlendirme şu anda kullanılamıyor; şikayetinizi yine de gönderebilirsiniz.',
  'form.ai.title': 'ANLIK DEĞERLENDİRME',
  'form.ai.live': 'canlı',
  'form.ai.loading': 'Yapay zekâ değerlendiriyor…',
  'form.ai.category': 'KATEGORİ',
  'form.ai.confidence': 'tahmin güveni',
  'form.ai.disclaimer':
    'Bu ön değerlendirme personel tarafından doğrulanır; gönderdikten sonra değişebilir.',
  'form.map.notMarked': 'Konum işaretlenmedi',
  'form.map.gotLocation': 'Konum alındı',
  'form.map.useMyLocation': 'Konumumu kullan',
  'form.map.marking': 'Haritaya dokunarak işaretleyin',
  'form.map.pickFromMap': 'Haritadan seç',
  'form.photo.add': 'Fotoğraf ekle (isteğe bağlı)',
  'form.photo.remove': '{name} fotoğrafını kaldır',
  'form.contact.toggle': 'İletişim bilgisi bırak',
  'form.contact.hint': '(isteğe bağlı · durum bildirimleri için)',
  'form.contact.phonePlaceholder': 'Telefon (05__ ___ __ __)',
  'form.contact.note':
    'Bilgileriniz yalnızca bu şikayetin takibi için kullanılır ve personel ekranında maskeli görünür.',
  'form.dup.force': 'Yine de Gönder',
  'form.submit': 'Şikayeti Gönder',
  'form.submitting': 'Gönderiliyor…',
  'form.side.eyebrow153': '7/24 Çözüm Merkezi',
  'form.side.text153':
    'Yazmakta zorlanıyorsanız telefonla bildirin; bizim ekibimiz sizin için kaydeder.',
  'form.process.eyebrow': 'Süreç',
  'form.process.title': 'Gönderdikten sonra ne oluyor?',
  'form.process.1.title': 'Kaydedilir',
  'form.process.1.desc': 'Bildiriminiz anında sisteme düşer ve takip numarası oluşturulur.',
  'form.process.2.title': 'Önceliklendirilir',
  'form.process.2.desc':
    'Yapay zekâ kategoriyi ve aciliyeti belirler, doğru birime yönlendirir.',
  'form.process.3.title': 'Çözülür',
  'form.process.3.desc':
    'Saha ekibi müdahale eder; her aşamada bildirimle bilgilendirilirsiniz.',
  'form.quick.eyebrow': 'Hızlı başla',
  'form.quick.title': 'Sık bildirilen sorunlar',
  'form.quick.sub': 'Bir konu seçin, açıklama sizin için hazırlansın.',
  'form.quick.confirm': 'Yazdığınız açıklama "{label}" şablonuyla değiştirilsin mi?',
  'form.quick.replace': 'Değiştir',
  'form.err.maxPhotos': 'En fazla {n} fotoğraf ekleyebilirsiniz.',
  'form.err.photoTooBig': '"{name}" çok büyük; her fotoğraf en fazla {mb} MB olabilir.',
  'form.err.geoUnsupported':
    'Tarayıcınız konum servisini desteklemiyor; haritadan seçebilirsiniz.',
  'form.err.geoFailed': 'Konumunuza erişilemedi; haritadan seçerek işaretleyebilirsiniz.',
  'form.err.tooShort': 'Şikayet metni en az 10 karakter olmalıdır.',
  'form.err.noLocation':
    'Lütfen konumu işaretleyin; ekiplerin doğru adrese gitmesi için gerekli.',

  // citizen shell chrome
  'shell.guest': 'Misafir',
  'shell.backHome': 'Ana sayfaya dön',
  'shell.home': 'Ana Sayfa',
  'shell.kvkkFootnote': 'Kişisel veriler KVKK kapsamında korunur · İBB Şehir Masası',

  // shared period labels
  'period.thisMonth': 'Bu ay',
  'period.last3': 'Son 3 ay',

  // tracking
  'track.pageTitle': 'Şikayet Takibi',
  'track.pageSub': 'Takip numaranızla şikayetinizin hangi aşamada olduğunu anında görün.',
  'track.queryLabel': 'Takip numaranız',
  'track.queryBtn': 'Sorgula',
  'track.queryHint':
    'Numaranızı ŞKT-2026-0001 biçiminde girin; şikayet gönderiminizin ardından ekranda ve bildirimlerinizde yer alır.',
  'track.querying': 'Sorgulanıyor…',
  'track.queryError': 'Sorgu sırasında bir hata oluştu, lütfen tekrar deneyin.',
  'track.assessing': 'Şikayetiniz değerlendiriliyor',
  'track.help.eyebrow': 'Takip numaranız yok mu?',
  'track.help.title':
    'Şikayet numaranız gönderim sonrası ekranda ve bildirimlerinizde yer alır.',
  'track.help.text': 'Ulaşamıyorsanız 7/24 Çözüm Merkezi size yardımcı olur.',
  'track.help.centerLabel': 'ÇÖZÜM MERKEZİ',
  'track.history.eyebrow': 'Durum geçmişi',
  'track.history.assessing':
    'Şikayetiniz değerlendiriliyor; özet, yapay zekâ analizi tamamlandığında burada görünecek.',
  'track.stage.eyebrow': 'Durum aşamaları',
  'track.stage.heading': 'Şikayetiniz nasıl ilerler?',
  'track.stage.1.desc': 'Bildiriminiz kaydedildi ve değerlendirmeye alındı.',
  'track.stage.2.desc': 'İlgili müdürlüğe yönlendirildi, ekip planlanıyor.',
  'track.stage.3.desc': 'Sorun giderildi; bildirimle bilgilendirileceksiniz.',
  'track.stage.4.desc': 'Şikayetiniz tamamlandı.',
  'track.recent.eyebrow': 'Son çözülenler',
  'track.recent.heading': 'Yakın zamanda çözüldü',
  'track.recent.empty': 'Çözülen şikayetler burada listelenecek.',
  'track.recent.less': 'Daha az göster',
  'track.recent.all': 'Tüm çözülenleri gör',
  'track.sameDay': 'aynı gün',
  'track.spark.empty': 'Haftalık veri birikiyor',
  'track.perf.eyebrow': 'Performans Özeti',
  'track.perf.periodAria': 'Dönem seç',
  'track.perf.resolved': 'Çözülen şikayet',
  'track.perf.avgTime': 'Ortalama çözüm süresi',
  'track.perf.satisfaction': 'Memnuniyet puanı',
  'track.perf.reviews': '{n} değerlendirme',
  'track.perf.heading.30d': 'Bu ayın verileri',
  'track.perf.heading.90d': 'Son 3 ayın verileri',
  'track.perf.heading.all': 'Tüm zamanların verileri',
  'track.points': 'puan',
  'track.delta.increase': 'artış',
  'track.delta.decrease': 'azalış',
  'track.delta.improve': 'iyileşme',
  'track.delta.slowdown': 'yavaşlama',
  'track.delta.drop': 'düşüş',
  'track.tl.alindi.desc': '{at} — şikayetiniz kaydedildi ve değerlendirmeye alındı.',
  'track.tl.islemde.routed': 'ilgili müdürlüğe yönlendirildi.',
  'track.tl.islemde.doneDesc': 'ilgili müdürlüğe yönlendirildi, ekip görevlendirildi.',
  'track.tl.islemde.activeDesc': 'ilgili müdürlüğe yönlendirildi, ekip planlaması yapılıyor.',
  'track.tl.islemde.todoDesc': 'İlgili müdürlüğe yönlendirilecek.',
  'track.tl.cozuldu.doneDesc': 'sorun giderildi.',
  'track.tl.cozuldu.todoDesc': 'Çözüm tamamlandığında bildirimle haberdar olacaksınız.',
  'track.tl.kapatildi.desc': 'şikayet kapatıldı.',
  'track.tl.reddedildi.desc': 'şikayetiniz değerlendirme sonucunda uygun bulunmadı.',

  // my complaints
  'mine.pageSub': 'Bildirdiğiniz sorunların durumunu takip edin, çözümleri değerlendirin.',
  'mine.loading': 'Şikayetleriniz yükleniyor…',
  'mine.loadError': 'Şikayetleriniz yüklenemedi, lütfen tekrar deneyin.',
  'mine.emptyTitle': 'Henüz şikayetiniz yok',
  'mine.emptyText':
    'İlk bildiriminizi yaparak mahallenizdeki sorunların çözülmesine katkıda bulunun.',
  'mine.aiPending': 'Yapay zekâ analizi bekleniyor',
  'mine.aiPendingShort': 'AI analizi bekleniyor',
  'mine.reportedBy': 'Bu sorunu {n} vatandaş bildirdi',
  'mine.reportsCount': '{n} bildirim',
  'mine.rejectionLabel': 'Ret Gerekçesi',
  'mine.photos': 'Fotoğraflar',
  'mine.history': 'İşlem Geçmişi',
  'mine.starLabel': '{n} yıldız',
  'mine.rating.your': 'Değerlendirmeniz',
  'mine.rating.thanks': 'Değerlendirmeniz için teşekkürler.',
  'mine.rating.prompt': 'Çözümden memnun kaldınız mı?',
  'mine.rating.hint': 'Değerlendirmeniz hizmet kalitesini artırmamıza yardımcı olur.',
  'mine.rating.error': 'Puan kaydedilemedi, lütfen tekrar deneyin.',
  'mine.obj.title': 'Sorun çözülmedi mi?',
  'mine.obj.hintWithDate':
    'İtiraz hakkınızı {date} tarihine kadar bir kez kullanabilirsiniz; şikayetiniz yeniden işleme alınır.',
  'mine.obj.hintNoDate':
    'İtiraz hakkınızı bir kez kullanabilirsiniz; şikayetiniz yeniden işleme alınır.',
  'mine.obj.noteAria': 'İtiraz gerekçesi',
  'mine.obj.notePlaceholder': 'Sorunun neden çözülmediğini kısaca açıklayın…',
  'mine.obj.submit': 'İtirazı Gönder',
  'mine.obj.open': 'Sorun çözülmedi',
  'mine.obj.error': 'İtiraz gönderilemedi, lütfen tekrar deneyin.',
  'mine.event.created': 'Şikayetiniz alındı.',
  'mine.event.statusChange': 'Durum güncellendi: {status}',
  'mine.event.statusChangeGeneric': 'Durum güncellendi.',
  'mine.event.categoryOverride': 'Kategori personel tarafından güncellendi: {category}',
  'mine.event.categoryOverrideGeneric': 'Kategori personel tarafından güncellendi.',
  'mine.event.kvkkReveal':
    'İletişim bilgileriniz yetkili personel tarafından görüntülendi (KVKK kaydı).',
  'mine.event.objection': 'İtirazınız kaydedildi; şikayetiniz yeniden işleme alındı.',
  'mine.event.duplicateGrouped': 'Benzer bildirimlerle gruplandı.',
  'mine.event.rated': 'Değerlendirmeniz kaydedildi: {rating} yıldız.',
  'mine.event.ratedGeneric': 'Değerlendirmeniz kaydedildi.',
  'mine.event.default': 'İşlem kaydı.',

  // KPI delta copy (shared: Genel Bakış + Raporlar)
  'delta.noPrior': 'önceki dönem verisi yok',
  'delta.unchanged': 'geçen ay ile aynı',
  'delta.openDown': '↓ %{n} geçen aya göre',
  'delta.openUp': '↑ %{n} geçen aya göre',
  'delta.durImprove': '↓ {n} gün iyileşme',
  'delta.durUp': '↑ {n} gün artış',
  'delta.resolvedUp': '↑ %{n} artış',
  'delta.resolvedDown': '↓ %{n} azalma',

  // staff overview (Genel Bakış / Komuta Merkezi)
  'ov.eyebrow': 'İBB · İSTANBUL · KOMUTA MERKEZİ',
  'ov.title': 'Komuta Merkezi',
  'ov.subtitle': 'İstanbul genelindeki bildirim ve müdahaleleri anlık olarak takip edin.',
  'ov.canli': 'CANLI',
  'ov.liveError':
    'Canlı veriler yüklenemedi. Bağlantınızı kontrol edin; panel otomatik olarak yeniden dener.',
  'ov.kpi.open': 'Açık Şikayet',
  'ov.kpi.avgTime': 'Ort. Çözüm Süresi',
  'ov.kpi.resolved': 'Bu Ay Çözülen',
  'ov.kpi.critical': 'Kritik Bekleyen',
  'ov.kpi.criticalDelta': '— anlık takipte',
  'ov.card.locations': 'Şikayet Konumları',
  'ov.fullscreen': 'Tam ekran',
  'ov.card.durationDist': 'Çözüm Süresi Dağılımı',
  'ov.seeReports': 'Raporlarda gör →',
  'ov.queue.title': 'Müdahale Kuyruğu',
  'ov.queue.seeAll': 'Tümünü gör',
  'ov.noLocation': 'Konum belirtilmedi',
  'ov.queue.empty': 'Müdahale bekleyen kritik veya yüksek öncelikli şikayet yok.',
  'ov.queue.openAll': 'Tüm triyaj kuyruğunu aç →',
  'ov.units.title': 'Kategorilere Göre Çözüm Oranı',
  'ov.units.all': 'Tüm Kategoriler',
  'ov.units.collapse': 'Daralt',
  'ov.units.empty': 'Henüz birime atanmış şikayet yok.',
  'ov.newRecord': 'Yeni kayıt',
  'ov.chart.barTitle': '{n} şikayet',

  // reusable percent formatting
  'common.pct': '%{n}',

  // report period labels (Raporlar tabs + PDF + CSV)
  'rep.period.30d': 'Son 30 gün',
  'rep.period.90d': 'Son 90 gün',
  'rep.period.all': 'Tüm zamanlar',

  // Raporlar — hero cover
  'rep.title': 'Şikayet Raporu',
  'rep.subtitle': 'Şikayet operasyonunun dönemsel analizi · Güncelleme: {at}',
  'rep.periodAria': 'Rapor dönemi',
  'rep.csv': 'CSV indir',
  'rep.pdf': 'PDF olarak indir',
  'rep.ringAria': 'Çözüm oranı %{n}',
  'rep.ringLabel': 'toplam çözüm oranı',
  'rep.heroOpen': 'Açık şikayet',
  'rep.heroSatisfaction': 'Memnuniyet',
  'rep.loadError':
    'Rapor verileri yüklenemedi. Bağlantınızı kontrol edin; sayfa otomatik olarak yeniden dener.',

  // Raporlar — KPI band
  'rep.kpi.open': 'Açık şikayet',
  'rep.kpi.resolvedPeriod': 'Bu dönem çözülen',
  'rep.kpi.avgTime': 'Ort. çözüm süresi',
  'rep.kpi.rate': 'Çözüm oranı',
  'rep.kpi.rateDelta': 'tüm zamanlar · kümülatif',
  'rep.kpi.critical': 'Kritik bekleyen',
  'rep.kpi.criticalDelta': 'Hedef: 0 — anlık takip',
  'rep.kpi.satisfaction': 'Memnuniyet',
  'rep.feedbackCount': '{n} geri bildirim',

  // Raporlar — sections
  'rep.sec.trend.eyebrow': 'EĞİLİM',
  'rep.sec.trend.title': 'Haftalık Gelen ve Çözülen',
  'rep.sec.trend.note': 'son 8 hafta',
  'rep.sec.dist.eyebrow': 'DAĞILIMLAR',
  'rep.sec.dist.title': 'Dağılımlar',
  'rep.sec.perf.eyebrow': 'PERFORMANS',
  'rep.sec.perf.title': 'Kategori Performansı',
  'rep.sec.perf.note': 'tüm zamanlar',
  'rep.sec.sat.eyebrow': 'MEMNUNİYET',
  'rep.sec.sat.title': 'Memnuniyet ve Son Çözümler',

  // Raporlar — distribution cards
  'rep.dist.category': 'Kategori',
  'rep.dist.priority': 'Aciliyet',
  'rep.dist.status': 'Durum',
  'rep.dist.duration': 'Çözüm Süresi',
  'rep.note.open': 'açık şikayetler',
  'rep.note.all': 'tüm şikayetler',
  'rep.note.resolvedPeriod': 'bu dönem çözülenler',
  'rep.empty.classifiedOpen': 'Sınıflandırılmış açık şikayet yok.',
  'rep.empty.noComplaints': 'Şikayet bulunmuyor.',
  'rep.empty.resolvedPeriod': 'Bu dönemde çözülen şikayet yok.',

  // Raporlar — performance table
  'rep.perf.thCategory': 'Kategori',
  'rep.perf.thTotal': 'Toplam',
  'rep.perf.thResolved': 'Çözülen',
  'rep.perf.thRate': 'Çözüm oranı',
  'rep.perf.thRateShort': 'Oran',
  'rep.perf.empty': 'Kategori performans verisi bulunmuyor.',

  // Raporlar — satisfaction + recent
  'rep.sat.title': 'Vatandaş Memnuniyeti',
  'rep.sat.caption': "{count} geri bildirim · çözülenlerin %{pct}'i puanlandı",
  'rep.sat.empty': 'Bu dönemde puanlanan çözüm yok.',
  'rep.recent.title': 'Son Çözülen Şikayetler',
  'rep.recent.empty': 'Bu dönemde çözülen şikayet yok.',

  // Raporlar — weekly trend chart
  'rep.trend.empty': 'Eğilim verisi bulunmuyor.',
  'rep.trend.aria': 'Haftalık eğilim: gelen {inc}; çözülen {res}',
  'rep.trend.incoming': 'Gelen',
  'rep.trend.resolved': 'Çözülen',
  'rep.trend.avgLine': 'Ort. çözüm süresi (gün)',

  // Raporlar — PDF cover + summary
  'rep.pdf.coverTitleTop': 'Şikayet',
  'rep.pdf.coverTitleBottom': 'Dönemsel Raporu',
  'rep.pdf.generated': '{period} · Oluşturma: {at}',
  'rep.pdf.statOpen': 'Açık şikayet',
  'rep.pdf.statRate': 'Toplam çözüm oranı',
  'rep.pdf.statSatisfaction': 'Vatandaş memnuniyeti',
  'rep.pdf.summaryTitle': 'Şikayet Dönemsel Özeti',
  'rep.pdf.catDist': 'Kategori Dağılımı',
  'rep.pdf.urgDist': 'Aciliyet Dağılımı',
  'rep.pdf.statusDist': 'Durum Dağılımı',
  'rep.pdf.footer': 'Bu özet Şehir Masası tarafından otomatik oluşturulmuştur · {at}',

  // Raporlar — CSV export
  'rep.csv.reportTitle': 'Şehir Masası - Şikayet Dönemsel Raporu',
  'rep.csv.period': 'Dönem',
  'rep.csv.generated': 'Oluşturma',
  'rep.csv.avgTimeUnit': 'Ort. çözüm süresi (gün)',
  'rep.csv.catDist': 'Kategori dağılımı (açık şikayetler)',
  'rep.csv.count': 'Adet',
  'rep.csv.urgDist': 'Aciliyet dağılımı (açık şikayetler)',
  'rep.csv.percent': 'Yüzde',
  'rep.csv.statusDist': 'Durum dağılımı',
  'rep.csv.perf': 'Kategori performansı',
  'rep.csv.ratingDist': 'Puan dağılımı',
  'rep.csv.star': 'Yıldız',
  'rep.csv.recent': 'Son çözülen şikayetler',
  'rep.csv.text': 'Metin',
  'rep.csv.durationCol': 'Süre (gün)',
  'rep.csv.date': 'Tarih',

  // shared field labels (filters, legends)
  'common.category': 'Kategori',
  'common.urgency': 'Aciliyet',
  'common.status': 'Durum',

  // triage queue
  'tri.filter.count': '{n} şikayet · aciliyete göre',
  'tri.loading': 'Şikayetler yükleniyor…',
  'tri.loadError':
    'Şikayetler yüklenemedi. Bağlantınızı kontrol edin; liste otomatik olarak yeniden denenir.',
  'tri.empty': 'Filtrelere uyan şikayet bulunamadı.',
  'tri.analysisFailed': 'Analiz başarısız',
  'tri.analysisPending': 'AI analizi bekliyor',
  'tri.badge.analyzing': 'ANALİZ',
  'tri.badge.error': 'HATA',
  'tri.tag.reports': '+{n} bildirim',
  'tri.tag.duplicate': 'mükerrer önerisi',
  'tri.tag.moderation': 'moderasyon',
  'tri.tag.review': 'incele',
  'tri.tag.secondary': '+{n} ilgili kategori',
  'tri.detail.emptyTitle': 'Detay için bir şikayet seçin',
  'tri.detail.emptySub':
    'LLM muhakemesi, iletişim bilgileri ve işlem aksiyonları burada görünür',

  // triage detail
  'tri.detail.loadError': 'Şikayet detayı yüklenemedi, lütfen tekrar deneyin.',
  'tri.detail.closeAria': 'Detayı kapat',
  'tri.ai.title': 'YAPAY ZEKÂ DEĞERLENDİRMESİ',
  'tri.ai.confidence': 'Güven skoru',
  'tri.ai.verifySuspect': 'İkinci değerlendirme: incelenmeli',
  'tri.ai.verifyConfirmed': 'İkinci değerlendirme: onaylandı',
  'tri.ai.photoFindings': 'Fotoğraf Bulguları',
  'tri.ai.photoFlagged': 'uygunsuz görsel',
  'tri.ai.photoUnrelated': 'ilgisiz görsel',
  'tri.ai.failed': 'AI analizi başarısız oldu. Periyodik tarama yeniden deneyecek.',
  'tri.ai.running': 'AI analizi sürüyor…',
  'tri.ai.reanalyze': 'Yeniden Analiz Et',
  'tri.seeOnMap': 'Haritada gör',
  'tri.contact.title': 'İletişim Bilgileri',
  'tri.contact.mask': 'Maskele',
  'tri.contact.reveal': 'Bilgileri Gör',
  'tri.contact.kvkk':
    'Kişisel veriler varsayılan olarak maskelidir. Görüntüleme işlemi kayıt altına alınır (KVKK).',
  'tri.mod.title': 'Moderasyon',
  'tri.mod.defaultReason': 'Yapay zekâ bu metinde uygunsuz içerik işaretledi.',
  'tri.mod.clear': 'İşareti Kaldır',
  'tri.mod.rejectHint': 'Reddetmek için: Durumu Güncelle → Reddedildi (gerekçe zorunlu).',
  'tri.dup.title': 'Mükerrer Bildirimler',
  'tri.dup.confirmedHint':
    'Bu kayıt {n} bildirimi temsil ediyor; durum güncellemeleri tüm bildirimlere uygulanır.',
  'tri.dup.split': 'Grubu Ayır',
  'tri.dup.suggestHint': 'Yapay zekâ bu bildirimleri aynı sorunun kopyaları olarak öneriyor.',
  'tri.dup.merge': 'Birleştir',
  'tri.dup.splitShort': 'Ayır',
  'tri.cat.title': 'Kategoriyi Düzelt',
  'tri.cat.overrideNote':
    'Personel düzeltmesi uygulandı — model önerisi: {category}. Düzeltmeler modelin eğitimine geri beslenir.',
  'tri.sec.title': 'İlgili Kategoriler',
  'tri.sec.hint':
    'Şikayetin ayrıca girdiği diğer kategoriler — bilgi amaçlıdır, yönlendirmeyi ve önceliği değiştirmez.',
  'tri.sec.empty': 'İlgili kategori eklenmemiş.',
  'tri.sec.removeAria': '{category} etiketini kaldır',
  'tri.sec.addAria': 'İlgili kategori ekle',
  'tri.sec.addPlaceholder': '+ İlgili kategori ekle…',
  'tri.status.title': 'Durumu Güncelle',
  'tri.status.rejectAria': 'Reddetme gerekçesi',
  'tri.status.rejectPlaceholder': 'Reddetme gerekçesi (vatandaşa iletilir)…',
  'tri.status.reject': 'Reddet',
  'tri.status.rejectedReason': 'Reddedildi — gerekçe: {reason}',
  'tri.status.terminalHint': 'Kapatılmış veya reddedilmiş şikayet güncellenemez.',
  'tri.status.objection': 'Vatandaş itirazı — "{note}"',
  'tri.status.route': 'Birime Yönlendir',

  // map (Harita + density map)
  'map.viewAria': 'Harita görünümü',
  'map.pins': 'Pinler',
  'map.heat': 'Isı Haritası',
  'map.loadError': 'Şikayetler yüklenemedi; otomatik olarak yeniden denenir.',
  'map.visibleCount': '{n} şikayet görünüyor',
  'map.openInTriage': 'Triyajda aç',
  'map.mapLoading': 'Harita yükleniyor…',
  'map.noPins': 'Haritada gösterilecek konumlu şikayet yok',
  'map.zoomIn': 'Yakınlaştır',
  'map.zoomOut': 'Uzaklaştır',
  'map.densityLegend': 'YOĞUNLUK',
  'map.heatLow': 'az',
  'map.heatHigh': 'çok',
  'map.urgencyLegend': 'ACİLİYET',

  // notifications bell
  'notif.title': 'Bildirimler',
  'notif.markAll': 'Tümünü okundu işaretle',
  'notif.empty': 'Henüz bildiriminiz yok.',

  // weather chip (WMO condition labels)
  'wx.clear': 'Açık',
  'wx.partly': 'Parçalı bulutlu',
  'wx.overcast': 'Kapalı',
  'wx.fog': 'Sisli',
  'wx.drizzle': 'Çisenti',
  'wx.rain': 'Yağmurlu',
  'wx.snow': 'Karlı',
  'wx.showers': 'Sağanak',
  'wx.snowShowers': 'Kar sağanağı',
  'wx.storm': 'Fırtına',
  'wx.cloudy': 'Bulutlu',

  // error boundary (crash recovery screen)
  'err.title': 'Bir şeyler ters gitti',
  'err.text': 'Beklenmeyen bir hata oluştu. Sayfayı yenilemek genellikle sorunu çözer.',
  'err.reload': 'Sayfayı yenile',

  // not-found (404) screen
  'nf.title': 'Sayfa bulunamadı',
  'nf.text': 'Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.',

  // on-demand free-text translation
  'xlate.action': 'Çevir',
  'xlate.showOriginal': 'Orijinali göster',
  'xlate.loading': 'Çevriliyor…',
  'xlate.error': 'Çeviri başarısız oldu, lütfen tekrar deneyin.',
  'xlate.badge': 'çeviri',
} as const

export type TranslationKey = keyof typeof tr
