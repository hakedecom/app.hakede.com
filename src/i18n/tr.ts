export const tr = {
  fileUploader: {
    loadFailed: 'Dosyalar yüklenemedi.',
    entitlementCreateFailed: 'Erişim oluşturulamadı.',
    singleLimit: 'Bir seferde yalnızca bir dosya yükleyebilirsiniz.',
    limit: 'En fazla {{count}} dosya yükleyebilirsiniz.',
    rejected: '{{name}} dosyası kabul edilmedi.',
    uploading: '{{count}} dosya yükleniyor...',
    uploaded: '{{count}} dosya yüklendi.',
    uploadFailed: '{{count}} dosya yüklenemedi.',
    uploadLabel: 'Dosya yükle',
    dropHere: 'Dosyaları buraya bırakın',
    selectFiles: 'Dosyaları buraya sürükleyin veya seçmek için tıklayın',
    singleSize: 'En fazla {{size}} boyutunda bir dosya yükleyebilirsiniz.',
    multipleSize: 'Her biri en fazla {{size}} olan {{count}} dosya yükleyebilirsiniz.',
    unlimitedSize: 'Her biri en fazla {{size}} olan birden fazla dosya yükleyebilirsiniz.',
    remove: 'Dosyayı kaldır'
  },
  clerk: {
    continueWithProvider: '{{provider|titleize}} ile devam et',
    accountCreationSubtitle: 'Devam etmek için hesabınızı oluşturun.',
    signInSubtitle: 'Devam etmek için giriş yapın.',
    divider: 'veya',
    emailLabel: 'E-posta adresi',
    emailOrUsernameLabel: 'E-posta adresi veya kullanıcı adı',
    emailOrUsernamePlaceholder: 'email veya kullanıcı adı',
    lastUsed: 'Son kullanılan',
    passwordTitle: 'Şifrenizi girin',
    passwordSubtitle: 'Hesabınızla ilişkili şifreyi girin.',
    missingFieldsTitle: 'Eksik alanları tamamlayın',
    missingFieldsSubtitle: 'Devam etmek için kalan bilgileri tamamlayın.',
    developmentMode: 'Geliştirme modu'
  },
  localizedMisc: {
    notFoundTitle: 'Sayfa bulunamadı',
    notFoundDescription: 'Aradığınız sayfa bulunamadı veya taşınmış olabilir.',
    backToHome: 'Ana sayfaya dön',
    noSearchResults: 'Sonuç bulunamadı.',
    webhooksDescription: 'Webhook adreslerini ve gönderim olaylarını yönetin.',
    webhooksComingSoon: 'Webhook özelliği yakında kullanıma sunulacak.',
    statisticsError: 'İstatistikler yüklenemedi. Lütfen yeniden deneyin.',
    retrying: 'Yeniden deneniyor...',
    optional: 'isteğe bağlı',
    tagPlaceholder: 'Yazıp Enter tuşuna basın...',
    addTag: '{{label}} ekle',
    removeTag: '{{tag}} kaldır',
    confirmTitle: 'Emin misiniz?',
    confirmDescription: 'Bu işlem geri alınamaz.',
    untitledGroup: 'Adsız grup',
    payInUsd: 'USD ile öde',
    subtotal: 'Ara toplam',
    tax: 'Vergi',
    total: 'Toplam',
    timezoneSearch: 'Saat dilimi ara...',
    timezoneEmpty: 'Saat dilimi bulunamadı.',
    downloadExample: 'Örn. ZIP dosyasını indirip yükleyiciyi çalıştırın.',
    licenseExample: 'Örn. Pro lisans anahtarı',
    accessExample: 'Örn. API erişimi',
    accessKeyExample: 'Örn. api_access',
    accessDescriptionExample: 'Örn. Yapılandırılabilir hız sınırlarıyla REST API erişimi sağlar',
    limitExample: 'Örn. rate_limit',
    units: 'birim'
  },
  apiPermissions: {
    createTitle: 'API anahtarı oluştur',
    editTitle: 'Anahtar izinlerini düzenle',
    previewTitle: 'Anahtar izinleri',
    createDescription:
      'Anahtara bir ad verin ve her kaynak için erişim izni belirleyin. Yazma izni okumayı da kapsar.',
    keyName: 'Anahtar adı',
    keyPlaceholder: 'Örn. İade botu',
    selectAll: 'Tümünü seç',
    setAll: 'Tümünü ayarla',
    accessGiven: '{{count}}/{{total}} kaynağa erişim verildi',
    createKey: 'Anahtar oluştur',
    savePermissions: 'İzinleri kaydet',
    permissionsUpdated: 'API anahtarı izinleri güncellendi.',
    permissionsUpdateError: 'API anahtarı izinleri güncellenemedi.',
    fullAccess: 'Tam erişim',
    restrictedAccess: '{{total}} kaynaktan {{count}} tanesine erişim',
    noAccess: 'Hiçbir kaynağa erişim verilmedi.',
    resourceOne: '{{count}} kaynak',
    resourceCount: '{{count}} kaynak',
    levels: {
      none: 'Hiçbiri',
      read: 'Okuma',
      write: 'Yazma'
    },
    groups: {
      '0': 'İşlemler ve para aktarımları',
      '1': 'Katalog ve faturalandırma',
      '2': 'Müşteriler ve ödeme',
      '3': 'Geliştirici',
      '4': 'Markalar'
    },
    resources: {
      payments: {
        name: 'Ödemeler',
        description: 'Ödemeleri oluşturma, listeleme ve görüntüleme'
      },
      refunds: {
        name: 'İadeler',
        description: 'İadeleri oluşturma, listeleme ve görüntüleme'
      },
      disputes: {
        name: 'İtirazlar',
        description: 'İtirazları listeleme, görüntüleme, kabul etme ve yanıtlama'
      },
      payouts: {
        name: 'Para aktarımları',
        description: 'Yalnızca ödeme kayıtlarını görüntüleme'
      },
      balances: {
        name: 'Bakiyeler',
        description: 'Yalnızca bakiye kayıtlarını görüntüleme'
      },
      subscriptions: {
        name: 'Abonelikler',
        description: 'Abonelikleri oluşturma, güncelleme ve listeleme'
      },
      products: {
        name: 'Ürünler',
        description: 'Ürünleri ve koleksiyonları oluşturma, güncelleme ve listeleme'
      },
      discounts: {
        name: 'İndirimler',
        description: 'İndirimleri oluşturma, güncelleme ve listeleme'
      },
      license_keys: {
        name: 'Lisans anahtarları',
        description: 'Lisans anahtarlarını oluşturma, güncelleme ve listeleme'
      },
      customers: {
        name: 'Müşteriler',
        description: 'Müşterileri oluşturma, güncelleme ve listeleme'
      },
      checkout_sessions: {
        name: 'Ödeme oturumları',
        description: 'Ödeme oturumlarını oluşturma, listeleme ve görüntüleme'
      },
      webhooks: {
        name: 'Webhook’lar',
        description: 'Webhook’ları oluşturma, güncelleme ve listeleme'
      },
      events: {
        name: 'Olaylar',
        description: 'Olayları listeleme, görüntüleme ve gönderme'
      },
      meters: {
        name: 'Sayaçlar',
        description: 'Sayaçları oluşturma, listeleme ve silme'
      },
      entitlements: {
        name: 'Haklar',
        description: 'Hakları oluşturma, listeleme ve yönetme'
      },
      credits: {
        name: 'Krediler',
        description: 'Kredi haklarını oluşturma, listeleme ve yönetme'
      },
      moderation: {
        name: 'Moderasyon',
        description: 'Metin ve görselleri politika ihlallerine karşı tarama'
      },
      brands: {
        name: 'Markalar',
        description: 'Markaları oluşturma, güncelleme ve listeleme'
      }
    }
  },
  meta: {
    appName: 'Hakede',
    appDescription:
      'Hakede yönetim paneli. Next.js 16, shadcn/ui, Tailwind CSS ve TypeScript ile geliştirildi.',
    overviewImageAlt: 'Hakede genel bakış sayfası',
    authSignInTitle: 'Kimlik Doğrulama | Giriş Yap',
    authSignInDescription: 'Kimlik doğrulama için giriş sayfası.',
    authSignUpTitle: 'Kimlik Doğrulama | Kayıt Ol',
    authSignUpDescription: 'Kimlik doğrulama için kayıt ol sayfası.',
    authForgotPasswordTitle: 'Kimlik Doğrulama | Şifre Sıfırlama',
    authForgotPasswordDescription: 'Şifre sıfırlama sayfası.',
    dashboardTitle: 'Hakede',
    dashboardDescription: 'Hakede paneli',
    profileTitle: 'Panel: Profil',
    skipToContent: 'İçeriğe geç'
  },
  common: {
    search: 'Ara...',
    browse: 'Göz at',
    save: 'Kaydet',
    cancel: 'İptal',
    close: 'Kapat',
    back: 'Geri',
    create: 'Oluştur',
    update: 'Güncelle',
    delete: 'Sil',
    actions: 'İşlemler',
    profile: 'Profil',
    billing: 'Faturalandırma',
    notifications: 'Bildirimler',
    settings: 'Ayarlar',
    signOut: 'Çıkış yap',
    signIn: 'Giriş yap',
    signUp: 'Kayıt ol',
    all: 'Tümü',
    unread: 'Okunmamış',
    read: 'Okunmuş',
    noContent: 'İçerik bulunamadı',
    learnMore: 'Daha fazla bilgi',
    loadMore: 'Daha fazla yükle',
    language: 'Dil',
    contactSupport: 'Destek ile iletişime geç',
    needHelp: 'Yardıma mı ihtiyacın var?',
    openMenu: 'Menüyü aç',
    markAsRead: 'Okundu olarak işaretle',
    continue: 'Devam et',
    loading: 'Yükleniyor...',
    done: 'Tamam',
    copied: 'Panoya kopyalandı.',
    copyFailed: 'Bu değer kopyalanamadı.',
    copyValue: '{{label}} kopyala',
    sortAscending: 'Artan',
    sortDescending: 'Azalan',
    resetSort: 'Sıralamayı sıfırla',
    hide: 'Gizle'
  },
  errors: {
    offline: {
      title: 'Kısa süreliğine çevrimdışıyız',
      description: 'Hemen geri döneceğiz. Lütfen biraz sonra yeniden deneyin.',
      retry: 'Yeniden dene'
    },
    dashboard: {
      title: 'Bu sayfa yüklenemedi',
      description: 'Verileriniz güvende. Lütfen biraz sonra yeniden deneyin.',
      reference: 'Destek referansı',
      retry: 'Yeniden dene'
    }
  },
  auth: {
    customSignIn: {
      signUp: 'Kaydol',
      google: 'Google ile giri\u015f yap',
      or: 'ya da',
      emailLabel: 'E-postan\u0131z\u0131 girin',
      emailPlaceholder: 'ad@eposta.com',
      continueWithPassword: '\u015eifre ile devam et',
      passwordLabel: '\u015eifre',
      passwordPlaceholder: '\u015eifrenizi girin',
      forgotPassword: '\u015eifremi unuttum',
      continue: 'Devam et',
      signInWithOtp: 'OTP ile giri\u015f yap',
      codeTitle: 'Do\u011frulama kodunu girin',
      codeDescription: '{{email}} adresine g\u00f6nderilen 6 haneli kodu girin.',
      codeLabel: 'E-posta do\u011frulama kodu',
      clientTrustTitle: 'Bu cihaz\u0131 do\u011frulay\u0131n',
      clientTrustDescription:
        'Bu cihaza g\u00fcvenmek i\u00e7in {{email}} adresine g\u00f6nderilen 6 haneli kodu girin.',
      clientTrustCodeLabel: 'Cihaz g\u00fcven do\u011frulama kodu',
      verifyAndSignIn: 'Do\u011frula ve giri\u015f yap',
      tryAnotherMethod: 'Farkl\u0131 bir y\u00f6ntem kullan',
      errors: {
        invalidEmail: 'Ge\u00e7erli bir e-posta adresi girin.',
        invalidCredentials: 'E-posta veya \u015fifre hatal\u0131.',
        invalidCode: 'Do\u011frulama kodu ge\u00e7ersiz veya s\u00fcresi dolmu\u015f.',
        additionalVerification:
          'Giri\u015fi tamamlamak i\u00e7in ek do\u011frulama gerekiyor (Clerk: {{status}}).',
        noClientTrustMethod: 'Desteklenen bir cihaz do\u011frulama y\u00f6ntemi bulunamad\u0131',
        googleAccountNotFound: 'Giri\u015fe devam edilemedi. L\u00fctfen tekrar deneyin.',
        generic: 'Giri\u015fe devam edilemedi. L\u00fctfen tekrar deneyin.'
      }
    },
    customSignUp: {
      google: 'Google ile devam et',
      or: 'ya da',
      emailLabel: 'E-postanızı girin',
      emailPlaceholder: 'ad@eposta.com',
      signUp: 'Kayıt ol',
      codeTitle: 'Doğrulama kodunu girin',
      codeDescription: '{{email}} adresine gönderilen 6 haneli kodu girin.',
      codeLabel: 'E-posta doğrulama kodu',
      verifyAndSignUp: 'Doğrula ve kayıt ol',
      tryAnotherMethod: 'Farklı bir yöntem kullan',
      errors: {
        invalidEmail: 'Geçerli bir e-posta adresi girin.',
        accountExists: 'Kayda devam edilemedi. Lütfen tekrar deneyin.',
        invalidCode: 'Doğrulama kodu geçersiz veya süresi dolmuş.',
        googleAccountExists: 'Kayda devam edilemedi. Lütfen tekrar deneyin.',
        additionalRequirements: 'Kaydı tamamlamak için ek bilgi gerekiyor.',
        generic: 'Kayda devam edilemedi. Lütfen tekrar deneyin.'
      }
    },
    totp: {
      title: 'Giri\u015finizi do\u011frulay\u0131n',
      description:
        'Authenticator uygulaman\u0131zdaki kodu girin veya kurtarma kodlar\u0131n\u0131zdan birini kullan\u0131n.',
      tabs: {
        authenticator: 'Authenticator kodu',
        recovery: 'Kurtarma kodu'
      },
      authenticatorTitle: 'Authenticator uygulaman\u0131z\u0131 kullan\u0131n',
      authenticatorDescription:
        'Hakede hesab\u0131n\u0131z i\u00e7in \u00fcretilen 6 haneli do\u011frulama kodunu girin.',
      codeLabel: 'Authenticator kodu',
      useRecovery: 'Bunun yerine yedek kod kullan',
      useAuthenticator: 'Bunun yerine authenticator kodu kullan',
      verify: 'Kodu do\u011frula',
      recoveryTitle: 'Kurtarma kodu kullan',
      recoveryDescription:
        'Kurtarma kodlar\u0131 tek kullan\u0131ml\u0131kt\u0131r. Kaydetti\u011finiz \u015fekliyle birebir girin.',
      recoveryPlaceholder: 'ornek-kelime-kelime-kelime-kelime-kelime',
      verifyRecovery: 'Kurtarma kodunu kullan',
      success: {
        verified: 'Kod do\u011fruland\u0131. Y\u00f6nlendiriliyorsunuz...'
      },
      errors: {
        rateLimited:
          '\u00c7ok fazla deneme yapt\u0131n\u0131z. L\u00fctfen bekleyip tekrar deneyin.',
        generic: 'Kodunuz do\u011frulanamad\u0131. L\u00fctfen tekrar deneyin.'
      }
    },
    sessionRevoked: {
      title: 'Oturumunuz sonlandırıldı',
      description: 'Bu oturum doğrulanamadı. Güvenli çıkışınız gerçekleştiriliyor.',
      redirecting: 'Giriş sayfasına yönlendiriliyorsunuz...',
      signIn: 'Giriş sayfasına git'
    },
    deviceCheck: {
      failedTitle: 'Cihaz doğrulaması tamamlanamadı',
      failedDescription: 'Panele devam etmek için yeniden deneyin.',
      retry: 'Yeniden dene'
    },
    signInTitle: "Hakede'ye giriş yap",
    signInDescription: "Hakede'ye giriş yap.",
    noAccount: 'Hesabın yok mu?',
    signUpTitle: 'Hakede hesabını oluştur',
    signUpDescription: 'Hakede hesabını oluştur.',
    hasAccount: 'Zaten hesabın var mı?',
    forgotPassword: {
      title: 'Şifrenizi sıfırlayın',
      description: 'Hesabınızla ilişkili e-posta adresini girin.',
      emailLabel: 'E-posta adresi',
      emailPlaceholder: 'ornek@eposta.com',
      continue: 'İleri',
      codeTitle: 'E-postanızı kontrol edin',
      codeDescription: '{{email}} adresiyle bir hesap varsa doğrulama kodu gönderildi.',
      codeLabel: 'Doğrulama kodu',
      codePlaceholder: 'Kodu girin',
      verify: 'Kodu doğrula',
      resend: 'Kodu yeniden gönder',
      resendIn: 'Kodu {{seconds}} sn. sonra yeniden gönder',
      passwordTitle: 'Yeni şifre belirleyin',
      passwordDescription: 'Başka yerde kullanmadığınız güçlü ve benzersiz bir şifre seçin.',
      completeTitle: 'Şifre güncellendi',
      completeDescription:
        'Güvenliğiniz için açık tüm oturumlar kapatıldı. Yeni şifrenizle tekrar giriş yapın.',
      newPasswordLabel: 'Yeni şifre',
      confirmPasswordLabel: 'Yeni şifreyi doğrulayın',
      setPassword: 'Yeni şifreyi kaydet',
      passwordMismatch: 'Şifreler eşleşmiyor.',
      invalidEmail: 'Geçerli bir e-posta adresi girin.',
      genericError: 'Şifre sıfırlama işlemine devam edilemedi. Daha sonra yeniden deneyin.',
      rateLimited: 'Çok fazla istek gönderdiniz. Yeni kod istemeden önce bekleyin.',
      signIn: 'Girişe dön',
      securityNote: 'Güvenliğiniz için şifre değiştiğinde diğer oturumlarınız kapatılır.',
      additionalVerification: 'Ek doğrulama gerekiyor. Devam etmek için giriş yapın.'
    },
    termsPrefix: 'Giriş yaparak',
    termsPrefixContinue: 'Devam ederek',
    terms: 'Şartlar ve Koşullar',
    and: 've',
    privacy: 'Gizlilik Politikası'
  },
  locales: {
    en: 'İngilizce',
    tr: 'Türkçe'
  },
  help: {
    payouts: {
      balance: {
        title: 'Hakediş bakiyesi',
        description: 'Mevcut hakediş döneminizde bir sonraki planlı hakedişle gönderilecek tutar.'
      },
      available: {
        title: 'Kullanılabilir',
        description: 'Bir sonraki hakediş için uygun, kesinleşmiş tutarlar.'
      },
      incoming: { title: 'Bekleyen', description: 'Henüz kesinleşmemiş ancak beklenen tutarlar.' },
      banks: {
        title: 'Bağlı banka hesapları',
        description: 'Hakedişlerinizin gönderileceği bağlı banka hesapları.'
      }
    }
  },
  nav: {
    groups: {
      overview: 'Genel Bakış',
      elements: 'Bileşenler',
      pro: 'Pro',
      account: 'Hesap'
    },
    items: {
      sales: 'Satışlar',
      transactions: 'İşlemler',
      payments: 'Ödemeler',
      subscriptions: 'Abonelikler',
      licenseKeys: 'Lisans Anahtarları',
      discounts: 'İndirimler',
      salesCustomers: 'Müşteriler',
      milestones: 'Kilometre Taşları',
      dashboard: 'Ana Sayfa',
      payouts: 'Hakediş',
      balances: 'Bakiyeler',
      workspaces: 'Çalışma Alanları',
      verification: 'Doğrulama',
      teams: 'Ekipler',
      product: 'Ürün',
      products: 'Ürünler',
      addOns: 'Ek Ürünler',
      collections: 'Koleksiyonlar',
      meters: 'Sayaçlar',
      credits: 'Krediler',
      entitlements: 'Ürün Hakları',
      users: 'Kullanıcılar',
      customers: 'Müşteriler',
      developer: 'Geliştirici',
      apiKeys: 'API Anahtarları',
      webhooks: 'Webhooks',
      forms: 'Formlar',
      basicForm: 'Temel Form',
      multiStepForm: 'Çok Adımlı Form',
      sheetDialog: 'Sheet ve Dialog',
      advancedPatterns: 'Gelişmiş Desenler',
      icons: 'İkonlar',
      exclusive: 'Özel',
      profile: 'Profil',
      notifications: 'Bildirimler',
      billing: 'Faturalandırma',
      login: 'Giriş'
    }
  },
  breadcrumbs: {
    dashboard: 'Ana Sayfa',
    sales: 'Satışlar',
    transactions: 'İşlemler',
    payments: 'Ödemeler',
    subscriptions: 'Abonelikler',
    licenseKeys: 'Lisans Anahtarları',
    discounts: 'İndirimler',
    milestones: 'Kilometre Taşları',
    employee: 'Çalışan',
    product: 'Ürünler',
    addOns: 'Ek Ürünler',
    collections: 'Koleksiyonlar',
    meters: 'Sayaçlar',
    credits: 'Krediler',
    entitlements: 'Ürün Hakları',
    developer: 'Geliştirici',
    apiKeys: 'API Anahtarları',
    webhooks: 'Webhooks',
    overview: 'Genel Bakış',
    verification: 'Doğrulama',
    workspaces: 'Çalışma Alanları',
    team: 'Ekip',
    users: 'Kullanıcılar',
    customers: 'Müşteriler',
    profile: 'Profil',
    notifications: 'Bildirimler',
    billing: 'Faturalandırma',
    forms: 'Formlar',
    basic: 'Temel Form',
    multiStep: 'Çok Adımlı Form',
    advanced: 'Gelişmiş Form Desenleri',
    sheetForm: 'Sheet ve Dialog',
    icons: 'İkonlar',
    exclusive: 'Özel',
    elements: 'Bileşenler'
  },
  userMenu: {
    profile: 'Profil',
    billing: 'Faturalandırma',
    notifications: 'Bildirimler',
    signOut: 'Çıkış yap'
  },
  verificationBanner: {
    title: 'İşlem gerekli:',
    description: 'İşletme doğrulama adımlarını tamamlamalısınız.',
    action: 'Doğrulamaya git'
  },
  settings: {
    title: 'Ayarlar',
    description: 'Hesap, güvenlik ve çalışma alanı tercihlerinizi yönetin.',
    tabs: {
      business: 'İşletme',
      account: 'Hesap',
      subscriptions: 'Abonelikler',
      paymentMethods: 'Ödeme Yöntemleri',
      team: 'Ekip',
      communication: 'İletişim',
      recovery: 'Kurtarma',
      design: 'Tasarım',
      promotions: 'Promosyonlar',
      byop: 'BYOP'
    },
    directory: {
      groups: {
        profile: 'Profiliniz',
        business: 'İşletme Ayarları',
        payments: 'Ödemeler ve Ticaret'
      },
      items: {
        'admin-menu': {
          title: 'Admin',
          description: 'Dahili gezinme ayarlarÄ±nÄ± yÃ¶netin'
        },
        account: {
          title: 'Hesap',
          description: 'Kişisel bilgiler, parola, iki aşamalı doğrulama ve e-posta'
        },
        business: {
          title: 'İşletme',
          description: 'İşletme bilgileri, markalar, saat dilimi ve işletme arşivleme'
        },
        verification: {
          title: 'Doğrulama',
          description: 'Kimlik, banka bilgileri ve doğrulama durumu'
        },
        storefront: {
          title: 'Mağaza Vitrini',
          description: 'Mağaza vitrini tercihleri ve yapılandırması'
        },
        'team-access': {
          title: 'Ekip ve Erişim',
          description: 'Ekip üyelerini, rollerini ve davetleri yönetin'
        },
        communication: {
          title: 'İletişim',
          description: 'Müşteri e-postaları, dahili e-postalar ve bildirimler'
        },
        'tracking-integrations': {
          title: 'Takip Entegrasyonları',
          description: 'Google Analytics, Tag Manager ve Meta Pixel'
        },
        reports: {
          title: 'Raporlar',
          description: 'Ödeme aktarma özetleri, ücretler ve işlem raporları'
        },
        'payment-methods': {
          title: 'Ödeme Yöntemleri',
          description: 'Kabul edilen ödeme yöntemlerini etkinleştirin ve yönetin'
        },
        pricing: {
          title: 'Fiyatlandırma',
          description: 'Uyarlanabilir para birimi, ücretler, cazip fiyatlandırma ve 3D Secure'
        },
        promotions: {
          title: 'Promosyonlar',
          description: 'İndirim kodları, ücret muafiyetleri ve özel fiyatlandırma'
        },
        byop: {
          title: 'BYOP',
          description: 'Kayıtlı satıcı veya kendi ödeme sağlayıcınızı kullanma'
        },
        subscriptions: {
          title: 'Abonelikler',
          description: 'Abonelik kuralları, denemeler ve iptaller'
        },
        'revenue-recovery': {
          title: 'Gelir Kurtarma',
          description: 'Terk edilmiş sepet, ödeme takibi ve tekrar denemeler'
        },
        payouts: {
          title: 'Ödeme Aktarımları',
          description: 'Aktarım tutarı, sıklığı ve ödeme para birimi'
        },
        blocklist: {
          title: 'Engelleme Listesi',
          description: 'Engellenen müşteriler ve ödeme yöntemleri'
        },
        'dispute-resolution': {
          title: 'İtiraz Çözümü',
          description: 'Visa RDR ve chargeback işlemleri'
        },
        'branding-appearance': {
          title: 'Marka ve Görünüm',
          description: 'Ödeme ekranı, mağaza vitrini ve müşteri portalı temaları'
        }
      }
    },
    subscriptions: {
      title: 'Abonelik ayarlar\u0131',
      description:
        'M\u00fc\u015fteri plan de\u011fi\u015fiklikleri ve iptaller dahil abonelik davran\u0131\u015f\u0131n\u0131 y\u00f6netin.',
      items: {
        allowMultipleSubscriptions: {
          title: 'Birden fazla aboneli\u011fe izin ver',
          description:
            'Bir m\u00fc\u015fterinin ayn\u0131 anda birden fazla aktif aboneli\u011fi olabilsin.'
        },
        preventTrialMisuse: {
          title: 'Deneme k\u00f6t\u00fcye kullan\u0131m\u0131n\u0131 engelle',
          description:
            'M\u00fc\u015fterilerin \u00fccretsiz denemeyi birden fazla kez kullanmas\u0131n\u0131 engelleyin.'
        },
        allowSubscriptionUpdates: {
          title: 'Abonelik g\u00fcncellemelerine izin ver',
          description:
            'M\u00fc\u015fterilerin m\u00fc\u015fteri portal\u0131ndan aboneliklerini y\u00fckseltmesine veya d\u00fc\u015f\u00fcrmesine izin verin.'
        },
        collectPlanChangeByPaymentLink: {
          title: 'Plan de\u011fi\u015fikli\u011fi \u00f6demelerini \u00f6deme linkiyle al',
          description:
            'Kay\u0131tl\u0131 \u00f6deme y\u00f6ntemini tahsil etmek yerine, y\u00fckseltme i\u00e7in m\u00fc\u015fteriyi \u00f6deme sayfas\u0131na g\u00f6nderin.'
        },
        allowImmediateCancellation: {
          title: 'An\u0131nda iptale izin ver',
          description:
            'M\u00fc\u015fterilerin aboneli\u011fini an\u0131nda sonland\u0131rmas\u0131na ve eri\u015fimini kaybetmesine izin verin.'
        },
        allowCancellationAtNextBillingDate: {
          title: 'Sonraki faturalama tarihinde iptale izin ver',
          description:
            'M\u00fc\u015fterilerin \u00f6demesini yapt\u0131klar\u0131 d\u00f6nemin sonunda iptal etmesine izin verin.'
        },
        allowSubscriptionPause: {
          title: 'Abonelik duraklatmaya izin ver',
          description:
            'M\u00fc\u015fterilerin m\u00fc\u015fteri portal\u0131ndan aboneli\u011fini duraklatmas\u0131na ve devam ettirmesine izin verin.'
        },
        billUsageAtPause: {
          title: 'Duraklatmada kullan\u0131m\u0131 faturaland\u0131r',
          description:
            'Kullan\u0131ma dayal\u0131 aboneli\u011fin duraklat\u0131ld\u0131\u011f\u0131 andaki bor\u00e7lu kullan\u0131m\u0131 faturaland\u0131r\u0131n.'
        },
        subscriptionGracePeriod: {
          title: 'Abonelik ek s\u00fcresi',
          description:
            'Bir \u00f6deme ka\u00e7\u0131r\u0131ld\u0131ktan sonra abonelik avantajlar\u0131n\u0131 k\u0131sa s\u00fcre daha etkin tutun.'
        }
      }
    },
    communication: {
      title: 'İletişim ayarları',
      description: 'Müşteri e-postalarını ve alıcı bildirim tercihlerini yönetin.',
      saved: 'Bildirim tercihleri kaydedildi.',
      saveFailed: 'Bildirim tercihleri kaydedilemedi.',
      invalidEmail: 'Geçerli bir e-posta adresi girin.',
      duplicateEmail: 'Bu e-posta adresi zaten ekli.',
      emailPlaceholder: 'ornek@eposta.com',
      addEmail: 'E-posta ekle',
      removeEmail: 'E-postayı kaldır',
      enableAll: 'Tümünü etkinleştir',
      disableAll: 'Tümünü devre dışı bırak',
      customerEmails: {
        title: 'Müşteri e-postaları',
        description: 'Hangi e-postaların müşterilerinize gönderileceğini yapılandırın.'
      },
      yourEmails: {
        title: 'E-postalarınız',
        description: 'Her alıcı e-postası için bildirimleri ayrı yapılandırın.'
      },
      customerEvents: {
        paymentSucceeded: {
          title: 'Ödeme başarılı',
          description: 'Ödeme başarılı olduğunda müşterilere e-posta gönderin.'
        },
        subscriptionPlanChanged: {
          title: 'Abonelik planı değişti',
          description: 'Müşterinin abonelik planı değiştiğinde e-posta gönderin.'
        },
        licenseKeyCreated: {
          title: 'Lisans anahtarı oluşturuldu',
          description: 'Bir müşteri için lisans anahtarı oluşturulduğunda e-posta gönderin.'
        },
        refundSuccessful: {
          title: 'İade başarılı',
          description: 'Müşterinin iadesi başarıyla işlendiğinde e-posta gönderin.'
        },
        subscriptionTrialEnding: {
          title: 'Abonelik denemesi bitiyor',
          description: 'Müşterinin abonelik denemesi bitmek üzereyken e-posta gönderin.'
        },
        subscriptionCancelled: {
          title: 'Abonelik iptal edildi',
          description: 'Abonelik hemen iptal edildiğinde müşterilere e-posta gönderin.'
        },
        subscriptionSetToCancel: {
          title: 'Abonelik iptal için ayarlandı',
          description:
            'Aboneliğin sonraki faturalama tarihinde iptal edilmesi planlandığında e-posta gönderin.'
        },
        upcomingRenewalReminder: {
          title: 'Yaklaşan yenileme hatırlatması',
          description: 'Abonelik yenilenmeden önce müşterilere hatırlatma e-postası gönderin.'
        },
        paymentFailed: {
          title: 'Ödeme başarısız',
          description: 'Ödeme başarısız olduğunda müşterilere e-posta gönderin.'
        },
        subscriptionRenewalFailed: {
          title: 'Abonelik yenilemesi başarısız',
          description: 'Abonelik yenileme ödemesi başarısız olduğunda müşterilere e-posta gönderin.'
        }
      },
      recipientGroups: {
        payments: { title: 'Ödemeler' },
        payouts: { title: 'Ödeme aktarımları' },
        refunds: { title: 'İadeler' },
        subscriptions: { title: 'Abonelikler' },
        disputes: { title: 'İtirazlar' }
      },
      recipientEvents: {
        paymentFailed: {
          title: 'Ödeme başarısız',
          description: 'Bir ödeme denemesi başarısız olduğunda bildirir.'
        },
        paymentReceived: {
          title: 'Ödeme alındı',
          description: 'Bir ödeme başarıyla işlendiğinde bildirir.'
        },
        payoutFailed: {
          title: 'Ödeme aktarımı başarısız',
          description: 'Bir ödeme aktarımı denemesi başarısız olduğunda bildirir.'
        },
        payoutInProgress: {
          title: 'Ödeme aktarımı işleniyor',
          description: 'Bir ödeme aktarımı işlenirken bildirir.'
        },
        payoutInitiated: {
          title: 'Ödeme aktarımı başlatıldı',
          description: 'Banka hesabınıza ödeme aktarımı başlatıldığında bildirir.'
        },
        payoutOnHold: {
          title: 'Ödeme aktarımı beklemede',
          description: 'Bir ödeme aktarımı duraklatıldığında veya incelemedeyken bildirir.'
        },
        payoutProcessed: {
          title: 'Ödeme aktarımı tamamlandı',
          description: 'Bir ödeme aktarımı başarıyla tamamlandığında bildirir.'
        },
        refundCompleted: {
          title: 'İade tamamlandı',
          description: 'Bir iade tamamlandığında bildirir.'
        },
        refundFailed: {
          title: 'İade başarısız',
          description: 'Bir iade başarısız olduğunda bildirir.'
        },
        subscriptionStarted: {
          title: 'Abonelik başladı',
          description: 'Bir abonelik başlatıldığında bildirir.'
        },
        disputeCreated: {
          title: 'İtiraz oluşturuldu',
          description: 'Bir itiraz açıldığında bildirir.'
        },
        disputeChallenged: {
          title: 'İtiraza itiraz edildi',
          description: 'Bir itiraza karşı çıkıldığında bildirir.'
        },
        disputeWon: {
          title: 'İtiraz kazanıldı',
          description: 'Bir itiraz kazanıldığında bildirir.'
        },
        disputeLost: {
          title: 'İtiraz kaybedildi',
          description: 'Bir itiraz kaybedildiğinde bildirir.'
        }
      }
    },
    recovery: {
      title: 'Kurtarma ayarlar\u0131',
      description:
        'Yar\u0131m kalan sat\u0131n alma ve ba\u015far\u0131s\u0131z \u00f6deme ak\u0131\u015flar\u0131yla geliri geri kazan\u0131n.',
      draft: 'Taslak',
      savedState: '\u0130\u015fletme baz\u0131nda kaydedildi',
      saved: 'Kurtarma ayarlar\u0131 kaydedildi.',
      saveFailed: 'Kurtarma ayarlar\u0131 kaydedilemedi.',
      abandonedCart: {
        title: 'Terk edilen sepet kurtarma',
        description:
          'Sat\u0131n alma i\u015flemini tamamlamayan m\u00fc\u015fterilere hat\u0131rlatma e-postalar\u0131 g\u00f6nderin.'
      },
      dunning: {
        title: 'Dunning',
        description:
          'Ba\u015far\u0131s\u0131z yenileme \u00f6demelerinden sonra aboneli\u011fi kurtarmak i\u00e7in e-posta serileri g\u00f6nderin.'
      },
      paymentRetries: {
        title: '\u00d6deme tekrar denemeleri',
        description:
          'Ba\u015far\u0131s\u0131z abonelik yenileme \u00f6demelerini otomatik olarak yeniden deneyin.',
        windowDays: 'Kurtarma penceresi (g\u00fcn)'
      },
      discount: {
        title: 'M\u00fc\u015fterilere indirim kodu verin',
        description:
          'Kupon olu\u015fturma altyap\u0131s\u0131 ba\u011fland\u0131\u011f\u0131nda kullan\u0131lacak taslak ayar.',
        percentage: '\u0130ndirim oran\u0131 (%)',
        validDays: 'Ge\u00e7erlilik s\u00fcresi (g\u00fcn)'
      },
      save: 'Kaydet',
      groups: {
        paymentFailed:
          '\u00d6deme ba\u015far\u0131s\u0131z oldu\u011funda g\u00f6nderilen e-postalar',
        checkoutIncomplete:
          '\u00d6deme ad\u0131m\u0131 tamamlanmad\u0131\u011f\u0131nda g\u00f6nderilen e-postalar',
        subscriptionOnHold: 'Abonelik beklemedeyken g\u00f6nderilen e-postalar',
        subscriptionCancelled: 'Abonelik iptal edildi\u011finde g\u00f6nderilen e-postalar'
      },
      sentAfterHours: '{{count}} saat sonra g\u00f6nderilir',
      sentAfterDays: '{{count}} g\u00fcn sonra g\u00f6nderilir',
      editEmail: 'E-postay\u0131 d\u00fczenle',
      editEmailDescription:
        'Bu kurtarma e-postas\u0131n\u0131n g\u00f6nderim zaman\u0131n\u0131 ve i\u00e7eri\u011fini d\u00fczenleyin.',
      enableEmail: 'Bu e-postay\u0131 etkinle\u015ftir',
      sendAfterDays: 'G\u00f6nderim gecikmesi (g\u00fcn)',
      sendAfterHours: 'G\u00f6nderim gecikmesi (saat)',
      replyTo: 'Yan\u0131t e-posta adresi',
      replyToPlaceholder: 'destek@ornek.com',
      subject: 'Konu sat\u0131r\u0131',
      body: 'E-posta g\u00f6vdesi',
      saveEmail: 'E-postay\u0131 kaydet'
    },
    paymentMethods: {
      title: '\u00d6deme y\u00f6ntemleri ayarlar\u0131',
      description:
        '\u00d6deme y\u00f6ntemlerini etkinle\u015ftirin veya devre d\u0131\u015f\u0131 b\u0131rak\u0131n; \u00f6deme ekran\u0131nda desteklenen se\u00e7enekleri filtreleyin.',
      search: '\u00d6deme y\u00f6ntemlerinde ara...',
      filters: 'Filtreler',
      method: '\u00d6deme y\u00f6ntemi',
      status: 'Durum',
      type: 'T\u00fcr',
      popularIn: 'Yayg\u0131n oldu\u011fu yerler',
      enabled: 'Etkin',
      disabled: 'Devre d\u0131\u015f\u0131',
      unavailable: 'Kullan\u0131m d\u0131\u015f\u0131',
      enabledOnly: 'Yaln\u0131zca etkin olanlar',
      empty: 'Bu filtrelerle e\u015fle\u015fen \u00f6deme y\u00f6ntemi yok.',
      toggle: '{method} y\u00f6ntemini de\u011fi\u015ftir',
      types: {
        card: 'Kart',
        wallet: 'C\u00fczdan',
        bankTransfer: 'Banka havalesi',
        bankDebit: 'Banka bor\u00e7land\u0131rmas\u0131',
        bnpl: 'Sonra \u00f6de',
        crypto: 'Kripto'
      },
      regions: {
        global: 'K\u00fcresel',
        us: 'ABD',
        uk: 'Birle\u015fik Krall\u0131k',
        eu: 'AB',
        au: 'Avustralya',
        nz: 'Yeni Zelanda',
        ca: 'Kanada',
        jp: 'Japonya',
        belgium: 'Bel\u00e7ika',
        germany: 'Almanya',
        austria: 'Avusturya',
        sweden: '\u0130sve\u00e7',
        poland: 'Polonya',
        netherlands: 'Hollanda',
        southKorea: 'G\u00fcney Kore',
        portugal: 'Portekiz',
        brazil: 'Brezilya',
        italy: '\u0130talya',
        india: 'Hindistan',
        china: '\u00c7in'
      }
    },
    account: {
      title: 'Hesap ayarları',
      description: 'Profil bilgilerinizi güncelleyin ve hesap güvenliğinizi güçlendirin.'
    },
    business: {
      title: '\u0130\u015fletme ayarlar\u0131',
      description:
        '\u00d6deme davran\u0131\u015f\u0131n\u0131, fiyatland\u0131rmay\u0131, takip kimliklerini ve m\u00fc\u015fteri portal\u0131 tercihlerini y\u00f6netin.',
      payment: '\u00d6deme ve fiyatland\u0131rma',
      tracking: 'Analitik ve takip',
      localization: 'Zaman yerelle\u015ftirme',
      adaptiveCurrency: 'Uyarlanabilir para birimi',
      adaptiveCurrencyDescription:
        'Her m\u00fc\u015fterinin b\u00f6lgesine g\u00f6re \u00f6deme ekran\u0131nda yerel fiyatlar g\u00f6sterin.',
      adaptiveCurrencyFeesInclusive: 'Uyarlanabilir para birimi \u00fccretleri dahil',
      adaptiveCurrencyFeesInclusiveDescription:
        'D\u00f6n\u00fc\u015f\u00fcm \u00fccretini m\u00fc\u015fteri toplam\u0131na eklemek yerine siz kar\u015f\u0131lay\u0131n.',
      purchasingPowerParity: 'Sat\u0131n alma g\u00fcc\u00fc paritesi',
      pppCountries: '\u00dclkeler: {{count}}',
      pppEdit: 'D\u00fczenle',
      pppDescription:
        'Bu y\u00fczdeler i\u015fletme genelinde uygulan\u0131r. Sat\u0131n Alma G\u00fcc\u00fc Paritesi a\u00e7\u0131k olan her \u00fcr\u00fcnde kullan\u0131l\u0131r.',
      purchasingPowerParityDescription:
        '\u00dclkeye g\u00f6re yerel al\u0131m g\u00fcc\u00fcne uygun fiyatland\u0131rma yap\u0131n.',
      charmPricing: 'Cazip fiyatland\u0131rma',
      charmPricingDescription:
        'Fiyatlar\u0131 daha temiz ve etkileyici say\u0131lara yuvarlay\u0131n.',
      threeDSecure: '3D Secure',
      threeDSecureDescription:
        'Her kart i\u015fleminde banka taraf\u0131 do\u011frulamas\u0131 isteyin.',
      visaRapidDispute: 'Visa h\u0131zl\u0131 itiraz \u00e7\u00f6z\u00fcm\u00fc',
      visaRapidDisputeDescription:
        'Uygun Visa itirazlar\u0131n\u0131 chargeback olmadan otomatik iade edin.',
      visaThreshold: '\u0130tiraz e\u015fi\u011fi (USD)',
      googleAnalytics: 'Google Analytics',
      googleAnalyticsDescription:
        '\u00d6deme ekran\u0131nda oturumlar\u0131, d\u00f6n\u00fc\u015f\u00fcmleri ve huni performans\u0131n\u0131 takip edin.',
      googleTagManager: 'Google Tag Manager',
      googleTagManagerDescription:
        'Analitik ve pazarlama etiketlerini yeniden yay\u0131n yapmadan y\u00f6netin.',
      metaPixel: 'Meta Pixel',
      metaPixelDescription:
        "Gelir atf\u0131 ve hedef kitleler i\u00e7in Meta'ya \u00f6deme olaylar\u0131 g\u00f6nderin.",
      customerPortalReturnUrl: "M\u00fc\u015fteri portal\u0131 d\u00f6n\u00fc\u015f URL'si",
      customerPortalReturnUrlDescription:
        'M\u00fc\u015fterilerin portal\u0131 terk ettikten sonra gidece\u011fi adres.',
      timezone: 'Saat dilimi',
      timezoneDescription:
        '\u0130\u015fletme panelindeki tarih ve saatler i\u00e7in kullan\u0131l\u0131r.',
      save: 'Kaydet',
      edit: 'D\u00fczenle',
      saved: '\u0130\u015fletme ayar\u0131 kaydedildi.',
      saveFailed: '\u0130\u015fletme ayar\u0131 kaydedilemedi.',
      noPermission:
        'Bu ayarlar\u0131 yaln\u0131zca i\u015fletme y\u00f6neticileri de\u011fi\u015ftirebilir.',
      info: '\u0130\u015fletme bilgileri',
      infoDescription:
        '\u0130\u015fletme kimli\u011finiz ve \u00f6deme ayarlar\u0131n\u0131z burada y\u00f6netilir.',
      businessId: '\u0130\u015fletme kimli\u011fi',
      brands: 'Markalar',
      brandsDescription:
        'Markalar bu i\u015fletmenin onayl\u0131 uyumluluk ve \u00f6deme profilini payla\u015f\u0131r.',
      primaryBrand: 'Birincil marka',
      secondaryBrands: '\u0130kincil markalar',
      noSecondaryBrands: 'Hen\u00fcz ikincil marka yok.',
      addBusinessOrBrand: '\u0130\u015fletme veya marka ekle',
      addBrand: 'Yeni marka ekle',
      addBrandDescription:
        'Onayl\u0131 i\u015fletme alt\u0131nda ayr\u0131 bir m\u00fc\u015fteri kimli\u011fi olu\u015fturun.',
      addBusiness: 'Yeni i\u015fletme ekle',
      addBusinessDescription:
        'Kendi uyumluluk ve \u00f6deme profilini ta\u015f\u0131yan ba\u011f\u0131ms\u0131z i\u015fletme olu\u015fturun.',
      brandDetails: 'Yeni marka bilgilerini girin',
      businessDetails: 'Yeni i\u015fletme bilgilerini girin',
      brandName: 'Marka ad\u0131',
      businessName: '\u0130\u015fletme ad\u0131',
      supportEmail: 'Destek e-postas\u0131',
      brandDescription: 'Marka a\u00e7\u0131klamas\u0131',
      brandLogo: 'Marka logosu',
      selectLogo: 'Logo seç',
      logoHint: 'PNG, JPEG veya WebP. En fazla 5 MB.',
      brandRequiresApproval:
        'Markalar yaln\u0131zca onaylanm\u0131\u015f bir i\u015fletmeye eklenebilir.',
      created: 'Ba\u015far\u0131yla olu\u015fturuldu.',
      updated: 'Marka ba\u015far\u0131yla g\u00fcncellendi.',
      editPrimaryBrand: 'Birincil markay\u0131 d\u00fczenle',
      editBrand: 'Marka bilgilerini d\u00fczenle',
      primaryBrandNote: 'Bu marka i\u015fletme bilgilerinizden otomatik olu\u015fturulur.',
      brandId: 'Marka kimli\u011fi',
      archiveBrand: 'Markay\u0131 ar\u015fivle',
      archiveBrandTitle: '{{name}} markas\u0131n\u0131 ar\u015fivlemek istiyor musunuz?',
      archiveBrandDescription:
        'Ar\u015fivlemeden \u00f6nce bu markan\u0131n \u00fcr\u00fcnlerini, aktif aboneliklerini ve tahsilatlar\u0131n\u0131 nereye ta\u015f\u0131yaca\u011f\u0131n\u0131z\u0131 se\u00e7in.',
      moveProductsTo: '\u00dcr\u00fcnleri ta\u015f\u0131',
      selectBrand: 'Bir marka se\u00e7in',
      moveAndArchive: 'Ta\u015f\u0131 ve ar\u015fivle',
      brandArchived: 'Marka ba\u015far\u0131yla ar\u015fivlendi.',
      archive: {
        title: 'Tehlikeli b\u00f6lge',
        description: 'Buradaki i\u015flemler geri al\u0131namaz. Dikkatli ilerleyin.',
        archiveBusiness: '\u0130\u015fletmeyi ar\u015fivle',
        archiveDescription:
          '\u0130\u015fletmeyi panelinizden gizler ve \u00f6deme i\u015flemlerini durdurur. Verilerine art\u0131k eri\u015femezsiniz.',
        conditionsNote:
          'T\u00fcm ko\u015fullar kar\u015f\u0131lan\u0131yor. Canl\u0131 veritaban\u0131 kontrolleri production \u00f6ncesinde ba\u011flanacak.',
        conditionsMet: 'T\u00fcm ko\u015fullar kar\u015fland\u0131',
        conditionsNotMet: 'Baz\u0131 ko\u015fullar kar\u015flanmad\u0131',
        seeDetails: 'Ko\u015fullar\u0131 g\u00f6r',
        hideDetails: 'Ko\u015fullar\u0131 gizle',
        confirmTitle: '{{name}} i\u015fletmesini ar\u015fivlemek istiyor musunuz?',
        confirmDescription:
          'Ar\u015fivleme, i\u015fletmenin yeni \u00f6deme kabul etmesini durdurur, aktif panelinizden kald\u0131r\u0131r ve i\u015flem ge\u00e7mi\u015fi ile kay\u0131tlar\u0131na eri\u015fimi keser.',
        irreversible: '\u0130\u015fletme ar\u015fivlendikten sonra geri y\u00fcklenemez.',
        continue: 'Devam et',
        otpTitle: 'E-posta ile do\u011frulay\u0131n',
        otpDescription:
          '{{email}} adresine g\u00f6nderilen alt\u0131 haneli kodu girin. Kod 10 dakika ge\u00e7erlidir.',
        otpInputLabel: '\u0130\u015fletme ar\u015fivleme do\u011frulama kodu',
        otpSent: 'Do\u011frulama kodu g\u00f6nderildi.',
        confirmArchive: '\u0130\u015fletmeyi ar\u015fivle',
        otpInvalid: 'Do\u011frulama kodu ge\u00e7ersiz.',
        otpExpired: 'Do\u011frulama kodunun s\u00fcresi doldu. Yeni kod isteyin.',
        otpTooManyAttempts:
          'Fazla say\u0131da hatal\u0131 deneme yap\u0131ld\u0131. Yeni kod isteyin.',
        otpRateLimited: 'Yeni kod istemeden \u00f6nce bir dakika bekleyin.',
        otpMailNotConfigured:
          'E-posta g\u00f6nderimi hen\u00fcz yap\u0131land\u0131r\u0131lmad\u0131.',
        otpMailFailed: 'Do\u011frulama e-postas\u0131 g\u00f6nderilemedi. Yeniden deneyin.',
        otpEmailUnavailable: 'Hesab\u0131n\u0131zda birincil e-posta adresi yok.',
        archived: '\u0130\u015fletme ba\u015far\u0131yla ar\u015fivlendi.',
        lastBusiness: 'Hesab\u0131n\u0131zdaki son i\u015fletme ar\u015fivlenemez.',
        activeBrands:
          'Bu i\u015fletmeyi ar\u015fivlemeden \u00f6nce t\u00fcm ikincil markalar\u0131 ar\u015fivleyin veya ta\u015f\u0131y\u0131n.',
        conditions: {
          noRecentPayments: 'Son 180 g\u00fcnde \u00f6deme yok',
          zeroWalletBalances: 'T\u00fcm c\u00fczdan bakiyeleri s\u0131f\u0131r',
          noPayoutsInProgress: 'Devam eden \u00f6deme aktar\u0131m\u0131 yok',
          noOpenDisputes: 'A\u00e7\u0131k itiraz yok',
          noPendingRefunds: 'Bekleyen iade yok',
          noLiveSubscriptions: 'Aktif abonelik yok',
          zeroCustomerBalances: 'T\u00fcm m\u00fc\u015fteri bakiyeleri s\u0131f\u0131r',
          noSecondaryBrands: 'Aktif ikincil marka yok'
        }
      },
      ppp: {
        title: '\u00dclke fiyatlar\u0131',
        description:
          'Her \u00fclkede uygulanacak y\u00fczdeyi ayarlay\u0131n. Bu fiyatlar Sat\u0131n alma g\u00fcc\u00fc paritesi etkin \u00fcr\u00fcnlere uygulan\u0131r.',
        search: '\u00dclke veya kod ara',
        country: '\u00dclke',
        percentage: 'Y\u00fczdeniz',
        price: 'Fiyat\u0131n\u0131z',
        examplePrice: '\u00d6rnek \u00fcr\u00fcn fiyat\u0131',
        save: 'De\u011fi\u015fiklikleri kaydet',
        reset: 'T\u00fcm\u00fcn\u00fc s\u0131f\u0131rla',
        empty: '\u00dclke bulunamad\u0131.',
        configured: '{{count}} \u00fclke i\u00e7in fiyat ayar\u0131'
      },
      charm: {
        title: 'Cazip fiyatland\u0131rmay\u0131 ayarla',
        description:
          '\u00d6deme ekran\u0131nda her fiyat aral\u0131\u011f\u0131n\u0131n nas\u0131l yuvarlanaca\u011f\u0131n\u0131 se\u00e7in.',
        roundingType: 'Yuvarlama t\u00fcr\u00fc',
        nearest: 'En yak\u0131n',
        floor: 'A\u015fa\u011f\u0131',
        ceiling: 'Yukar\u0131',
        whole: 'Tam say\u0131',
        range: 'Aral\u0131k',
        roundingStep: 'Yuvarlama ad\u0131m\u0131',
        roundingStepLimit:
          'Bu aral\u0131k i\u00e7in {{max}} veya daha d\u00fc\u015f\u00fck bir yuvarlama ad\u0131m\u0131 kullan\u0131n.',
        roundingStepMinimum: 'En az 1 yuvarlama ad\u0131m\u0131 kullan\u0131n.',
        preview: 'Dene',
        previewAmount: '\u00d6rnek tutar',
        save: 'De\u011fi\u015fiklikleri kaydet'
      }
    },
    personal: {
      title: 'Kişisel bilgiler',
      description: 'Profil ve iletişim bilgilerinizi yönetin.',
      edit: 'Kişisel bilgileri düzenle',
      unnamed: 'Adsız hesap',
      accountHolder: 'Sahip',
      email: 'E-posta',
      phone: 'Telefon',
      firstName: 'Ad',
      lastName: 'Soyad',
      editTitle: 'Kişisel bilgileri düzenle',
      profileImage: 'Profil görseli',
      currentImage: 'Mevcut görsel',
      save: 'Değişiklikleri kaydet',
      saving: 'Değişiklikler kaydediliyor...',
      updated: 'Kişisel bilgiler güncellendi.',
      invalidPhone: 'Geçerli bir uluslararası telefon numarası girin.',
      invalidImage: 'En fazla 2 MB boyutunda JPEG, PNG veya WebP görseli kullanın.',
      errors: {
        UNAUTHORIZED: 'Oturumunuz sona erdi. Yeniden giriş yapın.',
        INVALID_DETAILS: 'Ad ve soyad alanlarını kontrol edin.',
        INVALID_PHONE: 'Geçerli bir uluslararası telefon numarası girin.',
        INVALID_IMAGE: 'En fazla 2 MB boyutunda JPEG, PNG veya WebP görseli kullanın.',
        UNKNOWN: 'Kişisel bilgiler güncellenemedi.'
      }
    },
    security: {
      title: 'Güvenlik',
      description: 'Şifrenizi ve hesap kimlik doğrulamanızı yönetin.',
      password: 'Şifre',
      passwordDescription: 'Güçlü ve benzersiz bir şifreyle hesabınızı koruyun.',
      twoFactor: 'İki aşamalı doğrulama',
      twoFactorDescription: 'Hesabınıza ek bir koruma katmanı ekleyin.',
      active: 'Aktif',
      inactive: 'Pasif',
      totp: {
        enable: 'Etkinle\u015ftir',
        disable: 'Devre d\u0131\u015f\u0131 b\u0131rak',
        setupTitle: 'Authenticator uygulamas\u0131n\u0131 etkinle\u015ftir',
        setupDescription:
          'Hesab\u0131n\u0131z\u0131 3 kolay ad\u0131mda daha g\u00fcvenli hale getirin.',
        downloadTitle: 'Bir authenticator uygulamas\u0131 indirin',
        downloadDescription:
          'Telefonunuza Google Authenticator veya Authy uygulamas\u0131n\u0131 y\u00fckleyin.',
        scanTitle: 'QR kodu taray\u0131n veya anahtar\u0131 girin',
        scanDescription:
          'Uygulamay\u0131 a\u00e7\u0131p a\u015fa\u011f\u0131daki QR kodu taray\u0131n veya anahtar\u0131 elle girin.',
        qrAlt: 'Authenticator uygulamas\u0131 QR kodu',
        qrGenerating: 'QR kodu olu\u015fturuluyor...',
        secretGenerating: 'Kurulum anahtar\u0131 haz\u0131rlan\u0131yor...',
        copySecret: 'Kurulum anahtar\u0131n\u0131 kopyala',
        secretCopied: 'Kurulum anahtar\u0131 kopyaland\u0131.',
        manualKeyHint:
          'Elle giri\u015f anahtar\u0131. QR kodu tarayam\u0131yorsan\u0131z yaln\u0131zca bunu kullan\u0131n.',
        verifyTitle: 'Kodunuzla giri\u015f yap\u0131n',
        verifyDescription:
          'Uygulaman\u0131z\u0131n \u00fcretti\u011fi 6 haneli do\u011frulama kodunu girin.',
        verifyInputLabel: 'Authenticator do\u011frulama kodu',
        verifyAction: 'Kodu do\u011frula',
        enabledToast: 'Authenticator uygulamas\u0131 etkinle\u015ftirildi.',
        disabledToast: '\u0130ki a\u015famal\u0131 do\u011frulama kapat\u0131ld\u0131.',
        recoveryTitle: 'Authenticator uygulamas\u0131 etkinle\u015ftirildi',
        recoveryDescription:
          'Kurtarma kodlar\u0131n\u0131z\u0131 \u015fimdi kaydedin. Daha sonra tekrar g\u00f6sterilmeyecekler.',
        recoveryCodesTitle: 'Kurtarma kodlar\u0131',
        recoveryCodesDescription:
          'Bu kodlar\u0131 g\u00fcvenli bir yerde saklay\u0131n. Authenticator uygulaman\u0131za eri\u015fimi kaybederseniz birini kullan\u0131n.',
        downloadCodes: '.txt indir',
        copyCodes: 'Kopyala',
        codesCopied: 'Kurtarma kodlar\u0131 kopyaland\u0131.',
        disabledNoticeTitle: '\u0130ki a\u015famal\u0131 do\u011frulama kapat\u0131ld\u0131',
        disabledNoticeBody:
          'Authenticator uygulamas\u0131 korumas\u0131 hesap ayarlar\u0131n\u0131zdan kald\u0131r\u0131ld\u0131.',
        disableConfirmTitle:
          '\u0130ki a\u015famal\u0131 do\u011frulama kapat\u0131ls\u0131n m\u0131?',
        disableConfirmDescription:
          'Bu i\u015flem authenticator uygulaman\u0131z\u0131 ve kullan\u0131lmam\u0131\u015f t\u00fcm kurtarma kodlar\u0131n\u0131 kald\u0131r\u0131r.',
        savedPromptTitle: 'Kurtarma kodlar\u0131n\u0131z\u0131 kaydettiniz mi?',
        savedPromptDescription:
          'Bu kodlar\u0131 g\u00fcvenli bir yerde saklay\u0131n. G\u00f6sterilecekleri tek zaman budur.',
        savedPromptConfirm: 'Evet, kaydettim',
        goBack: 'Geri d\u00f6n',
        errors: {
          generic: 'Bu i\u015flem tamamlanamad\u0131. L\u00fctfen tekrar deneyin.',
          invalidCode: 'Do\u011frulama kodu ge\u00e7ersiz veya s\u00fcresi dolmu\u015f.',
          rateLimited:
            '\u00c7ok fazla deneme yapt\u0131n\u0131z. L\u00fctfen bekleyip tekrar deneyin.',
          disableFailed: '\u0130ki a\u015famal\u0131 do\u011frulama kapat\u0131lamad\u0131.',
          copyFailed: 'Bu de\u011fer kopyalanamad\u0131.'
        }
      },
      manage: 'Yönet'
    },
    emailChange: {
      title: 'E-posta değiştir',
      description:
        'Giriş e-postanızı değiştirmek hesap erişiminizi günceller. Mevcut ve yeni e-posta için doğrulama gerekir.',
      action: 'E-posta değiştir',

      newEmailLabel: 'Yeni e-posta adresi',
      verifyCurrentTitle: 'Mevcut e-postanızı doğrulayın',
      verifyNewTitle: 'Yeni e-postanızı doğrulayın',
      codeDescription: '{{email}} adresine gönderilen altı haneli kodu girin.',
      codeLabel: 'E-posta doğrulama kodu',
      continue: 'Devam et',
      verify: 'E-postayı doğrula',
      cancel: 'İptal',
      invalidEmail: 'Mevcut adresinizden farklı bir e-posta girin.',
      invalidCode: 'Doğrulama kodu geçersiz veya süresi dolmuş.',
      failed: 'E-posta değiştirilemedi. Lütfen tekrar deneyin.',
      success: 'E-posta adresiniz değiştirildi.'
    },
    noPhone: 'Telefon numarası eklenmemiş',
    copied: 'Panoya kopyalandı.',
    copyFailed: 'Bu değer kopyalanamadı.',
    copyValue: '{{label}} kopyala',
    comingSoon: 'Bu ayar yakında kullanıma açılacak.'
  },
  kbar: {
    goTo: '{{title}} sayfasına git',
    sectionNavigation: 'Gezinme',
    navigate: 'gezin',
    open: 'aç',
    close: 'kapat'
  },
  pages: {
    addOns: {
      title: 'Ek Ürünler',
      description: 'Kataloğunuzdaki ek ürünleri yönetin.',
      editColumns: 'Sütunları Düzenle',
      toggleColumns: 'Sütunları Göster/Gizle',
      addAddOn: 'Ek Ürün Ekle',
      name: 'Ad',
      id: 'Ek Ürün ID',
      createdOn: 'Oluşturulma Tarihi',
      price: 'Fiyat',
      taxCategory: 'Vergi Kategorisi',
      actions: 'İşlemler',
      empty: 'Kataloğunuza bir ek ürün ekleyin',
      loadError: 'Ek ürünler yüklenemedi.',
      rows: '{{count}} ek ürün',
      rowsPerPage: 'Sayfa başına satır',
      page: 'Sayfa',
      selected: '{{count}} seçili',
      allAddOns: 'Tüm Ek Ürünler',
      activeAddOns: 'Aktif Ek Ürünler',
      linkedToProducts: 'Bağlantılı Ürünler',
      viewing: 'Görüntüleniyor ({{from}} - {{to}})',
      previousPage: 'Önceki sayfa',
      nextPage: 'Sonraki sayfa',
      edit: 'Düzenle',
      duplicate: 'Kopyala',
      copyAddonId: "Ek Ürün ID'sini kopyala",
      copyToLive: 'Canlı moda kopyala',
      duplicateError: 'Ek ürün kopyalanamadı.',
      updateSuccess: 'Ek ürün başarıyla güncellendi.'
    },
    discounts: {
      title: 'İndirimler',
      description: 'İndirim kodları oluşturun ve yönetin.',
      active: 'Aktif İndirimler',
      expired: 'Süresi Dolmuş İndirimler',
      redeemed: 'Kullanılan İndirim Kodları',
      editColumns: 'Sütunları Düzenle',
      discountCodeId: 'İndirim Kodu Kimliği',
      filters: 'Filtreler',
      status: 'Durum',
      allStatuses: 'Tüm durumlar',
      clearFilters: 'Filtreleri temizle',
      newCode: 'Yeni İndirim Kodu',
      name: 'İndirim Adı',
      code: 'İndirim Kodu',
      value: 'İndirim Değeri',
      uses: 'Kullanım',
      subscriptionCycles: 'Abonelik Döngüleri',
      expiresAt: 'Son Kullanma',
      actions: 'İşlemler',
      noResults: 'İndirim kodu bulunamadı.',
      activeStatus: 'Aktif',
      expiredStatus: 'Süresi dolmuş',
      percentage: 'Yüzde',
      flat: 'Tutar',
      notAvailable: 'Yok',
      rowsPerPage: 'Sayfa başına satır',
      viewing: 'Görüntüleniyor',
      of: '/',
      editAria: 'İndirimi düzenle',
      showCodeId: 'İndirim Kodu Kimliğini göster',
      createTitle: 'Yeni İndirim Kodu',
      createDescription: 'İşletmeniz için bir indirim kodu ekleyin.',
      editTitle: 'İndirim Kodunu Düzenle',
      editDescription: 'İndirim kodunu ve kurallarını güncelleyin.',
      detailsTitle: 'İndirim ayrıntıları',
      nameLabel: 'İndirim adı',
      namePlaceholder: 'İndirim adı girin',
      codeLabel: 'İndirim kodu',
      codePlaceholder: 'İndirim kodu girin',
      generateCode: 'Rastgele Kod Oluştur',
      typeLabel: 'İndirim türü',
      percentageDescription: 'Toplam fiyattan yüzde olarak indirim yapılır',
      flatDescription: 'Toplam fiyattan sabit bir tutar düşülür',
      percentageField: 'İndirim yüzdesi',
      amountField: 'İndirim tutarı',
      currencyUsd: 'USD',
      eligibilityTitle: 'Uygunluk ve kısıtlamalar',
      eligibilityDescription:
        'Hangi ürünlere uygulanacağını ve kodu kimlerin kullanabileceğini belirleyin',
      specificProducts: 'Belirli ürünlere uygula',
      searchProducts: 'Ürünlerde ara...',
      searchCustomers: 'İsim veya e-posta ile ara...',
      currencyOptions: 'Para birimi seçenekleri',
      currencyOptionsDescription: 'Sattığınız her para birimi için indirim tutarını belirleyin',
      defaultCurrency: 'Varsayılan',
      maxDiscountPlaceholder: '50',
      maxDiscountLabel: 'Maksimum indirim',
      removeCurrency: 'Para birimini kaldır',
      addCurrency: 'Para birimi ekle',
      scheduleTitle: 'Planlama',
      starts: 'Başlangıç',
      expires: 'Bitiş',
      productsTitle: 'Ürünler',
      selectedProducts: 'seçili ürün',
      customersTitle: 'Müşteriler',
      selectedCustomers: 'seçili müşteri',
      minimumOrderSummary: 'Minimum sipariş tutarı',
      durationTitle: 'Süre',
      billingCycle: 'abonelik döngüsü',
      planChangesTitle: 'Plan değişiklikleri',
      preservedPlanChange: 'Müşteri plan değiştirdiğinde korunur',
      redeemWho: 'Bu kodu kim kullanabilir',
      anyCustomer: 'Herhangi bir müşteri',
      firstTimeCustomers: 'İlk kez alışveriş yapan müşteriler',
      existingCustomers: 'Mevcut müşteriler',
      specificCustomers: 'Belirli müşteriler',
      advancedTitle: 'Gelişmiş',
      startDate: 'Bu indirim için başlangıç tarihi belirle',
      expirationDate: 'Bu indirim için son kullanma tarihi belirle',
      billingCyclesLimit: 'İndirimin uygulanacağı abonelik döngüsü sayısını sınırla',
      totalRedemptionsLimit: 'Tüm müşteriler için toplam kullanımı sınırla',
      perCustomerLimit: 'Müşteri başına kullanımı sınırla',
      minimumOrder: 'Minimum sipariş tutarı iste',
      preservePlanChange: 'Plan değişikliğinde indirimi koru',
      cyclesPlaceholder: 'Örn. 3',
      totalLimitPlaceholder: '100',
      perCustomerPlaceholder: '1',
      minimumOrderPlaceholder: 'Minimum sipariş tutarı',
      metadataTitle: 'Metadata',
      metadataDescription: 'Bu indirime anahtar-değer bilgileri ekleyin.',
      metadataKeyPlaceholder: 'Anahtar',
      metadataValuePlaceholder: 'Değer',
      metadataKeyAria: 'Metadata anahtarı',
      metadataValueAria: 'Metadata değeri',
      removeMetadataAria: 'Metadata çiftini kaldır',
      addPair: 'Çift ekle',
      back: 'Geri',
      update: 'İndirimi Güncelle',
      create: 'İndirim Kodu Oluştur',
      summaryTitle: 'Özet',
      summaryDescription: 'İndirimi oluştururken sade bir özet görün.',
      summaryTab: 'Özet',
      previewTab: 'Önizleme',
      previewBusiness: 'İşletmeniz',
      payIn: 'Ödeme para birimi:',
      previewProduct: 'Örnek ürün',
      previewDiscountCode: 'İndirim kodu',
      previewCodePlaceholder: 'Kodunuz',
      previewSubtotal: 'Ara toplam',
      previewDiscount: 'İndirim',
      previewTax: 'Vergi',
      previewTaxRate: '%10',
      previewTotal: 'Toplam',
      summaryName: 'İndirim adı',
      summaryCode: 'İndirim kodu',
      summaryValue: 'Değer',
      summaryNotSet: 'Belirtilmedi',
      usageLimits: 'Kullanım sınırları',
      totalRedemptions: 'toplam kullanım',
      perCustomer: 'müşteri başına',
      toastUpdated: 'İndirim güncellendi',
      toastCreated: 'İndirim oluşturuldu',
      toastSaveError: 'İndirim kaydedilemedi',
      codeInUse: 'Bu indirim kodu zaten kullanılıyor'
    },
    overview: {
      welcomeBack: 'Hoş geldin',
      totalRevenue: 'Toplam Gelir',
      newCustomers: 'Yeni Müşteriler',
      activeAccounts: 'Aktif Hesaplar',
      growthRate: 'Büyüme Oranı',
      trendingUp: 'Bu ay yükselişte',
      downThisPeriod: 'Bu dönemde %20 düşüş',
      strongUserRetention: 'Güçlü kullanıcı bağlılığı',
      steadyPerformanceIncrease: 'İstikrarlı performans artışı',
      visitorsLastSixMonths: 'Son 6 aydaki toplam ziyaretçiler',
      acquisitionNeedsAttention: 'Müşteri kazanımı dikkat gerektiriyor',
      engagementExceedsTargets: 'Etkileşim hedefleri aşıyor',
      meetsGrowthProjections: 'Büyüme tahminlerini karşılıyor',
      areaChart: 'Noktalı Alan Grafiği',
      barChart: 'Çoklu Çubuk Grafiği',
      pieChart: 'Pasta Grafiği',
      recentSales: 'Son Satışlar',
      salesThisMonth: 'Bu ay {{count}} satış yaptınız.',
      januaryToJune2025: 'Ocak - Haziran 2025',
      januaryToJune2024: 'Ocak - Haziran 2024',
      desktop: 'Masaüstü',
      mobile: 'Mobil',
      visitors: 'Ziyaretçiler',
      other: 'Diğer',
      months: {
        january: 'Ocak',
        february: 'Şubat',
        march: 'Mart',
        april: 'Nisan',
        may: 'Mayıs',
        june: 'Haziran',
        july: 'Temmuz',
        august: 'Ağustos',
        september: 'Eylül',
        october: 'Ekim',
        november: 'Kasım',
        december: 'Aralık'
      }
    },
    developer: {
      apiKeys: {
        title: 'API Anahtarları',
        description: 'Hakede isteklerini doğrulamak için API anahtarları oluşturun ve yönetin.',
        editColumns: 'Sütunları Düzenle',
        toggleColumns: 'Sütunları Göster/Gizle',
        environment: 'Ortam',
        live: 'Canlı',
        test: 'Test',
        add: 'Yeni Anahtar Oluştur',
        keysCreated: '{{count}} anahtar oluşturuldu',
        actions: 'İşlemler',
        rowsPerPage: 'Sayfa başına satır',
        viewing: '{{start}} - {{end}} / {{total}} görüntüleniyor',
        previousPage: 'Önceki sayfa',
        nextPage: 'Sonraki sayfa',
        name: 'İsim',
        created: 'Oluşturulma',
        expires: 'Son Kullanma',
        access: 'Erişim',
        readWrite: 'Okuma/Yazma',
        readOnly: 'Salt okuma',
        empty: 'API anahtarı bulunamadı.',
        createTitle: 'Yeni API Oluştur',
        keyName: 'API Anahtar Adı',
        placeholder: 'Örn: Benim API',
        writeAccess: 'Yazma erişimini etkinleştir',
        create: 'Oluştur',
        createdTitle: 'API Adı: {{name}}',
        once: 'Bu anahtar yalnızca bir kez gösterilir. Kopyalayıp güvenli bir yerde saklayın.',
        close: 'Kapat',
        copy: 'API anahtarını kopyala',
        copyButton: 'API Anahtarını Kopyala',
        deleteTitle: 'Silmek istediğinize emin misiniz?',
        deleteDescription: 'Bu kullanım için yeni bir API anahtarı oluşturmanız gerekir.',
        delete: 'Sil',
        createError: 'API anahtarı oluşturulamadı.',
        createSuccess: 'API anahtarı başarıyla oluşturuldu.',
        deleteSuccess: 'API anahtarı başarıyla silindi.',
        deleteError: 'API anahtarı silinemedi.'
      }
    },
    entitlements: {
      loadError: 'Ürün hakları yüklenemedi.',
      metadataTitle: 'Panel: Ürün Hakları',
      title: 'Ürün Hakları',
      description: 'Satın alma sonrasında müşterilerinize erişim, dosya ve lisans teslim edin.',
      add: 'Erişim ekle',
      emptyTitle: 'Henüz ürün hakkı yok',
      emptyDescription: 'İlk teslimatınızı oluşturmak için + butonuna tıklayın',
      noSelection: 'Ürün hakkı seçilmedi',
      selectDescription: 'Detaylarını görmek için bir ürün hakkı seçin',
      digitalFiles: 'Dijital Dosyalar',
      digitalFilesDescription: 'Dosyaları satın alan müşterilere teslim edin.',
      licenseKeys: 'Lisans Anahtarları',
      licenseKeysDescription: 'Yazılımınız veya dijital ürününüz için lisans üretin.',
      featureFlags: 'Özellik Bayrakları',
      featureFlagsDescription: 'Ürün özelliklerine yetki bazlı erişim tanımlayın.',
      github: 'GitHub Erişimi',
      framer: 'Framer Şablonu',
      discord: 'Discord Erişimi',
      telegram: 'Telegram Erişimi',
      notion: 'Notion Şablonu',
      newDigitalFiles: 'Yeni Dijital Dosya',
      editDigitalFiles: 'Dijital Dosyayı Düzenle',
      newLicenseKey: 'Yeni Lisans Anahtarı',
      editLicenseKey: 'Lisans Anahtarını Düzenle',
      newFeatureFlag: 'Yeni Özellik Bayrağı',
      editFeatureFlag: 'Özellik Bayrağını Düzenle',
      learnMore: 'Daha fazla bilgi',
      name: 'Ad',
      namePlaceholder: 'örn. Kurs Materyalleri',
      uploadFiles: 'Dosya yükle',
      selectFiles: 'Dosya seç',
      uploadedFiles: 'Yüklenen Dosyalar',
      removeAll: 'Tümünü kaldır',
      removeFile: 'Dosyayı kaldır',
      downloadFile: 'Dosyayı indir',
      addMore: 'Daha fazla ekle',
      fileTooLarge: '500 MiB üzerindeki dosyalar yüklenemez.',
      maxFilesReached: 'En fazla 10 dosya ekleyebilirsiniz.',
      uploadWaiting: 'Bekliyor',
      uploadComplete: 'Tamamlandı',
      uploadInProgress: 'Yükleniyor',
      filesHint: 'En fazla 10 dosya · Dosya başına 500 MiB’a kadar',
      externalLink: 'Harici indirme bağlantısı',
      externalLinkHint:
        'İsteğe bağlıdır. Dosyaları buraya yüklüyorsanız boş bırakın. Tam bir http:// veya https:// adresi kullanın.',
      externalLinkInvalid:
        'Geçerli bir http:// veya https:// adresi girin veya bu alanı boş bırakın.',
      providerFileUploadForbidden: 'Bu dosyanın yüklenmesine izin verilmedi.',
      instructions: 'Talimatlar',
      fulfillmentMode: 'Teslim yöntemi',
      automatic: 'Otomatik',
      automaticDescription:
        'Anahtarlar otomatik olarak oluşturulur ve müşterilere e-posta ile gönderilir.',
      manual: 'Manuel',
      manualDescription: 'Her lisans anahtarını satın alma sonrasında kendiniz sağlayacaksınız.',
      licenseLength: 'Lisans süresi',
      duration: 'Süre girin',
      period: 'Dönem seçin',
      days: 'Gün',
      weeks: 'Hafta',
      months: 'Ay',
      years: 'Yıl',
      noExpiration: 'Süresiz',
      licenseConfigurationRequired: 'Süre ve dönem seçin veya Süresiz seçeneğini işaretleyin.',
      activationsLimit: 'Aktivasyon limiti',
      activationLimitRequired:
        'Pozitif bir aktivasyon limiti girin veya Sınırsız seçeneğini işaretleyin.',
      unlimited: 'Sınırsız',
      activationMessage: 'Aktivasyon mesajı',
      activationMessagePlaceholder:
        'Lisans anahtarı etkinleştirildiğinde müşteriye gösterilecek mesaj',
      displayName: 'Görünen ad',
      displayNameHint: 'Panel ve raporlarda gösterilir',
      featureId: 'Özellik ID’si',
      featureIdRequired: 'Özellik ID’si zorunludur.',
      descriptionLabel: 'Açıklama',
      descriptionRequired: 'Açıklama alanı zorunludur.',
      descriptionHint: 'Bu bayrağın neyi etkinleştirdiğini ve ne zaman geçerli olduğunu açıklayın',
      metadata: 'Meta veri',
      metadataHint: 'Limit veya yapılandırmayı bayrakla birlikte uygulamanıza aktarın',
      metadataKey: 'Anahtar',
      metadataValue: 'Değer',
      addEntry: 'Girdi ekle',
      removeEntry: 'Girdiyi kaldır',
      metadataRequired: 'Her meta veri girdisi için hem anahtar hem de değer girin.',
      close: 'Kapat',
      create: 'Erişim oluştur',
      confirm: 'Onayla',
      active: 'Aktif',
      activity: 'Aktivite',
      totalGranted: 'Toplam verilen',
      customers: 'Müşteriler',
      searchCustomer: 'Müşteri ara',
      allStatuses: 'Tüm durumlar',
      pending: 'Beklemede',
      delivered: 'Teslim edildi',
      failed: 'Başarısız',
      revoked: 'İptal edildi',
      noCustomers: 'Henüz müşteri yok',
      customersLoadError: 'Müşteriler yüklenemedi.',
      dateAccessed: 'Erişim tarihi',
      status: 'Durum',
      actions: 'İşlemler',
      edit: 'Düzenle',
      delete: 'Sil',
      deleteTitle: 'Ürün hakkı silinsin mi?',
      deleteDescription:
        'Bu ürün hakkını ve ona bağlı dosyaları kalıcı olarak silmek üzeresiniz. Bu işlem geri alınamaz.',
      deleteSuccess: 'Ürün hakkı silindi.',
      deleteError: 'Ürün hakkı silinemedi.',
      deleting: 'Siliniyor…',
      saveChanges: 'Değişiklikleri kaydet',
      createSuccess: 'Ürün hakkı başarıyla oluşturuldu.',
      updateSuccess: 'Ürün hakkı başarıyla kaydedildi.',
      saveError: 'Ürün hakkı kaydedilemedi.',
      nameRequired: 'İsim alanı zorunludur.',
      fileRequired: 'En az bir dosya yüklemelisiniz.',
      loadingFiles: 'Dosyalar yükleniyor'
    },
    products: {
      metadataTitle: 'Panel: Ürünler',
      title: 'Ürünler',
      description:
        'Ürün kataloğunuzu, fiyatlandırma seçeneklerinizi ve vergi bilgilerinizi yönetin.',
      addNew: 'Yeni Ekle',
      createTitle: 'Yeni Ürün Oluştur',
      createDescription: 'Yeni bir ürün eklemek için aşağıdaki bilgileri doldurun.',
      editTitle: 'Ürünü Düzenle',
      editDescription: 'Mevcut ürün bilgilerini güncelleyin.',
      share: {
        title: 'Ödeme Bağlantısı',
        locale: 'tr-TR',
        description:
          'Ödeme bağlantısını kopyalamadan önce doğru ürün miktarını girdiğinizden emin olun.',
        quantity: 'Ürün miktarı',
        selectCountry: 'Ülke seçin',
        searchCountry: 'Ülke veya kod ara',
        countryNotFound: 'Ülke bulunamadı',
        redirectUrl: "Yönlendirme URL'si",
        advancedSettings: 'Gelişmiş Ayarlar',
        paymentLink: 'Ödeme bağlantısı',
        qrCode: 'QR kodu',
        qrAlt: 'Ödeme bağlantısı QR kodu',
        copy: 'Kopyala',
        download: 'İndir',
        copyPaymentLink: 'Ödeme bağlantısını kopyala',
        copied: 'Ödeme bağlantısı kopyalandı.',
        invalidEmail: 'Geçerli bir e-posta adresi girin.',
        downloadComingSoon: 'QR kodu indirme yakında kullanılabilecek.',
        disableField: 'Alanı düzenlemeye kapat',
        disableEditing: 'Düzenlemeyi Devre Dışı Bırak',
        disableEditingDescription:
          'Önceden doldurulmuş bir alanı kilitleyin, böylece müşteriler ödeme sırasında düzenleyemez. Yukarıdaki alanın bir değeri olduğunda kullanılabilir.',
        showDiscounts: 'İndirimleri göster',
        fields: {
          fullName: 'Ad Soyad',
          email: 'E-posta',
          country: 'Ülke',
          state: 'İl/eyalet',
          city: 'Şehir',
          postalCode: 'Posta Kodu',
          address: 'Adres Satırı'
        }
      },
      allProducts: 'Tüm Ürünler',
      activeProducts: 'Aktif Ürünler',
      archivedProducts: 'Arşivlenen Ürünler',
      search: 'Ürünlerde ara...',
      taxCategory: 'Vergi kategorisi',
      view: 'Görünüm',
      productName: 'Ürün Adı',
      createdOn: 'Oluşturulma Tarihi',
      price: 'Fiyat',
      pricingType: 'Fiyatlandırma Türü',
      oneTime: 'Tek Seferlik',
      subscription: 'Abonelik',
      usage: 'Kullanıma Dayalı',
      reset: 'Sıfırla',
      searchColumns: 'Sütunlarda ara...',
      noColumns: 'Sütun bulunamadı.',
      noResults: 'Ürün bulunamadı.',
      editColumns: 'Sütunları Düzenle',
      filters: 'Filtreler',
      filterBy: 'Filtrele:',
      type: 'Tür',
      recurring: 'Tekrarlayan',
      brand: 'Marka',
      primaryBusiness: 'Birincil işletme',
      businessPrimaryBrand: 'İşletme / Birincil marka',
      secondaryBrand: 'İkincil marka',
      productNameLabel: 'Ürün Adı',
      productNamePlaceholder: 'Örn: Framer Template',
      brandLabel: 'Marka',
      taxCategoryLabel: 'Vergi Kategorisi',
      taxOptions: {
        digital_products: 'Dijital ürünler',
        saas: 'SaaS',
        e_book: 'E-Kitap',
        edtech: 'EdTech'
      },
      selectField: '{{label}} seçin...',
      mediaDescriptionTitle: 'Medya ve Açıklama',
      mediaDescriptionDescription:
        'Müşteriye gösterilecek açıklamayı ve isteğe bağlı ürün görselini ekleyin.',
      productDescriptionLabel: 'Ürün Açıklaması',
      productDescriptionPlaceholder: 'Kısa bir açıklama girin...',
      productImage: 'Ürün Görseli',
      productPreview: 'Ürün önizlemesi',
      preparingImage: 'Görsel hazırlanıyor...',
      imageSelected: '{{name}} seçildi; ürün oluşturulduğunda yüklenecek.',
      imageRequirements: "3 MB'a kadar PNG, JPG veya WEBP. Önerilen oran: 1:1.",
      productImageDescription:
        'Bu görsel ödeme sayfasında ve faturalarda ürün görseli olarak kullanılacaktır.',
      uploadImage: 'Yüklemek için tıklayın veya sürükleyip bırakın',
      removeImage: 'Görseli kaldır',
      imageValidation: "Yalnızca 3 MB'a kadar PNG, JPG ve WEBP gösellerine izin verilir",
      imageUploadError: 'Görsel yüklenemedi',
      pricingTitle: 'Fiyatlandırma',
      pricingDescription:
        'Tek seferlik, abonelik veya kullanıma dayalı fiyatlandırma arasından seçin.',
      oneTimeDescription: 'Tek seferlik ücret al',
      subscriptionDescription: 'Sürekli ücret al',
      usageBasedBilling: 'Kullanıma Dayalı Faturalandırma',
      usageDescription: 'Kullanım başına ücret al',
      priceLabel: 'Fiyat',
      priceDescription: '\u00dcr\u00fcn\u00fcn/aboneli\u011fin fiyat\u0131n\u0131 girin.',
      pricePlaceholder: '10,99',
      repeatPaymentLabel: 'Tekrarlayan ödeme aralığı',
      repeatPaymentDescription:
        'Müşterilerden {{amount}} tutarında her {{count}} {{interval}} tahsil edilir',
      day: 'Gün',
      week: 'Hafta',
      month: 'Ay',
      year: 'Yıl',
      meterCharges: 'sayaç ücretleri',
      associatedMeters: 'İlişkili Sayaçlar',
      metersValidation: 'En az bir sayaç ekleyin ve zorunlu ayarlarını tamamlayın.',
      invalidFields: 'Lütfen şu alanları kontrol edin',
      invalidForm: 'Lütfen form alanlarını kontrol edin.',
      addMoreMeters: 'Daha fazla sayaç ekle',
      perUnit: 'birim başına',
      selectMeter: 'Sayaç seçin',
      meterLimit: 'Bir abonelik en fazla 50 sayaç içerebilir',
      createNewMeter: 'Yeni sayaç oluştur',
      addMeters: 'Sayaç ekle',
      saveMeters: 'Sayaçları kaydet',
      noMetersCreated: 'Henüz sayaç oluşturulmadı',
      allMetersSelected: 'Tüm sayaçlar zaten eklendi',
      freeThreshold: 'Ücretsiz Eşik',
      freeThresholdHint:
        'Faturalandırma başlamadan önce ücretsiz dahil edilen kullanım birimi sayısı',
      billUsageInCredits: 'Kullanımı kredi olarak faturalandır',
      billUsageInCreditsHint: 'Bu sayaca bir kredi bağlayın',
      selectCredit: 'Kredi seçin',
      noCreditsFound: 'Kredi bulunamadı',
      creditRequired: 'Kaydetmeden önce bir kredi seçin.',
      pricePerUnit: 'Birim fiyat',
      pricePerUnitRequired: 'Birim fiyat sıfırdan büyük olmalıdır.',
      customerCharged: 'Müşteriden ücret alınır',
      for: 'her',
      units: 'birim için',
      newMeter: 'Yeni Sayaç',
      meters: 'Sayaçlar',
      credits: 'Krediler',
      credit: 'Kredi',
      creditNewTitle: 'Yeni Kredi',
      productCreditsTitle: 'Krediler',
      productCreditsDescription: 'Ürün satın alındığında müşteriye kredi bakiyesi tanımlayın.',
      addCredits: 'Kredi ekle',
      createNewCredit: 'Yeni kredi oluştur',
      creditsIssued: 'Verilecek kredi sayısı',
      importDefaultCreditSettings: 'Varsayılan kredi ayarlarını içe aktar',
      importDefaultCreditSettingsHint: 'Bunu kapatarak kredi ayarlarını özelleştirebilirsiniz',
      updateCredit: 'Krediyi güncelle',
      productCreditAmountValidation: 'Sıfırdan büyük geçerli bir kredi miktarı girin.',
      creditLoadFailed: 'Krediler yüklenemedi.',
      creditNewDescription: 'Ürününüz için bir kredi ekleyin',
      createCredit: 'Kredi oluştur',
      creditBasicInformation: 'Temel Bilgiler',
      creditName: 'Kredi Adı',
      creditNameHint: 'Krediyi ürünler, cüzdanlar ve analizlerde tanımlamak için kullanılan ad',
      creditNamePlaceholder: 'Örn. Yapay zeka model kredileri',
      creditGeneralSettings: 'Genel Ayarlar',
      productCreditSubscriptionSettings: 'Aboneliğe Özel Ayarlar',
      productCreditWhenOut: 'Krediler Bittiğinde veya Abonelik Sona Erdiğinde',
      customUnit: 'Özel Birim',
      customUnitHint: 'Token, saat veya API çağrısı gibi kullanıma dayalı krediler için kullanın',
      fiatCredits: 'Fiat Kredileri',
      fiatCreditsHint:
        'USD, INR, EUR veya GBP gibi gerçek para birimlerinde ön ödemeli bakiye için kullanın',
      creditUnitName: 'Birim Adı',
      creditUnitNameHint: 'Müşterilerin bu kredi için göreceği etiket (örn. AI Tokenları)',
      creditUnitNamePlaceholder: 'Örn. Platform Tokenları',
      creditCurrency: 'Birim Para Birimi',
      creditActivity: 'Aktivite',
      creditTotalCustomers: 'Toplam müşteri',
      creditCustomerBalances: 'Müşteri Bakiyeleri',
      creditSearchCustomer: 'Müşteri ID ile ara',
      creditCustomer: 'Müşteri',
      creditBalance: 'Bakiye',
      creditOverage: 'Aşım',
      creditLastTransaction: 'Son işlem',
      creditRowsPerPage: 'Sayfa başına satır',
      creditViewing: 'Görüntüleniyor (1 - 1)',
      creditEntityId: 'Kredi Tahsisat ID',
      creditEdit: 'Düzenle',
      creditEditTitle: 'Krediyi düzenle',
      creditEditDescription: 'Bu kredinin ayarlarını güncelleyin.',
      saveCreditChanges: 'Değişiklikleri kaydet',
      creditUpdated: 'Kredi güncellendi.',
      creditExpiresIn: 'Şu sürede sona erer:',
      creditExpiryDaysSuffix: ' gün',
      creditNoCustomers: 'Henüz bu krediyi kullanan müşteri yok.',
      creditActions: 'Kredi işlemleri',
      creditCopyId: 'Kredi ID’sini kopyala',
      creditCopyToLive: 'Live Mode’a kopyala',
      creditArchive: 'Arşivle',
      creditRestore: 'Geri yükle',
      creditIdCopied: 'Kredi ID’si kopyalandı.',
      creditIdCopyFailed: 'Kredi ID’si kopyalanamadı.',
      creditCreateFailed: 'Kredi oluşturulamadı.',
      creditArchived: 'Kredi arşivlendi.',
      creditRestored: 'Kredi geri yüklendi.',
      creditValidationName: 'Bir kredi adı girin.',
      creditValidationUnitName: 'Birim adı girin.',
      creditValidationExpiry: 'Özel geçerlilik süresini girin.',
      creditValidationRollover: 'Devretme süresini girin.',
      creditValidationPrice: 'Birim fiyatı girin.',
      creditSearchCurrency: 'Para birimi ara...',
      creditNoCurrencyResults: 'Para birimi bulunamadı.',
      creditPrecision: 'Ondalık Hassasiyeti',
      creditPrecisionHint: 'Kredi eklenirken veya düşülürken izin verilen ondalık basamak sayısı',
      creditPrecisionLocked: 'Ondalık hassasiyeti kredi oluşturulduktan sonra değiştirilemez.',
      creditPrecisionWhole: '0 (tam sayılar)',
      creditPrecisionOne: '1 (0,0)',
      creditPrecisionTwo: '2 (0,00)',
      creditPrecisionThree: '3 (0,000)',
      creditExpiry: 'Kredi Geçerlilik Süresi',
      creditExpiryHint: 'Kredilerin otomatik olarak sona ermeden önce geçerli kalacağı süre',
      creditExpiryCustomPlaceholder: 'Gün sayısı girin',
      creditExpiry7Days: '7 gün',
      creditExpiry30Days: '30 gün',
      creditExpiry60Days: '60 gün',
      creditExpiry90Days: '90 gün',
      creditExpiryCustom: 'Özel',
      creditExpiryNever: 'Süresiz',
      creditDay: 'Gün',
      creditWeek: 'Hafta',
      creditMonth: 'Ay',
      creditYear: 'Yıl',
      creditRollover: 'Devretme',
      creditRolloverHint:
        'Kullanılmayan kredilerin sonraki faturalama dönemine devretmesine izin verin',
      creditRolloverPercentage: 'Maksimum Devretme Yüzdesi',
      creditRolloverPercentageHint: 'Devredilebilecek kullanılmayan kredilerin maksimum oranı',
      creditRolloverTimeframe: 'Devretme Süresi',
      creditRolloverTimeframeHint: 'Devredilen kredilerin sona ermeden geçerli kalacağı süre',
      creditEnterCount: 'Sayı girin',
      creditRolloverCount: 'Maksimum Devretme Sayısı',
      creditRolloverCountHint: 'Bir kredi hakkının devredilebileceği maksimum sayı',
      creditNoLimit: 'Sınır yok',
      creditAllowOverage: 'Aşım Kullanımına İzin Ver',
      creditAllowOverageHint:
        'Bakiyeleri sıfıra ulaştıktan sonra müşterilerin kullanıma devam etmesine izin verin',
      creditOverageLimit: 'Aşım Limiti',
      creditOverageLimitHint: 'Müşterilerin bakiyelerinin üzerinde tüketebileceği maksimum kredi',
      creditOverageLimitPlaceholder: 'Örn. 100',
      creditPricePerUnit: 'Birim Fiyat',
      creditPricePerUnitHint: 'Aşım etkinleştirildiğinde ek kredi başına maliyet',
      creditOverageBehavior: 'Aşım Davranışı',
      creditForgiveOverage: 'Aşımı sıfırlamada affet',
      creditForgiveOverageHint:
        'Kredi limitini aşan kullanım yalnızca hesaplanır, ücretlendirilmez',
      creditBillOverage: 'Aşımı faturalandır',
      creditBillOverageHint:
        'Kredi limitini aşan kullanım sonraki faturada ücretlendirilir ve bakiye sıfırlanır',
      creditCarryOverage: 'Açığı devret',
      creditCarryOverageHint:
        'Kredi limitini aşan kullanım sonraki döneme negatif bakiye olarak devredilir',
      creditAutoRepayOverage: 'Açığı devret (otomatik geri ödeme)',
      creditAutoRepayOverageHint:
        'Aşım sonraki döneme devredilir ve yeni kredilerden otomatik olarak geri ödenir',
      measurements: 'Ölçümler',
      filterCredits: 'Kredileri filtrele',
      addCredit: 'Kredi ekle',
      noCreditsYet: 'Henüz kredi yok',
      createFirstCredit: 'İlk kredinizi oluşturmak için +’ya tıklayın',
      noArchivedCredits: 'Arşivlenmiş kredi yok',
      noCreditSelected: 'Kredi seçilmedi',
      selectCreditToViewDetails: 'Detaylarını görüntülemek için bir kredi seçin',
      filterMeters: 'Sayaçları filtrele',
      metersLoadError: 'Sayaçlar yüklenemedi',
      noMetersYet: 'Henüz ölçüm yok',
      noArchivedMeters: 'Henüz arşivlenmiş sayaç yok',
      createFirstMeter: 'İlk ölçümünüzü oluşturmak için +’ya tıklayın',
      noMeterSelected: 'Ölçüm seçilmedi',
      selectMeterToViewUsage: 'Kullanıma dayalı faturalamayı görüntülemek için bir Ölçüm seçin',
      meterActivity: 'Aktivite',
      selectedRange: 'Seçilen aralık',
      meterQuantity: 'Sayaç miktarı',
      meterUsageLoadError: 'Sayaç kullanımı yüklenemedi',
      meterToday: 'Bugün',
      meterYesterday: 'Dün',
      meterLast7Days: 'Son 7 gün',
      meterLast30Days: 'Son 30 gün',
      meterMonthToDate: 'Ay başından bugüne',
      meterLastMonth: 'Geçen ay',
      meterYearToDate: 'Yıl başından bugüne',
      meterLastYear: 'Geçen yıl',
      meterCustomRange: 'Özel aralık',
      meterApply: 'Uygula',
      meterOverviewTab: 'Genel Bakış',
      meterEventsTab: 'Etkinlikler',
      meterCustomersTab: 'Müşteriler',
      meterEventsLoadError: 'Sayaç eventleri yüklenemedi',
      noMeterEvents: 'Bu sayaç için henüz event gönderilmedi.',
      meterCustomersLoadError: 'Sayaç müşterileri yüklenemedi',
      noMeterCustomers: 'Bu sayacı kullanan bir ürün henüz satın alınmadı.',
      eventId: 'Event ID',
      customerId: 'Müşteri ID',
      customerEmail: 'Müşteri E-postası',
      subscriptionId: 'Abonelik ID',
      lastEvent: 'Son Event',
      totalPrice: 'Toplam Tutar',
      consumedUnits: 'Tüketilen Birimler',
      chargeableUnits: 'Ücretlendirilebilir Birimler',
      timestamp: 'Zaman damgası',
      thisMonth: 'Bu Ay',
      currentMonth: 'Cari Ay',
      allTime: 'Tüm Zamanlar',
      meterAmounts: 'Ölçüm Miktarları',
      active: 'Aktif',
      archived: 'Arşivlenmiş',
      viewMeterDetails: 'Ayrıntıları görüntüle',
      meterDetails: 'Sayaç Detayları',
      copyMeter: 'Kopyala',
      copyMeterId: 'Sayaç ID Kopyala',
      copyToLiveMode: 'Canlı moda kopyala',
      archiveMeter: 'Arşivle',
      restoreMeter: 'Arşivden çıkar',
      editMeter: 'Düzenle',
      meterId: 'Ölçüm Kimliği',
      meterCopied: 'Sayaç kopyalandı',
      meterCopyError: 'Sayaç kopyalanamadı',
      meterArchived: 'Sayaç arşivlendi',
      meterRestored: 'Sayaç arşivden çıkarıldı',
      meterStatusError: 'Sayaç durumu güncellenemedi',
      meterIdCopied: 'Ölçüm kimliği kopyalandı',
      confirmAction: 'Onayla',
      confirmCopyTitle: 'Sayacı kopyala',
      confirmCopyDescription: "'{{name}}' sayacını kopyalamak istediğinizden emin misiniz?",
      confirmArchiveTitle: 'Sayacı arşivle',
      confirmArchiveDescription: "'{{name}}' sayacı arşivlenecek. Devam etmek istiyor musunuz?",
      confirmRestoreTitle: 'Sayacı arşivden çıkar',
      confirmRestoreDescription:
        "'{{name}}' sayacı arşivden çıkarılacak. Devam etmek istiyor musunuz?",
      meterActions: 'Sayaç işlemleri',
      newMeterDescription: 'Ürün kataloğunuza yeni bir sayaç ekleyin',
      meterName: 'Sayaç Adı',
      meterNameHint: 'Sayacınız için açık ve anlaşılır bir ad seçin',
      meterNameRequired: 'Sayaç Adı zorunludur',
      meterNamePlaceholder: 'Örn. API Çağrıları',
      meterDescription: 'Açıklama',
      meterDescriptionHint: 'Bu sayacın neyi takip ettiğini açıklayın',
      meterDescriptionPlaceholder: 'Örn. Her API isteğini sayar',
      eventName: 'Event Adı',
      eventNameHint: 'Bu sayacı tetikleyen event adı',
      eventNameRequired: 'Event Adı zorunludur',
      eventNamePlaceholder: 'Örn. api.call, storage.usage',
      aggregationType: 'Toplama Türü',
      aggregationTypeHint: 'Sayaç değerlerinin nasıl toplanacağı',
      aggregationKey: 'Üzerinden Topla',
      aggregationKeyHint: 'Toplama yapılacak metadata alanı',
      aggregationKeyRequired: 'Toplama özelliği zorunludur',
      aggregationKeyPlaceholder: 'Örn. tokens, bytes, duration_ms',
      measurementUnit: 'Ölçüm Birimi',
      measurementUnitHint: 'Bu sayacın gösterileceği birim',
      measurementUnitRequired: 'Ölçüm Birimi zorunludur',
      measurementUnitPlaceholder: 'Örn. çağrı, GB, token',
      enableEventFiltering: 'Event Filtrelemeyi Etkinleştir',
      enableEventFilteringHint: 'Eventleri belirli koşullara göre filtrele',
      eventFiltering: 'Event Filtreleme',
      addGroup: 'Grup ekle',
      addCondition: 'Koşul ekle',
      filterPropertyRequired: 'Her filtre koşulu için özellik anahtarı girilmelidir.',
      meterMaxFilterGroups: 'Bir sayaç en fazla 10 filtre grubuna sahip olabilir.',
      meterMaxConditionsPerGroup: 'Her filtre grubu en fazla 10 koşula sahip olabilir.',
      group: 'Grup',
      conditionsMustMatch: 'koşul eşleşmeli',
      matchGroups: 'Eşleştir',
      ofFollowingGroups: 'aşağıdaki gruplardan:',
      propertyKey: 'Özellik anahtarı',
      operator: 'Operatör',
      valueType: 'Değer türü',
      value: 'Değer',
      valuePlaceholder: 'Değer girin',
      removeCondition: 'Koşulu kaldır',
      removeGroup: 'Grubu kaldır',
      eventPayloadExample: 'Event Payload Örneği',
      count: 'Sayım',
      sum: 'Toplam',
      max: 'Maksimum',
      last: 'Son değer',
      equals: 'eşittir',
      notEquals: 'eşit değildir',
      greaterThan: 'büyüktür',
      greaterThanOrEquals: 'büyük veya eşittir',
      lessThan: 'küçüktür',
      lessThanOrEquals: 'küçük veya eşittir',
      contains: 'içerir',
      doesNotContain: 'içermez',
      string: 'Metin',
      number: 'Sayı',
      boolean: 'Boolean',
      meterCreated: 'Sayaç başarıyla oluşturuldu',
      meterUpdated: 'Sayaç başarıyla güncellendi',
      meterCreateError: 'Sayaç oluşturulamadı',
      meterUpdateError: 'Sayaç güncellenemedi',
      trialPeriod: 'Deneme Süresi (Gün)',
      trialPeriodPlaceholder: 'Deneme süresi gününü seçin',
      trialDuration: 'Deneme süresi',
      trialDurationDescription: 'Müşterinin ilk ödemesinden önceki gün sayısı.',
      trialAmount: 'Deneme tutarı (opsiyonel)',
      trialAmountDescription: 'Deneme için peşin ücret alın. Ücretsiz deneme için boş bırakın.',
      days: 'Gün',
      defaultDiscount: 'Varsayılan İndirim (%)',
      cardOptionalAtZeroPrice: '$0 fiyatında kart opsiyonel',
      subscriptionPeriod: 'Abonelik Süresi',
      associatedAddOns: 'İlişkili Ek Ürünler',
      selectAddOns: 'Ek ürünleri seçin',
      noAddOns: 'Aktif ek ürün bulunamadı.',
      addOnsLimit: 'Bir abonelik en fazla 10 ek ürün içerebilir',
      addAddOns: 'Ek ürün ekle',
      createAddOn: 'Yeni ek ürün oluştur',
      saveAddOns: 'Ek ürünleri kaydet',
      addMoreAddOns: 'Daha fazla ek ürün ekle',
      removeAddOn: 'Ek ürünü kaldır',
      newAddOn: 'Yeni Ek Ürün',
      newAddOnDescription: 'Ürün kataloğunuza ek ürün ekleyin',
      editAddOn: 'Ek Ürünü Düzenle',
      updateAddOnSubmit: 'Ek Ürünü Güncelle',
      addOnName: 'Ek Ürün Adı',
      addOnNameHint: '1-15 karakter arasında anlaşılır bir ad seçin',
      addOnNamePlaceholder: 'Örn. Premium Destek Paketi',
      addOnNameValidation: 'Ek ürün adı 1-15 karakter arasında olmalıdır.',
      addOnDescription: 'Ek Ürün Açıklaması',
      addOnDescriptionHint: '1-100 karakter arasında açık bir açıklama girin',
      addOnDescriptionPlaceholder: 'Örn. Özel hesap yöneticisiyle 7/24 öncelikli destek',
      addOnDescriptionValidation: 'Ek ürün açıklaması 1-100 karakter arasında olmalıdır.',
      addOnPrice: 'Fiyat',
      addOnPriceHint: 'Ek ürününüzün fiyatını belirleyin',
      addOnPricePlaceholder: 'Fiyat girin',
      addOnPriceValidation: 'Geçerli bir fiyat girin.',
      addOnTaxCategoryHint: 'Ek ürününüz için uygun vergi kategorisini seçin',
      addOnImage: 'Ek Ürün Görseli',
      addOnImageHint: 'Ek ürününüzü temsil eden net ve yüksek kaliteli bir görsel',
      addOnUpload: 'Yüklemek için tıklayın veya sürükleyip bırakın',
      addOnUploadHint: 'PNG veya JPG (en fazla 3 MB)',
      addOnImageValidation: 'Görsel PNG veya JPG olmalı ve 3 MB’ı geçmemelidir.',
      addOnCreateError: 'Ek ürün oluşturulamadı. Lütfen tekrar deneyin.',
      createAddOnSubmit: 'Ek Ürün Oluştur',
      pppCountries: 'Ülkeler',
      pppEdit: 'Düzenle',
      pppDescription:
        'Bu yüzdeler işletme genelinde uygulanır. Satın Alma Gücü Paritesi açık olan her üründe kullanılır.',
      discountLabel: 'Uygulanacak İndirim (%)',
      discountDescription: 'Ürüne/aboneliğe uygulanacak indirimi girin.',
      taxInclusivePricing: 'Vergi Dahil Fiyatlandırma',
      localizedPricing: 'Yerelleştirilmiş Fiyatlandırma',
      purchasingPowerParity: 'Satın Alma Gücü Paritesi',
      payWhatYouWant: 'İstediğin Kadar Öde',
      byCountry: 'Ülkeye Göre',
      byCurrency: 'Para Birimine Göre',
      minimumPrice: 'Minimum Fiyat *',
      minimumPriceDescription: 'Ürünün minimum fiyatını girin.',
      suggestedPrice: 'Önerilen Fiyat',
      suggestedPriceDescription: 'Müşterilere yol göstermek için önerilen fiyatı girin',
      previewSetPrice: 'Bir fiyat belirleyin',
      previewMinimum: 'minimum',
      previewEdit: 'Düzenle',
      previewTotalAfterTrial: 'Deneme sonrası toplam',
      previewDayFreeTrial: 'günlük ücretsiz deneme',
      previewDayPaidTrial: 'günlük ücretli deneme',
      previewTrialEnds: 'deneme bitişi',
      editCountryPriceTitle: '{{country}} Fiyatını Düzenle',
      editCountryPriceDescription: 'Bu ülke için para birimi ve tutarı güncelleyin.',
      deleteCountryPriceTitle: 'Ülke fiyatı silinsin mi?',
      deleteCountryPriceDescription: 'Bu ülke fiyatı üründen kaldırılacak.',
      switchPricingModeTitle: 'Para birimine göre fiyatlandırmaya geçilsin mi?',
      switchPricingModeDescription:
        'Kaydettiğinizde ülkeye göre fiyatlandırma kurallarınız kaldırılacak. Fiyatlar, alıcının bulunduğu ülkeye göre değil ödediği para birimine göre uygulanacak. Mevcut ayarınızı korumak için kaydetmeden önce iptal edebilirsiniz.',
      switchPricingModeConfirm: 'Para birimine göre fiyatlandırmaya geç',
      switchToCountryPricingTitle: 'Ülkeye göre fiyatlandırmaya geçilsin mi?',
      switchToCountryPricingDescription:
        'Kaydettiğinizde para birimine göre fiyatlandırma kurallarınız kaldırılacak. Fiyatlar, alıcının ödediği para birimine göre değil bulunduğu ülkeye göre uygulanacak. Mevcut ayarınızı korumak için kaydetmeden önce iptal edebilirsiniz.',
      switchToCountryPricingConfirm: 'Ülkeye göre fiyatlandırmaya geç',
      cancel: 'İptal',
      update: 'Güncelle',
      delete: 'Sil',
      entitlementsTitle: 'Ürün Hakları',
      entitlementsDescription:
        'Ürüne bağlanan erişim ve içerikleri satın alma sonrasında müşteriye teslim edin.',
      entitlementDiscord: 'Discord Erişimi',
      entitlementGithub: 'Github Erişimi',
      entitlementTelegram: 'Telegram Erişimi',
      entitlementLicense: 'Lisans anahtarı',
      entitlementFeatureFlag: 'Özellik bayrağı',
      entitlementDigitalFiles: 'Dijital Dosyalar',
      entitlementNotion: 'Notion Şablonu',
      entitlementFramer: 'Framer Şablonu',
      addProduct: 'Ürün ekle',
      updateProduct: 'Ürünü güncelle',
      productCreated: 'Ürün oluşturuldu',
      productUpdated: 'Ürün güncellendi',
      createProductError: 'Ürün oluşturulamadı. Tekrar deneyin.',
      updateProductError: 'Ürün güncellenemedi. Tekrar deneyin.',
      previewTitle: 'Önizleme',
      previewDescription:
        'Müşterileriniz ödeme bağlantınıza tıkladığında gideceği ödeme sayfasını görün.',
      previewBrand: 'Markanız',
      previewProductName: 'Ürününüz',
      payIn: 'Şu para birimiyle öde:',
      previewDiscount: 'İndirim kodunuz var mı?',
      previewDiscountAction: '\u0130ndirim kodu uygula',
      previewDiscountAmount: '\u0130ndirim',
      previewSubtotal: 'Ara Toplam',
      previewTax: 'Vergi',
      previewTaxIncluded: '(vergi dahil)',
      previewTotal: 'Toplam',
      info: {
        title: 'Ürün Yönetimi',
        overviewTitle: 'Genel Bakış',
        overviewDescription:
          'Ürün kataloğunuzu yönetin; sıralama, filtreleme, sayfalama ve arama özelliklerini kullanın.',
        overviewLink: 'Ürün Yönetimi Rehberi',
        addingTitle: 'Ürün Ekleme',
        addingDescription:
          'Yeni Ekle ile ürün formunu açın; ad, açıklama, fiyat, kategori ve görsel bilgilerini girin.',
        addingLink: 'Ürün Ekleme Dokümantasyonu',
        editingTitle: 'Ürün Düzenleme',
        editingDescription:
          'Bir ürünü açarak bilgilerini güncelleyin ve değişiklikleri kaydetmek için formu gönderin.',
        editingLink: 'Ürün Düzenleme Rehberi',
        deletingTitle: 'Ürün Arşivleme',
        deletingDescription:
          'Ürün tablosundan bir ürünü arşivleyin; ürün silinmeden aktif katalogdan kaldırılır.',
        deletingLink: 'Ürün Arşivleme Politikası',
        tableTitle: 'Tablo Özellikleri',
        tableDescription:
          'Sütunları sıralayın, ürünleri filtreleyin, sayfalar arasında gezinin ve kataloğunuzda arama yapın.',
        tableLink: 'Tablo Özellikleri Dokümantasyonu',
        sortingLink: 'Sıralama ve Filtreleme Rehberi',
        fieldsTitle: 'Ürün Alanları',
        fieldsDescription:
          'Ürünlerde ad, isteğe bağlı açıklama, fiyat, kategori ve görsel bulunur. Bu alanlar daha sonra düzenlenebilir.',
        fieldsLink: 'Ürün Alanları Tanımı'
      },
      clear: 'Temizle',
      applyFilters: 'Filtrele',
      apply: 'Filtrele',
      localizedPricingTitle: 'Yerelleştirilmiş fiyatlandırma',
      localizedPricingDescription:
        'Yerel pazarlardaki dönüşümü artırmak için ülkeye göre fiyatları özelleştirin.',
      addCountryOverride: 'Ülke fiyatı ekle',
      addCurrencyOverride: 'Para birimi fiyatı ekle',
      selectCountry: 'Ülke Seç',
      selectCurrency: 'Para birimi seç',
      countryPriceDescription: 'Bu fiyat, seçilen ülkede ödeme yapan tüm kişiler için geçerlidir.',
      currencyPriceDescription:
        'Bu fiyat, seçilen para birimiyle ödeme yapan tüm kişiler için geçerlidir.',
      countryOverrides: 'Ülke fiyatları',
      currencyOverrides: 'Para birimi fiyatları',
      country: 'Ülke',
      currency: 'Para Birimi',
      localizedCurrencyMustDiffer:
        '\u0059\u0065\u0072\u0065\u006c\u006c\u0065\u015f\u0074\u0069\u0072\u0069\u006c\u006d\u0069\u015f \u0070\u0061\u0072\u0061 \u0062\u0069\u0072\u0069\u006d\u0069, \u00fcr\u00fcn\u00fcn \u0061\u006e\u0061 \u0070\u0061\u0072\u0061 \u0062\u0069\u0072\u0069\u006d\u0069\u006e\u0064\u0065\u006e \u0066\u0061\u0072\u006b\u006c\u0131 \u006f\u006c\u006d\u0061\u006c\u0131\u0064\u0131\u0072',
      amount: 'Tutar',
      actions: 'İşlemler',
      add: 'Ekle',
      addMore: 'Daha Fazla Ekle',
      viewArchived: 'Arşivlenen ürünleri görüntüle',
      viewActive: 'Aktif ürünlere dön',
      archiveCategory: 'Arşiv Ürünler',
      backToProducts: 'Ürünler',
      rowsPerPage: 'Sayfa başına satır',
      page: 'Sayfa',
      total: 'Toplam {{count}} satır.',
      selected: '{{count}} satır seçildi.',
      noData: 'Veri bulunamadı'
    },
    users: {
      metadataTitle: 'Panel: Kullanıcılar',
      title: 'Kullanıcılar',
      description: 'Kullanıcıları yönetin (React Query + nuqs tablo yapısı.)',
      addUser: 'Kullanıcı Ekle'
    },
    licenseKeysPage: {
      title: 'Lisans Anahtarları',
      detailsTitle: 'Lisans Anahtarı Detayları',
      newKey: 'Yeni Lisans Anahtarı',
      createKey: 'Lisans Anahtarı Oluştur',
      createDescription: 'Bir lisans anahtarı oluşturup müşteri ve ürüne atayın.',
      key: 'Lisans Anahtarı',
      keyRequired: 'Lisans anahtarı gerekli',
      product: 'Ürün',
      productRequired: 'Bir ürün seçin',
      customer: 'Müşteri',
      customerRequired: 'Bir müşteri seçin',
      loadingProducts: 'Ürünler yükleniyor...',
      loadingCustomers: 'Müşteriler yükleniyor...',
      searchProduct: 'Ürün ara...',
      searchCustomer: 'Ad veya e-posta ile ara...',
      noProducts: 'Ürün bulunamadı.',
      noCustomers: 'Müşteri bulunamadı.',
      keyExample: 'örn. XXXX-XXXX-XXXX-XXXX',
      limitExample: 'örn. 5',
      addCustomer: 'Müşteri ekle',
      newCustomer: 'Yeni Müşteri',
      newCustomerDescription: 'Lisans anahtarını atamak için bir müşteri ekleyin.',
      name: 'Ad',
      email: 'E-posta',
      phoneNumber: 'Telefon Numarası',
      invalidPhone: 'Geçerli bir uluslararası telefon numarası girin',
      createCustomer: 'Müşteri Oluştur',
      customerCreated: 'Müşteri oluşturuldu',
      keyCreated: 'Lisans anahtarı oluşturuldu',
      futureExpiry: 'İleri bir tarih ve saat seçin',
      enterActivationLimit: 'Aktivasyon sınırı girin',
      activationsLimit: 'Aktivasyon Sınırı',
      unlimitedActivations: 'Sınırsız aktivasyon',
      expiryDate: 'Son Kullanma Tarihi',
      status: 'Durum',
      active: 'Aktif',
      disabled: 'Devre Dışı',
      deactivated: 'Devre Dışı Bırakıldı',
      expired: 'Süresi Doldu',
      revoked: 'İptal Edildi',
      oneTime: 'Tek seferlik',
      subscription: 'Abonelik',
      usage: 'Kullanıma dayalı',
      productId: 'Ürün Kimliği',
      productType: 'Ürün Türü',
      licenseId: 'Lisans Kimliği',
      customerId: 'Müşteri Kimliği',
      expiry: 'Bitiş Tarihi',
      neverExpires: 'Süresiz',
      editColumns: 'Sütunları Düzenle',
      filters: 'Filtreler',
      allStatuses: 'Tüm durumlar',
      selectDateRange: 'Tarih Aralığı Seç',
      createdDate: 'Oluşturulma Tarihi',
      createdFrom: 'Başlangıç tarihi',
      createdTo: 'Bitiş tarihi',
      reset: 'Sıfırla',
      noKeys: 'Lisans Anahtarı Bulunmuyor',
      noKeysDescription: 'Ürünlerinizi etkinleştirmek için lisans anahtarı oluşturun.',
      noKeysFound: 'Lisans anahtarı bulunamadı.',
      searchColumns: 'Sütunlarda ara...',
      noColumns: 'Sütun bulunamadı.',
      instanceCount: 'Cihaz Sayısı',
      activationLimit: 'Aktivasyon Sınırı',
      unlimited: 'Sınırsız',
      paymentId: 'Ödeme Kimliği',
      instanceName: 'Cihaz Adı',
      instanceId: 'Cihaz Kimliği',
      activatedTime: 'Etkinleştirilme Zamanı',
      actions: 'İşlemler',
      rename: 'Yeniden Adlandır',
      deactivate: 'Devre Dışı Bırak',
      disableKey: 'Anahtarı Devre Dışı Bırak',
      enable: 'Etkinleştir',
      disable: 'Devre Dışı Bırak',
      noData: 'Veri bulunamadı',
      disableConfirm: 'Bu lisans anahtarını devre dışı bırakmak istiyor musunuz?',
      disableDescription: 'Lisans anahtarı hemen devre dışı bırakılır ve müşteri artık kullanamaz.',
      enableConfirm: 'Bu lisans anahtarı etkinleştirilsin mi?',
      enableDescription: 'Müşteri, süresi dolana kadar bu anahtarı yeniden kullanabilir.',
      close: 'Kapat',
      renameInstance: 'Cihazı Yeniden Adlandır',
      renameDescription: 'Bu aktivasyon için gösterilen adı değiştirin.',
      save: 'Kaydet',
      deactivateConfirm: 'Bu cihaz devre dışı bırakılsın mı?',
      deactivateDescription: 'Bu aktivasyon hemen çalışmayı durdurur.',
      keyDisabled: 'Lisans anahtarı devre dışı bırakıldı',
      keyEnabled: 'Lisans anahtarı etkinleştirildi',
      instanceRenamed: 'Cihaz yeniden adlandırıldı',
      instanceDeactivated: 'Cihaz devre dışı bırakıldı',
      requestFailed: 'İşlem tamamlanamadı. Lütfen tekrar deneyin.',
      keyExists: 'Bu lisans anahtarı zaten mevcut.',
      productNotActive: 'Lisans anahtarı oluşturmak için aktif bir ürün seçin.',
      customerOrProductMissing: 'Seçilen müşteri veya ürün bulunamadı.',
      invalidKeyInput: 'Lisans anahtarı bilgilerini kontrol edip tekrar deneyin.',
      invalidCustomerEmail: 'Geçerli bir e-posta adresi girin.',
      invalidCustomerPhone: 'Geçerli bir uluslararası telefon numarası girin.',
      invalidRequestBody: 'Müşteri bilgileri kabul edilmedi. Sayfayı yenileyip tekrar deneyin.',
      originRejected: 'İsteğin kaynak adresi reddedildi. Sayfayı yenileyip tekrar deneyin.',
      crossSiteRejected: 'Farklı bir siteden gelen isteğe izin verilmiyor.',
      customerCreateFailed: 'Müşteri oluşturulamadı. Lütfen tekrar deneyin.',
      invalidInstanceName: 'Geçerli bir cihaz adı girin.',
      rowsPerPage: 'Sayfa başına satır',
      page: 'Sayfa',
      totalRows: 'Toplam {{count}} satır.',
      selectedRows: '{{count}} satır seçildi.'
    },
    customers: {
      metadataTitle: 'Panel: Müşteriler',
      title: 'Müşteriler',
      description: 'Mevcut müşterilerinizi görüntüleyin.',
      buildReport: 'Rapor Oluştur',
      editColumns: 'Sütunları Düzenle',
      filters: 'Filtreler',
      selectDateRange: 'Tarih Aralığı Seç',
      filterBy: 'Filtrele:',
      name: 'İsim',
      emailAddress: 'E-posta Adresi',
      searchByName: 'İsme göre ara...',
      searchByEmail: 'E-postaya göre ara...',
      clear: 'Temizle',
      createdAt: 'Oluşturulma Tarihi',
      customerName: 'Müşteri Adı',
      customerId: 'Müşteri ID',
      email: 'E-posta',
      phoneNumber: 'Telefon Numarası',
      invite: 'Davet',
      shareInvite: 'Davet Paylaş',
      noResults: 'Müşteri bulunamadı.',
      reset: 'Sıfırla',
      rowsPerPage: 'Sayfa başına satır',
      page: 'Sayfa',
      total: 'Toplam {{count}} satır',
      selected: '{{count}} satır seçildi.',
      cancel: 'İptal',
      timezone: 'Türkiye/İstanbul',
      utc: 'UTC',
      relative: 'Göreli',
      timestamp: 'Zaman damgası',
      aboutHourAgo: 'yaklaşık 1 saat önce',
      applyFilters: 'Filtrele',
      backToCustomers: 'Müşteriler',
      detailTitle: 'Müşteri Bilgileri',
      edit: 'Düzenle',
      moreActions: 'Diğer işlemler',
      created: 'Oluşturulma',
      transactions: 'İşlem Geçmişi',
      wallets: 'Cüzdanlar',
      credits: 'Krediler',
      entitlements: 'Ürün Hakları',
      sentEmails: 'Gönderilen E-postalar',
      noData: 'Veri bulunamadı',
      paymentsHistory: 'Ödeme Geçmişi',
      noPayments: 'Bu müşteri ve aktif marka için ödeme bulunamadı.',
      paymentsLoadError: 'Müşteri ödemeleri yüklenemedi. Lütfen tekrar deneyin.',
      viewingPayments: 'Görüntüleniyor ({{from}} - {{to}})',
      totalBalance: 'Toplam Bakiye',
      currencies: 'Para Birimleri',
      allCurrencies: 'Tüm para birimleri',
      applyCreditDebit: 'Kredi/Borç Uygula',
      date: 'Tarih',
      entryId: 'Kayıt ID',
      referenceId: 'Referans ID',
      eventType: 'Olay Türü',
      amount: 'Tutar',
      beforeBalance: 'Önceki Bakiye',
      afterBalance: 'Sonraki Bakiye',
      reason: 'Neden',
      noWalletEntries: 'Veri bulunamadı',
      walletsLoadError: 'Cüzdan hareketleri yüklenemedi.',
      walletAdjustmentDescription: 'Bu müşteri cüzdanına para ekleyin veya cüzdandan para düşün.',
      adjustmentType: 'İşlem türü',
      creditWallet: 'Kredi',
      debitWallet: 'Borç',
      applyAdjustment: 'İşlemi uygula',
      applyingAdjustment: 'Uygulanıyor...',
      walletInvalidAdjustment: 'Geçerli bir tutar ve üç harfli para birimi girin.',
      walletAdjustmentApplied: 'Cüzdan işlemi uygulandı.',
      walletAdjustmentFailed: 'Cüzdan işlemi uygulanamadı.',
      block: 'Bu müşteriyi engelle',
      unnamed: 'İsimsiz müşteri',
      tabs: 'Müşteri bölümleri',
      close: 'Kapat',
      editTitle: 'Müşteriyi düzenle',
      editDescription: 'Müşteri bilgilerini güncelleyin.',
      inviteTitle: 'Müşteriyi davet et',
      inviteDescription: 'Müşteri portalı erişimini paylaşın.',
      save: 'Değişiklikleri kaydet',
      copy: 'Bağlantıyı kopyala'
    },
    payments: {
      title: 'Ödemeler',
      description: 'Etkin marka için işlenen ödemeler.',
      buildReport: 'Rapor Oluştur',
      editColumns: 'Sütunları Düzenle',
      toggleColumns: 'Sütunları Göster/Gizle',
      successful: 'Başarılı ödemeler',
      paymentVolume: 'Ödeme hacmi',
      failed: 'Başarısız ödemeler',
      currentPage: 'Geçerli sayfa',
      status: 'Durum',
      statuses: {
        succeeded: 'Başarılı',
        failed: 'Başarısız',
        cancelled: 'İptal edildi',
        processing: 'İşleniyor',
        requiresCustomerAction: 'Müşteri işlemi gerekiyor',
        requiresMerchantAction: 'Satıcı işlemi gerekiyor',
        requiresPaymentMethod: 'Ödeme yöntemi gerekiyor',
        requiresConfirmation: 'Onay gerekiyor',
        requiresCapture: 'Tahsilat gerekiyor',
        partiallyCaptured: 'Kısmen tahsil edildi',
        partiallyCapturedAndCapturable: 'Kısmen tahsil edildi, kalan tutar tahsil edilebilir'
      },
      statusDescriptions: {
        succeeded: 'Ödeme başarıyla tamamlandı.',
        failed: 'Ödeme denemesi reddedildi ve müşteriden tahsilat yapılmadı.',
        cancelled: 'Ödeme tamamlanmadan iptal edildi.',
        processing: 'Ödeme, ödeme sağlayıcısına gönderildi ve onay bekliyor.',
        requiresCustomerAction: 'Müşterinin ek bir doğrulama adımını tamamlaması gerekiyor.',
        requiresMerchantAction:
          'Ödemenin devam edebilmesi için satıcının bir işlem yapması gerekiyor.',
        requiresPaymentMethod:
          'Ödeme oluşturuldu ancak tahsil edilmedi. Müşteri ödeme yöntemini eklememiş veya ödeme adımını tamamlamamış olabilir.',
        requiresConfirmation: 'Ödemenin devam edebilmesi için onay bekleniyor.',
        requiresCapture: 'Ödeme onaylandı ve tamamlanmadan önce tahsilat bekliyor.',
        partiallyCaptured: 'Ödemenin yalnızca bir bölümü tahsil edildi.',
        partiallyCapturedAndCapturable:
          'Ödemenin bir bölümü tahsil edildi. Kalan tutar tahsil edilebilir.'
      },
      statusDescriptionFallback: 'Bu ödeme durumu için ayrıntılı açıklama bulunmuyor.',
      paymentStatusDescription: '{{status}} durumu açıklaması',
      openPaymentStatusDetails: '{{status}} durumundaki ödemenin ayrıntılarını aç',
      viewTransactionDetails: 'Detayları görmek için tıklayın',
      allStatuses: 'Tüm durumlar',
      amount: 'Tutar',
      paymentId: 'Ödeme kimliği',
      method: 'Ödeme yöntemi',
      pricingType: 'Fiyatlandırma Türü',
      customerEmail: 'Müşteri e-postası',
      date: 'Tarih',
      currency: 'Para Birimi',
      invoiceId: 'Fatura ID',
      digitalProductsDelivered: 'Dijital Ürünler Teslim Edildi',
      hasLicenseKey: 'Lisans Anahtarı Var',
      paymentProvider: 'Ödeme Sağlayıcısı',
      refundStatus: 'İade Durumu',
      disputeStatus: 'İtiraz Durumu',
      invoiceUrl: 'Fatura URL',
      yes: 'Evet',
      no: 'Hayır',
      openInvoice: 'Faturayı aç',
      reportEmpty: 'Rapor şu anda veri içermiyor.',
      noColumnsVisible: 'Ödemeleri görüntülemek için en az bir sütun seçin.',
      refund: 'İade',
      actions: 'İşlemler',
      initiateRefund: 'İade oluştur',
      refundConfirmTitle: 'Tam iade oluşturulsun mu?',
      refundConfirmDescription:
        '{{amount}} tutarındaki ödeme için tam iade oluşturulacak. Bu işlem geri alınamaz.',
      cancel: 'İptal',
      confirmRefund: 'İade oluştur',
      initiatingRefund: 'İade oluşturuluyor...',
      refundInitiated: 'İade oluşturuldu.',
      refundFailed: 'İade oluşturulamadı. Lütfen tekrar deneyin.',
      refundUnavailable: 'Bu ödeme için iade oluşturulamaz.',
      filters: 'Filtreler',
      filterBy: 'Filtrele:',
      searchCurrency: 'Para birimi ara',
      selectDateRange: 'Tarih aralığı seç',
      today: 'Bugün',
      yesterday: 'Dün',
      last7Days: 'Son 7 gün',
      last30Days: 'Son 30 gün',
      monthToDate: 'Bu ay',
      lastMonth: 'Geçen ay',
      yearToDate: 'Yıl başından itibaren',
      lastYear: 'Geçen yıl',
      clear: 'Temizle',
      clearAll: 'Tümünü temizle',
      apply: 'Uygula',
      reset: 'Sıfırla',
      sharePayment: 'Ödemeyi paylaş',
      shareOnSocial: 'Sosyal medyada paylaş',
      shareDescription: 'İndirip paylaşabileceğiniz bir ödeme duyurusu oluşturun.',
      shareThemes: 'Duyuru temaları',
      shareThemeOcean: 'Okyanus',
      shareThemeCitrus: 'Narenciye',
      paymentReceived: 'Ödeme alındı',
      verified: 'Doğrulandı',
      includeBusiness: 'Marka ve logoyu ekle',
      download: 'İndir',
      share: 'Paylaş',
      shareMessage: '{{amount}} tutarında bir ödeme alındı.',
      shareDownloaded: 'Ödeme kartı indirildi.',
      shareCopied: 'Ödeme metni kopyalandı.',
      shareFailed: 'Ödeme kartı paylaşılamadı.',
      type: 'Tür',
      oneTime: 'Tek seferlik',
      subscription: 'Abonelik',
      openPayment: '{{id}} ödemesini aç',
      page: 'Sayfa {{page}}',
      firstPage: 'İlk sayfaya git',
      previousPage: 'Önceki sayfaya git',
      nextPage: 'Sonraki sayfaya git',
      previous: 'Önceki',
      next: 'Sonraki',
      rowsPerPage: 'Sayfa başına satır',
      noPayments: 'Bu marka için ödeme bulunamadı.',
      brandNotConnected: 'Ödemeleri görmek için bir ödeme markası bağlayın.',
      loadError: 'Ödemeler yüklenemedi. Lütfen tekrar deneyin.',
      retry: 'Tekrar dene',
      backToPayments: 'Ödemeler',
      transactionDetails: 'İşlem ayrıntıları',
      chargedTo: 'Ödeyen',
      invoice: 'Fatura',
      paymentDetails: 'Ödeme ayrıntıları',
      paymentDate: 'Ödeme tarihi',
      paymentMethod: 'Ödeme Yöntemi',
      paymentType: 'Ödeme türü',
      settlementAmount: 'Hakediş tutarı',
      settlementTax: 'Hakediş vergisi',
      paymentMethodType: 'Ödeme Yöntemi Türü',
      cardInformation: 'Kart bilgileri',
      cardNetwork: 'Kart Ağı',
      cardLastFour: 'Kart Son Dört Hanesi',
      cardType: 'Kart türü',
      cardIssuingCountry: 'Kartın verildiği ülke',
      customerDetails: 'Müşteri ayrıntıları',
      customerId: 'Müşteri ID',
      customerName: 'Müşteri Adı',
      productCart: 'Kalemler',
      quantity: 'Adet',
      tax: 'Vergi',
      refundable: 'İade edilebilir',
      transactionReferences: 'İşlem referansları',
      businessId: 'Business ID',
      brandId: 'Marka ID',
      subscriptionId: 'Abonelik ID',
      paymentBreakdown: 'Ödeme dökümü',
      paymentBreakdownDescription:
        'Ödeme sağlayıcısından gelen tahsilat, vergi ve hakediş rakamları.',
      notAvailable: 'Mevcut değil',
      errorCode: 'Hata kodu',
      errorMessage: 'Hata mesajı',
      activityLog: 'İşlem geçmişi',
      activityLogDescription: 'Bu işlem için kaydedilen olayların geçmişi.',
      waitingForAuthentication: 'Müşteri doğrulaması bekleniyor',
      waitingForAuthenticationDescription:
        'Müşterinin ek bir doğrulama adımını tamamlaması gerekiyor.',
      paymentSucceeded: 'Ödeme başarılı',
      paymentSucceededDescription: 'Ödeme sağlayıcısı tarafından onaylandı.',
      paymentFailed: 'Ödeme başarısız',
      paymentFailedDescription: 'Ödeme tamamlanamadı.',
      failureReasons: {
        AUTHENTICATION_FAILURE: {
          description: 'Müşteri, bankasının 3DS doğrulamasını tamamlayamadı.',
          recommendedAction:
            'Müşteriden yeniden denemesini ve 3DS doğrulamasını tamamlamasını veya başka bir kart kullanmasını isteyin.'
        },
        AUTHENTICATION_REQUIRED: {
          description: 'Banka, işlemin tamamlanması için ek 3DS doğrulaması istiyor.',
          recommendedAction:
            'Müşteriden 3DS doğrulamasını tamamlamasını isteyin. Yenileme ödemelerinde müşterinin geri dönüp doğrulama yapması gerekir.'
        },
        AUTHENTICATION_TIMEOUT: {
          description: 'Müşteri tamamlayamadan doğrulama süresi doldu.',
          recommendedAction:
            'Müşteriden yeniden denemesini ve doğrulamayı bekletmeden tamamlamasını isteyin.'
        },
        CARD_DECLINED: {
          description: 'Kartı veren banka belirli bir neden bildirmeden işlemi reddetti.',
          recommendedAction:
            'Müşteriden yeniden denemesini, bankasıyla iletişime geçmesini veya başka bir kart kullanmasını isteyin.'
        },
        CARD_NOT_ACTIVATED: {
          description: 'Kart, kart sahibi tarafından henüz etkinleştirilmemiş.',
          recommendedAction:
            'Müşteriden kartını bankası aracılığıyla etkinleştirmesini ve ardından yeniden denemesini isteyin.'
        },
        CARD_VELOCITY_EXCEEDED: {
          description: 'Kısa süre içinde çok fazla işlem denendi.',
          recommendedAction:
            'Müşteriden bir süre bekleyip yeniden denemesini veya limitleri için bankasıyla iletişime geçmesini isteyin.'
        },
        CUSTOMER_CANCELLED: {
          description: 'Müşteri işlemi iptal etti.',
          recommendedAction: 'Müşteri hazır olduğunda ödeme adımını yeniden başlatabilir.'
        },
        DO_NOT_HONOR: {
          description: 'Kartı veren banka neden belirtmeden işlemi reddetti.',
          recommendedAction:
            'Bir süre sonra yeniden deneyin. Sorun sürerse müşteriden bankasıyla iletişime geçmesini veya başka bir ödeme yöntemi kullanmasını isteyin.'
        },
        EXPIRED_CARD: {
          description: 'Kartın son kullanma tarihi geçmiş.',
          recommendedAction: 'Müşteriden son kullanma tarihi geçerli bir kart kullanmasını isteyin.'
        },
        FRAUDULENT: {
          description: 'İşlem olası sahtecilik nedeniyle riskli bulunarak reddedildi.',
          recommendedAction:
            'Bu kartı yeniden denemeyin. Müşteriye genel bir ret mesajı gösterin ve başka bir ödeme yöntemi kullanmasını isteyin.'
        },
        GENERIC_DECLINE: {
          description: 'İşlem belirtilmeyen bir nedenle reddedildi.',
          recommendedAction:
            'Müşteriden bankasıyla iletişime geçmesini veya başka bir kart denemesini isteyin.'
        },
        INCORRECT_CVC: {
          description: 'Girilen CVC kodu yanlış.',
          recommendedAction: 'Müşteriden doğru CVC kodunu girmesini isteyin.'
        },
        INCORRECT_NUMBER: {
          description: 'Kart numarası yanlış girildi.',
          recommendedAction: 'Müşteriden kart numarasını yeniden girmesini isteyin.'
        },
        INSUFFICIENT_FUNDS: {
          description: 'Hesapta işlemi tamamlamak için yeterli bakiye yok.',
          recommendedAction:
            'Müşteriden başka bir ödeme yöntemi kullanmasını veya yeterli bakiye olduğunda yeniden denemesini isteyin.'
        },
        INVALID_ACCOUNT: {
          description: 'Girilen hesap bilgileri geçersiz.',
          recommendedAction:
            'Müşteriden bankasıyla iletişime geçmesini veya başka bir kart kullanmasını isteyin.'
        },
        INVALID_AMOUNT: {
          description: 'Banka işlem tutarını reddetti.',
          recommendedAction: 'Tutarı ve satın alma limitlerini müşteriyle birlikte kontrol edin.'
        },
        INVALID_CARD_NUMBER: {
          description: 'Kart numarasının biçimi geçersiz.',
          recommendedAction: 'Müşteriden geçerli bir kart numarası girmesini isteyin.'
        },
        INVALID_CARD_OWNER: {
          description: 'Kart sahibinin adı geçersiz.',
          recommendedAction: 'Müşteriden kart sahibi adını düzeltmesini isteyin.'
        },
        INVALID_CVC: {
          description: 'CVC kodunun biçimi geçersiz.',
          recommendedAction: 'Müşteriden geçerli bir CVC kodu girmesini isteyin.'
        },
        INVALID_EXPIRY_YEAR: {
          description: 'Kartın son kullanma yılı geçersiz.',
          recommendedAction: 'Müşteriden geçerli bir son kullanma tarihi girmesini isteyin.'
        },
        INVALID_PIN: {
          description: 'Girilen PIN yanlış.',
          recommendedAction: 'Müşteriden doğru PIN bilgisini girmesini isteyin.'
        },
        INVALID_REQUEST: {
          description: 'İşlem isteğinde geçersiz veriler var.',
          recommendedAction:
            'Ödeme isteği alanlarını kontrol edip geçerli verilerle yeniden gönderin.'
        },
        INVALID_UPI_ID: {
          description: 'Girilen UPI kimliği geçersiz.',
          recommendedAction: 'Müşteriden geçerli bir UPI kimliği girmesini isteyin.'
        },
        LIMIT_EXCEEDED: {
          description: 'İşlem kart veya hesap limitini aşıyor.',
          recommendedAction:
            'Müşteriden limitler için bankasıyla iletişime geçmesini veya başka bir yöntem kullanmasını isteyin.'
        },
        LIVE_MODE_TEST_CARD: {
          description: 'Canlı modda test kartı kullanıldı.',
          recommendedAction:
            'Gerçek bir kart kullanın. Test kartları canlı modda her zaman başarısız olur.'
        },
        LOST_CARD: {
          description: 'Kart kayıp olarak bildirilmiş.',
          recommendedAction:
            'Yeniden denemeyin. Müşteriye genel bir ret mesajı gösterin ve başka bir kart kullanmasını isteyin.'
        },
        MANDATE_INVALID: {
          description: 'Ödeme talimatı geçersiz.',
          recommendedAction: 'Müşteriden ödeme talimatını yeniden oluşturmasını isteyin.'
        },
        MANDATE_REQUIRED: {
          description: 'Bu işlem için ödeme talimatı gerekiyor.',
          recommendedAction:
            'Tahsilattan önce bir ödeme talimatı oluşturun ve müşteriden onaylamasını isteyin.'
        },
        MANDATE_REQUIRED_SYSTEM: {
          description: 'Bu işlem türü için gerekli ödeme talimatı oluşturulmamış.',
          recommendedAction: 'Tahsilattan önce ödeme talimatı kurulumunu tamamlayın.'
        },
        NETWORK_ERROR: {
          description: 'İşlem sırasında bir ağ hatası oluştu.',
          recommendedAction: 'Kısa bir süre bekledikten sonra ödemeyi yeniden deneyin.'
        },
        NETWORK_TIMEOUT: {
          description: 'Ağ isteği zaman aşımına uğradı.',
          recommendedAction: 'Kısa bir süre bekledikten sonra ödemeyi yeniden deneyin.'
        },
        ORDER_ALREADY_EXISTS: {
          description: 'Bu işlem için daha önce bir sipariş oluşturulmuş.',
          recommendedAction:
            'Yeniden denemeden önce mevcut siparişin durumunu kontrol edin. Sorun sürerse destek ekibiyle iletişime geçin.'
        },
        ORDER_CREATION_FAILED: {
          description: 'İşleme ait sipariş oluşturulamadı.',
          recommendedAction:
            'Ödemeyi yeniden deneyin. Sorun sürerse destek ekibiyle iletişime geçin.'
        },
        PAYMENT_METHOD_PROVIDER_DECLINED: {
          description: 'Ödeme yöntemi sağlayıcısı işlemi reddetti.',
          recommendedAction:
            'Müşteriden sağlayıcısıyla iletişime geçmesini veya başka bir ödeme yöntemi kullanmasını isteyin.'
        },
        PAYMENT_METHOD_UNSUPPORTED: {
          description: 'Seçilen ödeme yöntemi bu işlemde desteklenmiyor.',
          recommendedAction: 'Müşteriden desteklenen bir ödeme yöntemi kullanmasını isteyin.'
        },
        PICKUP_CARD: {
          description:
            'Kart, kayıp veya çalıntı bildirimi nedeniyle el konulacak olarak işaretlenmiş.',
          recommendedAction:
            'Yeniden denemeyin. Müşteriye genel bir ret mesajı gösterin ve başka bir kart kullanmasını isteyin.'
        },
        PROCESSING_ERROR: {
          description: 'İşlem gerçekleştirilirken bir hata oluştu.',
          recommendedAction:
            'Ödemeyi yeniden deneyin. Sorun sürerse müşteriden bankasıyla iletişime geçmesini isteyin.'
        },
        PROVIDER_UNSUPPORTED: {
          description: 'Ödeme sağlayıcısı bu işlem türünü desteklemiyor.',
          recommendedAction: 'Müşteriden başka bir ödeme yöntemi kullanmasını isteyin.'
        },
        REENTER_TRANSACTION: {
          description: 'İşlemin yeniden girilmesi gerekiyor.',
          recommendedAction: 'Müşteriden ödemeyi yeniden denemesini isteyin.'
        },
        REVOCATION_OF_AUTHORIZATION: {
          description: 'Kart sahibi bu ödeme için verdiği yetkiyi iptal etti.',
          recommendedAction: 'Müşteriden başka bir ödeme yöntemi kullanmasını isteyin.'
        },
        STOLEN_CARD: {
          description:
            'Kart çalıntı olarak bildirilmiş veya kayıp ya da çalıntı şüphesiyle kısıtlanmış.',
          recommendedAction:
            'Yeniden denemeyin. Müşteriye genel bir ret mesajı gösterin ve başka bir kart kullanmasını isteyin.'
        },
        SUBSCRIPTION_NOT_ACTIVE: {
          description: 'Abonelik aktif olmadığı için yinelenen tahsilat gerçekleştirilemedi.',
          recommendedAction:
            'Yeniden tahsilat yapmadan önce ödeme yöntemini güncellemek gibi bir işlemle aboneliği yeniden etkinleştirin.'
        },
        TRANSACTION_NOT_ALLOWED: {
          description: 'Banka bu kartta ilgili işlem türüne izin vermiyor.',
          recommendedAction:
            'Bir süre sonra yeniden deneyin. Sorun sürerse müşteriden bankasıyla iletişime geçmesini veya başka bir kart kullanmasını isteyin.'
        },
        TRANSACTION_NOT_APPROVED: {
          description:
            'Kart sahibi, Hindistan ödeme talimatı kurallarına tabi yinelenen ödemeyi onaylamadı.',
          recommendedAction:
            'Yeniden denemeyin. Müşteriden ödemeyi bankası aracılığıyla onaylamasını veya başka bir kart kullanmasını isteyin.'
        },
        TRY_AGAIN_LATER: {
          description: 'Banka işlemin daha sonra yeniden denenmesini istedi.',
          recommendedAction: 'Ödemeyi daha sonra yeniden deneyin.'
        },
        UNKNOWN_ERROR: {
          description: 'Bilinmeyen bir hata oluştu.',
          recommendedAction:
            'Ödemeyi yeniden deneyin. Sorun sürerse destek ekibiyle iletişime geçin.'
        }
      },
      lifecycle: 'Ödeme yaşam döngüsü',
      lifecycleDescription: 'Ödeme kaydından türetilen olaylar.',
      initiated: 'Ödeme başlatıldı',
      initiatedDescription: 'Ödeme oluşturuldu ve henüz tahsil edilmedi.',
      statusUpdated: 'Durum güncellendi',
      paymentError: 'Ödeme hatası',
      copied: 'Panoya kopyalandı',
      copyFailed: 'ID kopyalanamadı'
    },
    workspaces: {
      title: 'Çalışma Alanları',
      description: 'Çalışma alanlarınızı yönetin ve aralarında geçiş yapın'
    },
    verification: {
      metadataTitle: 'Panel: Doğrulama',
      title: 'Doğrulama',
      description: 'Hesap doğrulama adımlarını tamamlayın ve doğrulama tipinizi yönetin.'
    },
    team: {
      title: 'Ekip Yönetimi',
      description:
        'Çalışma alanı ekibinizi, üyelerinizi, rollerinizi, güvenlik ayarlarınızı ve daha fazlasını yönetin.'
    },
    collections: {
      toggleColumns: 'Sütunları Göster/Gizle',
      title: 'Koleksiyonlar',
      create: 'Koleksiyon Oluştur',
      editColumns: 'Sütunları Düzenle',
      all: 'Tüm Koleksiyonlar',
      active: 'Aktif Koleksiyonlar',
      archived: 'Arşivlenmiş Koleksiyonlar',
      name: 'Ad',
      id: 'Koleksiyon Kimliği',
      products: 'Ürünler',
      productCount: 'Koleksiyondaki Ürün Sayısı',
      createdAt: 'Oluşturulma Tarihi',
      paymentLink: 'Ödeme Bağlantısı',
      share: 'Paylaş',
      edit: 'Düzenle',
      copy: 'Koleksiyonu Kopyala',
      archiveAction: 'Arşivle',
      archiveSuccess: 'Koleksiyon arşivlendi.',
      archiveError: 'Koleksiyon arşivlenemedi.',
      archiveConfirmTitle: '{{name}} koleksiyonunu arşivlemek istediğinize emin misiniz?',
      archiveConfirmDescription:
        'Bu koleksiyon müşterileriniz için erişilemez hale gelir. Mevcut satın alımları etkilemez.',
      restoreAction: 'Arşivden çıkar',
      restoreSuccess: 'Koleksiyon arşivden çıkarıldı.',
      restoreError: 'Koleksiyon arşivden çıkarılamadı.',
      rowsPerPage: 'Sayfa başına satır',
      viewing: 'Görüntüleniyor ({{from}} - {{to}})',
      viewArchived: 'Arşivlenmiş koleksiyonları görüntüle',
      backToCollections: 'Koleksiyonlara dön',
      description: 'Açıklama',
      brand: 'Marka',
      selectBrand: 'Marka seçin',
      productsDescription: 'Müşterilerin bu koleksiyondan satın alabileceği ürünleri ekleyin.',
      addProducts: 'Ürün Ekle',
      createCheckoutGroup: 'Ödeme grubu oluştur',
      deleteGroup: 'Grubu sil',
      editProduct: 'Düzenle',
      duplicateProduct: 'Çoğalt',
      removeProduct: 'Kaldır',
      emptyGroup: 'Bu gruba ürün ekleyin.',
      emptyGroupError:
        'Koleksiyon oluşturulmadan önce tüm ödeme gruplarına en az bir ürün ekleyin.',
      productAlreadyInCollection:
        "'{{productId}}' ürünü zaten '{{collectionId}}' aktif koleksiyonunda bulunuyor.",
      productAlreadyInCollectionGeneric:
        'Seçilen ürünlerden biri veya birkaçı zaten aktif bir koleksiyonda bulunuyor.',
      restoreProductConflict:
        "Arşivden çıkarmaya çalıştığınız '{{archivedCollectionId}}' koleksiyonundaki '{{productId}}' ürünü zaten aktif olan '{{activeCollectionId}}' koleksiyonunun içerisinde.",
      atLeastOneEnabledProduct: 'En az bir ürün aktif kalmalıdır.',
      atLeastOneProduct: 'Koleksiyonu oluşturmadan önce en az bir ürün ekleyin.',
      atLeastOneEnabledGroup: 'En az bir ödeme grubu aktif kalmalıdır.',
      selectProducts: 'Ürünleri seçin',
      selectProductsDescription: 'Koleksiyona eklemek istediğiniz ürünleri seçin.',
      selectProduct: 'Ürün seçin',
      addSelectedProducts: 'Ürünleri ekle',
      noProducts: 'Eklenebilecek ürün bulunamadı.',
      empty: 'Ürünlerinizi düzenlemek için bir koleksiyon oluşturun.',
      newTitle: 'Yeni Koleksiyon',
      newDescription: 'Kataloğunuza yeni bir koleksiyon ekleyin.',
      details: 'Koleksiyon Detayları',
      detailsDescription: 'Koleksiyonunuzu adlandırın ve bağlı olduğu markayı seçin.',
      namePlaceholder: 'Koleksiyon adını girin',
      descriptionPlaceholder: 'Koleksiyon için kısa bir açıklama girin',
      mediaDescription: 'Medya ve Açıklama',
      mediaDescriptionHint:
        'Koleksiyonunuzu tanıtmak için görsel ve müşteriye gösterilecek açıklama ekleyin.',
      productDescription: 'Ürün Açıklaması',
      productImage: 'Ürün Görseli',
      productImageHint:
        'Bu görsel ödeme sayfasında ve faturalarda koleksiyon görseli olarak kullanılacaktır.',
      uploadImage: 'Yüklemek için tıklayın veya sürükleyip bırakın',
      imageRequirements: 'PNG veya JPG (en fazla 5 MB), önerilen oran 1:1',
      upgradeDowngrade: 'Yükseltme ve Düşürme Davranışı',
      upgradeDowngradeHint: 'Bu koleksiyon için işletme varsayılanlarını değiştirin.',
      inheritImmediatelyDescription: 'Müşteri yeni plana hemen geçer.',
      immediatelyDescription: 'Müşteri yeni plana hemen geçer.',
      nextBillingDateDescription:
        'Müşteri bir sonraki fatura tarihine kadar mevcut planında kalır, ardından yeni plana geçer.',
      inheritNextBillingDateDescription:
        'Müşteri bir sonraki fatura tarihine kadar mevcut planında kalır, ardından yeni plana geçer.',
      inheritDifferenceDescription:
        'Yalnızca yeni plan ile mevcut plan arasındaki fiyat farkını tahsil edin.',
      proratedImmediatelyDescription:
        'Mevcut fatura döngüsünde kalan süreye göre hesaplanan orantılı tutarı hemen tahsil edin.',
      fullImmediatelyDescription: 'Yeni planın tam ücretini hemen tahsil edin.',
      differenceImmediatelyDescription:
        'Yalnızca yeni plan ile mevcut plan arasındaki fiyat farkını tahsil edin.',
      doNotBillDescription:
        'Şimdi herhangi bir ücret tahsil etmeyin. Düzeltme bir sonraki faturaya uygulanır.',
      inheritApplyChangeDescription:
        'Ödeme başarısız olsa bile müşteriyi yeni plana geçirin. Tutarı daha sonra tahsil edebilirsiniz.',
      preventChangeDescription: 'Ödeme başarısız olursa müşteriyi mevcut planında tutun.',
      applyChangeDescription:
        'Ödeme başarısız olsa bile müşteriyi yeni plana geçirin. Tutarı daha sonra tahsil edebilirsiniz.',
      onUpgrade: 'Yükseltmede',
      onDowngrade: 'Düşürmede',
      whenPlanStarts: 'Yeni plan ne zaman başlasın',
      howCharged: 'Müşteriden nasıl ücret alınsın',
      paymentFails: 'Müşterinin ödemesi başarısız olursa',
      inheritImmediately: 'İşletmeden devral · Hemen',
      inheritNextBillingDate: 'İşletmeden devral · Sonraki fatura tarihinde',
      inheritDifference: 'İşletmeden devral · Farkı hemen al',
      inheritApplyChange: 'İşletmeden devral · Plan değişikliğini uygula',
      immediately: 'Hemen',
      nextBillingDate: 'Sonraki fatura tarihi',
      proratedImmediately: 'Orantılı olarak hemen',
      fullImmediately: 'Tamamını hemen',
      differenceImmediately: 'Farkı hemen al',
      doNotBill: 'Faturalandırma',
      preventChange: 'Plan değişikliğini engelle',
      applyChange: 'Plan değişikliğini uygula',
      preview: 'Önizleme',
      previewDescription:
        'Ödeme bağlantısına tıklandığında müşterilerinizin göreceği sayfayı inceleyin.',
      previewEmpty: 'Koleksiyonu önizlemek için ürün ekleyin.',
      noProductsSelected: 'Müşterilerin satın alabileceği ürünleri ekleyin.',
      required: 'Koleksiyon adı ve marka zorunludur.',
      nameRequired: 'Koleksiyon adı zorunludur.',
      brandRequired: 'Marka zorunludur.',
      loadError: 'Koleksiyonlar yüklenemedi.',
      productsLoadError: 'Ürünler yüklenemedi.',
      brandsLoadError: 'Markalar yüklenemedi. Lütfen tekrar deneyin.',
      saveError: 'Koleksiyon oluşturulamadı.'
    },
    billing: {
      metadataTitle: 'Panel: Faturalandırma',
      title: 'Faturalandırma ve Planlar',
      description: '{{name}} için aboneliğinizi ve kullanım limitlerinizi yönetin',
      noOrganizationTitle: 'İşletme Seçilmedi',
      noOrganizationDescription:
        'Faturalandırma bilgilerini görmek için lütfen bir işletme seçin veya oluşturun.',
      info: 'Planlar ve abonelikler Clerk Billing üzerinden yönetilir. Özelliklerin ve daha yüksek limitlerin kilidini açmak için bir plana abone olun.',
      availablePlans: 'Mevcut Planlar',
      availablePlansDescription: 'İşletmenizin ihtiyaçlarına uygun bir plan seçin'
    },
    notifications: {
      metadataTitle: 'Panel: Bildirimler',
      title: 'Bildirimler',
      description: 'Tüm bildirimlerinizi görüntüleyin ve yönetin.',
      markAllAsRead: 'Tümünü okundu işaretle',
      empty: 'Bildirim yok',
      emptyYet: 'Henüz bildirim yok',
      newCount: '{{count}} yeni',
      markAsReadError: 'Bildirim okundu olarak işaretlenemedi.',
      markAllAsReadError: 'Bildirimler okundu olarak işaretlenemedi.'
    },
    icons: {
      metadataTitle: 'Panel: İkonlar',
      title: 'İkonlar',
      browseTabler: 'Tabler İkonları',
      searchPlaceholder: 'İkon ara...',
      noResults: '"{{query}}" ile eşleşen ikon bulunamadı'
    },
    forms: {
      basicMetadataTitle: 'Panel: Temel Form',
      basicTitle: 'Temel Form',
      basicDescription: 'Tüm alan tiplerini içeren kapsamlı bir form demosu.',
      multiStepMetadataTitle: 'Panel: Çok Adımlı Form',
      multiStepTitle: 'Çok Adımlı Form',
      multiStepDescription: 'Çok adımlı sihirbaz form deseni.',
      advancedMetadataTitle: 'Panel: Gelişmiş Form Desenleri',
      advancedTitle: 'Gelişmiş Form Desenleri',
      advancedDescription:
        'Bağlantılı alanlar, asenkron doğrulama, dinamik satırlar, iç içe nesneler, alanlar arası doğrulama ve form seviyesi hatalar.',
      sheetMetadataTitle: 'Panel: Sheet Form',
      sheetTitle: 'Sheet ve Dialog Formları',
      sheetDescription: 'Harici gönder butonları ile sheet ve dialog içindeki form desenleri.'
    }
  },
  infoSidebar: {
    title: 'Dokümantasyon',
    gettingStarted: 'Başlangıç',
    gettingStartedDescription: 'Bu uygulamaya nasıl başlayacağınızı öğrenin.',
    installationGuide: 'Kurulum Rehberi'
  },
  notifications: {
    justNow: 'Az önce',
    items: {
      teamJoined: {
        title: 'Yeni ekip üyesi katıldı',
        body: 'Sarah Connor, Engineering çalışma alanına katıldı.',
        action: 'Çalışma alanını görüntüle'
      },
      productAdded: {
        title: 'Yeni ürün eklendi',
        body: 'Kataloğa "Dashboard Pro" adında yeni bir ürün eklendi.',
        action: 'Ürünleri görüntüle'
      },
      billingUpdated: {
        title: 'Faturalandırma dönemi güncellendi',
        body: 'Pro planınız yenilendi. Bir sonraki fatura 24 Nisan 2026 tarihinde.',
        action: 'Faturalandırmayı görüntüle'
      },
      taskAssigned: {
        title: 'Size görev atandı',
        body: 'Overview panosunda size "Update dashboard analytics" görevi atandı.',
        action: 'Overview sayfasını aç'
      },
      messageAlex: {
        title: "Alex'ten yeni mesaj",
        body: 'Alex size bir mesaj gönderdi: "Hey, can we sync on the overview dashboard?"',
        action: 'Overview sayfasını aç'
      }
    }
  },
  languageSwitcher: {
    currentLocale: 'Geçerli dil'
  },
  orgSwitcher: {
    loading: 'İşletme',
    switching: 'Seçili işletme {{name}} olarak değiştiriliyor...',
    organizations: 'İşletmeler',
    createOrganization: 'İşletme oluştur',
    getStarted: 'Başlayın',
    organization: 'İşletme',
    addOrganization: 'İşletme ekle'
  },
  onboarding: {
    details: {
      title: 'Tanıştığımıza memnun oldum.',
      description:
        'Hakede hesabınızı kurmak ve ilk işletmenizi oluşturmak için zorunlu bilgileri tamamlayın.'
    },
    fields: {
      firstName: 'Ad',
      lastName: 'Soyad',
      businessName: 'İşletme adı',
      websiteUrl: 'Web sitesi URL’si',
      productCategory: 'Ürün kategorisi',
      country: 'Nerede bulunuyorsunuz?',
      referralSource: 'Bizi nereden duydunuz?'
    },
    placeholders: {
      firstName: 'Ahmet',
      lastName: 'Yılmaz',
      businessName: 'Acme',
      websiteUrl: 'www.siteniz.com',
      productCategory: 'Bir ürün kategorisi seçin',
      country: 'Bir ülke seçin',
      referralSource: 'Bir kaynak seçin'
    },
    productCategories: {
      'saas-ai-digital-products': 'SaaS/AI veya dijital ürünler',
      'education-technology': 'Eğitim teknolojisi',
      services: 'Hizmetler',
      'financial-services': 'Finansal hizmetler',
      'physical-products': 'Fiziksel ürünler',
      gaming: 'Oyun',
      marketplace: 'Pazar yeri',
      other: 'Diğer'
    },
    referralSources: {
      'twitter-x': 'Twitter/X',
      linkedin: 'LinkedIn',
      reddit: 'Reddit',
      'google-search': 'Google Arama',
      chatgpt: 'ChatGPT',
      perplexity: 'Perplexity',
      youtube: 'YouTube',
      instagram: 'Instagram',
      tiktok: 'TikTok',
      rednote: 'RedNote',
      'friend-referral': 'Birisi tavsiye etti'
    },
    legal: {
      title: 'Yasal uyarı',
      supportedTitle: 'Desteklenen kullanım alanları',
      supportedDescription:
        'SaaS ve AI ürünleri, dijital ürünler, kurslar ve öğrenim materyalleri, şablonlar, ek ürünler ve benzeri teklifler.',
      restrictedTitle: 'Desteklenmeyen kullanım alanları',
      restrictedDescription:
        'Fiziksel ürünler, hizmetler, oyun veya kısıtlı iş kategorilerimizde yer alan herhangi bir faaliyet.',
      regionsTitle: 'Desteklenmeyen bölgeler',
      regionsDescription:
        'Politikalarımızda belirtilen kısıtlı ülkeler veya bölgelerdeki satıcıları desteklemiyoruz.',
      acceptance:
        'Yukarıdaki kısıtlamaları okudum ve anladım; Hakede satıcı politikalarını, hizmet şartlarını ve gizlilik politikasını kabul ediyorum.'
    },
    actions: {
      back: 'Geri dön',
      continue: 'Devam et',
      createAccount: 'Hesap oluştur',
      creating: 'Oluşturuluyor...'
    },
    validation: {
      firstNameRequired: 'Lütfen adınızı girin.',
      lastNameRequired: 'Lütfen soyadınızı girin.',
      businessNameRequired: 'Lütfen işletme adınızı girin.',
      websiteUrlRequired: 'Lütfen web sitesi URL’nizi girin.',
      websiteUrlInvalid: 'Lütfen geçerli bir web sitesi URL’si girin.',
      productCategoryRequired: 'Lütfen ürün kategorinizi seçin.',
      countryRequired: 'Lütfen ülkenizi seçin.',
      referralSourceRequired: 'Lütfen bizi nereden duyduğunuzu seçin.',
      legalConsentRequired: 'Devam etmeden önce yasal uyarıyı onaylamalısınız.',
      submitFailed: 'Onboarding şu anda tamamlanamadı. Lütfen tekrar deneyin.'
    }
  },
  verification: {
    banner:
      'Canlı ödemeleri ve ödemeleri etkinleştirmek için doğrulamayı tamamlayın. İncelemelerin çoğu 72 saat içinde sonuçlanır.',
    businessTypeLocked:
      '{{businessType}} Değiştirmek isterseniz lütfen destek ile iletişime geçin.',
    status: {
      unverified: 'Hesabınız şu anda doğrulanmamış durumda.'
    },
    caseStatuses: {
      statusLabel: 'Başvuru durumu',
      reason: 'Açıklama',
      pending: 'İnceleniyor',
      pendingTitle: 'Başvurunuz inceleniyor',
      pendingHint:
        'Başvurunuz inceleme sırasındadır. İncelemelerin çoğu 72 saat içinde tamamlanır.',
      changes_requested: 'Değişiklik gerekli',
      changes_requestedTitle: 'Başvurunuz için düzenleme gerekli',
      changes_requestedHint:
        'İnceleme sonucunda bazı bilgileri düzenleyip başvurunuzu tekrar göndermeniz gerektiğine karar verdik.',
      approved: 'Onaylandı',
      approvedTitle: 'Bu doğrulama olumlu sonuçlandı',
      approvedHint:
        'Bu aşamayı başarıyla tamamladınız. Bu doğrulama için başka işlem yapmanız gerekmiyor.',
      rejected: 'Reddedildi',
      rejectedTitle: 'Bu doğrulama olumsuz sonuçlandı',
      rejectedHint:
        'Bu başvuru doğrulama koşullarını karşılamadığı için kapatıldı. Bu aşama için yeniden başvuru yapılamaz. İtiraz için compliance@hakede.com ile iletişime geçebilirsiniz.',
      withdrawn: 'Geri çekildi',
      superseded: 'Geçersiz'
    },
    selector: {
      title: 'Önce temel bilgilerle başlayalım',
      description:
        'Doğrulamayı size uygun hale getirebilmemiz için nasıl çalıştığınızı bize anlatın ve yapınıza en uygun seçeneği seçin.',
      question: 'Bireysel misiniz yoksa kayıtlı bir işletme mi?'
    },
    businessTypes: {
      individual: {
        title: 'Bireysel',
        selected: 'Başvuruya bireysel hesap olarak devam ediyorsunuz.',
        points: {
          1: 'İçerik üreticisi veya şahıs işletmesi olarak faaliyet gösteriyorsunuz.',
          2: 'Ödemeler ve ödemeler size kişisel olarak bağlıdır.',
          3: 'Şirket kaydınız veya işletme vergi numaranız yok.'
        }
      },
      'registered-business': {
        title: 'Kayıtlı işletme',
        selected: 'Başvuruya kayıtlı bir işletme olarak devam ediyorsunuz.',
        points: {
          1: 'İşletmeniz resmi olarak kayıtlıdır.',
          2: 'Şirket vergi numaranız veya resmi kayıt bilginiz vardır.',
          3: 'Müşterilere şirket adınızla fatura kesiyorsunuz.'
        }
      }
    },
    steps: {
      title: 'Doğrulamanızı tamamlayalım',
      description: 'Hakede üzerinden ödeme almaya başlamadan önce bu adımları tamamlayın.',
      reviewTitle: 'Doğrulamanız inceleniyor',
      reviewDescription:
        'İnceleme 72 saate kadar sürebilir. Sonuçlandığında sizi bilgilendireceğiz.',
      completedTitle: 'Canlı ödemeler aktif',
      completedDescription: 'Artık ödeme alabilirsiniz. Doğrulamanız tamamlandı.'
    },
    stepItems: {
      productInformation: {
        title: 'Ürün Bilgileri',
        description:
          'Ödemenizi almaya hazır olmanız için ürününüz hakkında bilgi verin. Yaklaşık 2 dakika sürer.'
      },
      identityVerification: {
        title: 'Kimlik Doğrulama',
        description:
          'Kimliğinizin gerçekten size ait olduğunu, kimlik belgeniz ve bir selfie ile hızlı şekilde doğrulayın.'
      },
      businessVerification: {
        title: 'İşletme Doğrulama',
        description:
          'İşletmenizi doğrulayabilmemiz için şirket bilgilerinizi ve kayıt belgelerinizi paylaşın.'
      },
      bankVerification: {
        title: 'Banka Doğrulama',
        description:
          'Ödemelerinizi almak istediğiniz banka hesabını ekleyin ve hesabın doğrulanmış kimliğiniz veya işletmenizle eşleştiğinden emin olun.'
      }
    },
    requirements: {
      ariaLabel: 'Gerekli olanları göster',
      title: 'Gerekli olanlar',
      subtitle: 'Formu açmadan önce bunları hazır edin',
      items: {
        productInformation: {
          1: 'Müşterilerin ürününüzü satın aldığı web sitesi veya uygulama URL’niz',
          2: 'Ne sattığınıza dair kısa açıklama',
          3: 'Nasıl teslim ettiğiniz (anında indirme, e-posta, abonelik vb.)',
          4: 'Ödemeleri nasıl almak istediğiniz (ödeme bağlantıları, API veya ödeme sayfası)',
          5: 'Varsa mevcut ödeme sağlayıcınız'
        },
        identityVerification: {
          1: 'Devlet tarafından verilmiş fotoğraflı bir kimlik belgesi (pasaport, ehliyet vb.)',
          2: 'Hızlı bir selfie için kameralı bir cihaz',
          3: 'Kimliğinizde yer alan yasal adınız'
        },
        businessVerification: {
          1: 'Tescilli şirket adınız ve kayıt numaranız',
          2: 'Kuruluş belgeniz (veya benzeri kayıt belgesi)',
          3: 'Vergi numaranız ve destekleyici bir vergi belgesi',
          4: 'Yöneticiler ve nihai faydalanıcılar için kimlik belgeleri'
        },
        bankVerification: {
          1: 'Doğrulanmış kimliğiniz veya işletmenizle eşleşen bir hesap adı',
          2: 'Hesap numaranız, IBAN ya da yerel karşılığı',
          3: 'Banka kodunuz, SWIFT/BIC veya IFSC (ülkenize bağlı olarak)',
          4: 'Ödeme para biriminiz ve iş adresiniz',
          5: 'Hesabı doğrulamak için kullanabileceğimiz bir telefon numarası'
        }
      }
    },
    actions: {
      edit: 'Düzenle',
      start: 'Doğrulamayı başlat',
      continue: 'Devam et',
      saving: 'Kaydediliyor...',
      review: 'İncele',
      submit: 'Gönder'
    },
    productForm: {
      title: 'Ürün Bilgileri',
      description:
        'Ödemenizi almaya hazır olmanız için ürününüz hakkında bilgi verin. Yaklaşık 2 dakika sürer.',
      fields: {
        websiteUrls: 'Müşterilerin ürününüzü satın aldığı veya eriştiği web sitesi(leri) belirtin.',
        productDescription: 'Ürününüzün ne yaptığını kısaca anlatın',
        productCategory: 'Ürününüzü en iyi hangi kategori tanımlar?',
        fulfilment: 'Müşteriler ürünü ödemeden sonra nasıl alır? (Uygun olanların hepsini seçin.)',
        fulfilmentDetails: 'Teslimat akışını kısaca açıklayın',
        deliveryModel: 'Ürününüz veya hizmetinizin sunulma şeklini en iyi hangi seçenek tanımlar?',
        riskFlags:
          'Ürününüz aşağıdakilerden herhangi birini içeriyor mu? (Uygun olanların hepsini seçin.)',
        integrations: 'Hakede ile nasıl entegre etmeyi planlıyorsunuz?',
        acquisition: 'Müşteri edinimini nasıl yapıyorsunuz?',
        acquisitionDetails: 'Edinim stratejinizi belirtin',
        socialUrls: 'Sosyal Medya Bağlantıları (Ürün ve Kurucu)',
        productStage: 'Ürününüz ne aşamada?',
        paymentProvider:
          'Şu anda hangi ödeme platformunu kullanıyorsunuz? Hiç kullanmıyorsanız olmadığını belirtin.'
      },
      placeholders: {
        productDescription: 'Örn. Hakede, dijital ürünler için ödeme altyapısı sağlar.',
        selectCategory: 'Kategori seçin',
        fulfilmentDetails: 'Teslimat akışını kısaca açıklayın',
        selectDeliveryModel: 'Seviye seçin',
        acquisitionOther: 'Edinim stratejinizi belirtin',
        selectProductStage: 'Ürün aşamasını seçin',
        paymentProvider: 'Örn. NONE, Stripe, iyzico'
      },
      categories: {
        saas: 'SaaS / AI veya dijital ürünler',
        education: 'Eğitim teknolojisi',
        services: 'Hizmetler',
        financial: 'Finansal hizmetler',
        physical: 'Fiziksel ürünler',
        gaming: 'Oyun',
        marketplace: 'Pazar yeri',
        other: 'Diğer'
      },
      fulfilment: {
        instant: 'Anında erişim (giriş, indirme vb.)',
        email: 'E-posta ile teslimat (ekler, lisans anahtarları vb.)',
        manual: 'Manuel teslimat',
        subscription: 'Sürekli abonelik erişimi'
      },
      deliveryModels: {
        digital: 'Dijital ürün veya yazılım',
        service: 'Hizmet veya danışmanlık',
        physical: 'Fiziksel ürün',
        hybrid: 'Hibrit model'
      },
      riskFlags: {
        crypto: 'Kripto veya blok zinciri ile ilgili ürünler',
        health: 'Sağlık, tıp veya iyi yaşam iddiaları',
        regulatedServices: 'Hukuki danışmanlık veya düzenlemeye tabi profesyonel hizmetler',
        adult: 'Yetişkin / cinsel / 18+ içerik',
        gambling: 'Para veya ödül içeren kumar, bahis veya şansa dayalı oyunlar',
        prohibited: 'Yasa dışı ürün veya hizmetlerin satışı ya da buna aracılık',
        none: 'Yukarıdakilerin hiçbiri'
      },
      integrations: {
        paymentLinks: 'Ödeme linkleri',
        embeddedCheckout: 'Satır içi / Overlay ödeme sayfası',
        api: 'API/SDK/Adaptörler',
        undecided: 'Emin değilim / henüz karar vermedim'
      },
      acquisition: {
        seo: 'Web sitesi ve SEO',
        social: 'Sosyal medya',
        ads: 'Reklamlar',
        email: 'E-posta pazarlaması',
        other: 'Diğerleri (lütfen belirtin)'
      },
      productStages: {
        idea: 'Fikir aşamasında',
        mvp: 'MVP geliştiriyorum',
        beta: 'Beta testi',
        live: 'Müşterilerle canlı',
        scaling: 'Ölçekleniyor'
      },
      policy: {
        prefix:
          'Yukarıda paylaştığım ürün bilgilerinin doğru, güncel ve eksiksiz olduğunu onaylıyorum. Bilgilerimde değişiklik olması halinde Hakede’yi bilgilendireceğimi ve ürünümün',
        link: 'Kabul Politikası',
        suffix: ' ile uyumlu olması gerektiğini kabul ediyorum.'
      },
      actions: {
        back: 'Geri dön',
        addWebsite: 'Web sitesi ekle',
        addSocial: 'Sosyal medya bağlantısı ekle',
        saveDraft: 'Taslak olarak kaydet',
        submitAndContinue: 'Kaydet ve devam et'
      },
      draft: {
        restored: 'Taslak geri yüklendi',
        clear: 'Taslağı temizle',
        clearing: 'Temizleniyor...'
      },
      toast: {
        draftCleared: 'Taslak temizlendi.',
        not_found: 'Temizlenecek bir taslak bulunamadı.',
        draftSaved: 'Ürün bilgileri taslak olarak kaydedildi.',
        formValid: 'Zorunlu alanların tümü tamamlandı.',
        submitted: 'Ürün bilgileriniz incelemeye gönderildi.',
        unauthorized: 'Taslağı kaydetmek için giriş yapmanız gerekiyor.',
        invalid: 'Taslak verileri geçersiz. Lütfen URL alanlarını kontrol edin.',
        locked: 'Bu doğrulama incelemede olduğu için taslak güncellenemez.',
        failed: 'Taslak şu anda kaydedilemedi. Lütfen tekrar deneyin.'
      },
      validation: {
        required: 'Bu alan zorunludur.',
        url: 'En az bir geçerli HTTPS URL girin.',
        policyRequired: 'Göndermeden önce bu onayı vermelisiniz.'
      }
    },
    identityForm: {
      title: 'Kimlik Doğrulama',
      description:
        'Hesabınızı doğrulayabilmemiz için yasal kimlik bilgilerinizi ve ikametgâh belgenizi paylaşın.',
      privacyNotice: {
        title: 'Neden barkod kodu?',
        description:
          'Güvenliğiniz için belgenin tamamını paylaşmanızı istemiyoruz. Barkod kodu, gerekli adres doğrulamasını gerçekleştirmemiz için yeterlidir. Bu yaklaşım, kişisel belge içeriğinizin sistemlerimizde saklanmasını ve gereksiz veri erişimi riskini azaltır.'
      },
      fields: {
        firstName: 'İsim',
        lastName: 'Soyisim',
        nationalId: 'T.C. Kimlik Numarası',
        birthDate: 'Doğum Tarihi',
        residenceCode: 'e-Devlet Yerleşim Yeri / İkametgâh Belgesi barkod kodu'
      },
      help: {
        open: 'Bu kodu nasıl bulurum?',
        inputHint: '16 karakterli kodu XXXX-XXXX-XXXX-XXXX formatında girin.',
        title: 'Yerleşim Yeri Belgesi barkod kodu nasıl alınır?',
        description:
          'Bu kodu e-Devlet üzerinden aldığınız Yerleşim Yeri ve Diğer Adres Belgesi üzerinde bulabilirsiniz.',
        step1: 'turkiye.gov.tr adresine girip e-Devlet hesabınıza giriş yapın.',
        step2:
          'Arama alanından “Yerleşim Yeri (İkametgâh) ve Diğer Adres Belgesi Sorgulama” hizmetini açın.',
        step3: 'Belgeyi oluşturup indirin veya ekranda açın.',
        step4:
          'Belgenin sağ üst bölümünde, barkodun altında bulunan 16 karakterli kodu buraya girin.',
        imageAlt: 'Barkod kodunun bulunduğu yeri gösteren örnek yerleşim yeri belgesi.',
        note: 'Kod dört karakterden oluşan dört grup halinde ve aralarında tire olacak şekilde girilmelidir.',
        whyTitle: 'Bu belge neden gerekli?',
        whyDescription:
          'Ödeme alabilmeniz için hesabınızı doğrularken kimlik ve adres bilgilerinizin kontrol edilmesi gerekir. Bu belge, başvurunuzdaki yerleşim adresini doğrulamamıza yardımcı olur.',
        whyRequirement:
          'Ödeme altyapısındaki güvenlik ve yasal uyum kontrolleri kapsamında adres doğrulaması istenebilir. Belgenin PDF dosyasını saklamıyoruz; yalnızca doğrulama kodunu kullanıyoruz.'
      },
      actions: {
        back: 'Geri dön',
        preview: 'Önizle',
        remove: 'Sil',
        submitting: 'Gönderiliyor...',
        submitAndContinue: 'Kaydet ve devam et'
      },
      validation: {
        required: 'Bu alan zorunludur.',
        nationalId: 'Geçerli 11 haneli bir T.C. Kimlik Numarası girin.',
        birthDate: 'Geçerli bir doğum tarihi girin. En az 18 yaşında olmalısınız.',
        residenceCode: 'Kodu XXXX-XXXX-XXXX-XXXX formatında girin.'
      },
      toast: {
        submitted: 'Kimlik doğrulama bilgileriniz taslak olarak kaydedildi.',
        failed: 'Kimlik doğrulama bilgileriniz kaydedilemedi. Lütfen tekrar deneyin.'
      }
    },
    bankForm: {
      title: 'Banka Doğrulama',
      description:
        'Ödemelerinizi alacağınız banka hesabını ve hesap sahibine ait iletişim bilgilerini paylaşın.',
      securityNotice: 'Paylaştığınız tüm bilgiler şifrelenir ve sistemimizde güvenle saklanır.',
      sections: {
        requiredInformation: 'Gerekli Bilgiler',
        accountDetails: 'Hesap Bilgileri'
      },
      fields: {
        phone: 'Telefon numarası',
        registeredAddress: 'İşletmenizin tam kayıtlı adresini girin',
        bankAccountCountry: 'Banka hesabı ülkesi',
        currency: 'Para birimi',
        transferMethod: 'Transfer yöntemi',
        iban: 'IBAN',
        accountHolderName: 'Hesap sahibi adı',
        bankRegisteredAddress: 'Banka hesabınızın kayıtlı adresi'
      },
      help: {
        phone: 'Ödemelerle ilgili güncellemeler için iletişim numarası',
        address: 'Adresi resmî kayıt belgelerinizde göründüğü şekilde girin.',
        bankAccountCountry: 'Banka hesabınızın kayıtlı olduğu ülke',
        transferMethod: 'Ödemelerinizin bu hesaba aktarılma yöntemi',
        legalFirstName: 'Yasal adınız',
        legalLastName: 'Yasal soyadınız',
        iban: 'Uluslararası Banka Hesap Numarası',
        accountHolderName: 'Banka hesabında göründüğü şekliyle tam ad',
        bankRegisteredAddress: 'Banka hesabınızın kayıtlı olduğu adresi girin.'
      },
      countries: { turkey: 'Türkiye' },
      countryPicker: {
        search: 'Ülke veya kod ara...',
        empty: 'Ülke bulunamadı.'
      },
      placeholders: {
        currency: 'Para birimi seçin',
        state: 'İl seçin',
        addressLine: 'Adres satırı',
        city: 'Şehir',
        postalCode: 'Posta kodu'
      },
      transferMethods: {
        local: 'Yerel',
        localDescription: 'Türkiye içi bankacılık ağı üzerinden gönderilir.',
        swift: 'SWIFT',
        swiftDescription: 'Yakında kullanıma açılacaktır.'
      },
      actions: {
        back: 'Geri dön',
        submitting: 'Gönderiliyor...',
        submitAndContinue: 'Kaydet ve devam et'
      },
      validation: {
        required: 'Bu alan zorunludur.',
        phone: 'Geçerli bir telefon numarası girin.',
        iban: 'Geçerli bir IBAN girin.',
        swiftBic: 'Geçerli bir SWIFT / BIC kodu girin.',
        fieldsToCheck: 'Kontrol edilmesi gereken alanlar',
        fieldLabels: {
          phoneCountryCode: 'Telefon ülke kodu',
          phoneE164: 'Telefon numarası',
          registeredAddressCountry: 'İşletme adresi ülkesi',
          registeredAddressLine1: 'İşletme kayıtlı adresi',
          registeredAddressCity: 'İşletme kayıtlı adres şehri',
          registeredAddressState: 'İşletme kayıtlı adres ili',
          registeredAddressPostalCode: 'İşletmenin kayıtlı adresindeki posta kodu',
          bankAccountCountry: 'Banka hesabı ülkesi',
          payoutCurrency: 'Para birimi',
          transferMethod: 'Transfer yöntemi',
          accountHolderName: 'Hesap sahibi adı',
          iban: 'IBAN',
          swiftBic: 'SWIFT / BIC kodu',
          bankAddressCountry: 'Banka adresi ülkesi',
          bankAddressLine1: 'Banka adresi',
          bankCity: 'Banka şehri',
          bankState: 'Banka ili',
          bankPostalCode: 'Banka posta kodu'
        }
      },
      toast: {
        submitted: 'Banka bilgileriniz incelemeye gönderildi.',
        failed: 'Banka doğrulama başvurusu gönderilemedi. Lütfen tekrar deneyin.',
        validation: 'Lütfen banka bilgileri alanlarını kontrol edin.',
        prerequisite: 'Banka hesabı eklemeden önce kimlik doğrulamanızın onaylanması gerekir.'
      }
    },
    businessForm: {
      title: 'İşletme Doğrulama',
      description:
        'İşletmenizi doğrulayabilmemiz için şirket bilgilerinizi paylaşın. Kayıt belgelerinizi hazır bulundurmanız gerekir.',
      securityNotice: 'Sağladığınız tüm bilgiler şifrelenir ve sistemimizde güvenle saklanır.',
      sections: {
        incorporation: 'Kuruluş bilgileri',
        tax: 'Vergi kaydı bilgileri',
        directors: 'Yönetici/UBO bilgileri'
      },
      fields: {
        registeredName: 'Şirketin kayıtlı adı *',
        registrationNumber: 'Şirket MERSİS Numarası *',
        registryNumber: 'Şirket Sicil Numarası *',
        taxCountry: 'Vergi kaydı ülkesi *',
        taxNumber: 'Vergi Numarası *',
        taxDocument: 'Mükellefiyet yazısı *',
        fullName: 'Ad soyad *',
        identityNumber: 'Kimlik numarası *',
        identityDocument: 'Kimlik belgesi *'
      },
      hints: {
        registeredName:
          'İşletmenizin resmi belgelerde yer alan tam kayıtlı adını, harf ve karakterler dahil 1:1 aynı olacak şekilde girin.',
        registrationNumber: 'Şirketinizin MERSİS numarasını girin. Örnek: 0123456789000005',
        registryNumber: 'Şirketinizin sicil numarasını girin. Örnek: 012345-6',
        taxNumber: 'Vergi makamınca verilen resmi işletme vergi kimliğini girin.',
        taxDocument:
          'GİB veya Dijital Vergi Dairesi üzerinden alınmış güncel mükellefiyet yazısını PDF olarak yükleyin.',
        identityNumber: 'Her yönetici veya UBO için geçerli resmi kimlik numarasını girin.',
        identityDocument: 'Geçerli resmi kimlik belgesini yükleyin.'
      },
      countries: { turkey: 'Türkiye' },
      directors: {
        description:
          'Kayıtlı yöneticileri ve nihai faydalanıcı sahipleri (UBO) ekleyin. UBO, işletmede %10’dan fazla sahipliği olan kişidir.',
        rolePrompt:
          'Kişinin işletmede Yönetici mi yoksa Nihai Fayda Sahibi (UBO) mu olduğunu seçin. *',
        roles: { director: 'Yönetici', directorAndUbo: 'Yönetici ve UBO' }
      },
      declaration:
        'Bu formda sağlanan bilgilerin doğru ve eksiksiz olduğunu beyan ederim; yönetici tarafından ileride istenirse ek bilgi sağlayacağımı kabul ederim.',
      upload: {
        uploadedDocument: 'Yüklenmiş belge',
        documentAttached: 'Belge eklendi',
        chooseFile: 'Belge seçin',
        fileHint: 'PDF, JPG, PNG, DOC veya DOCX, en fazla 5 MB.'
      },
      actions: {
        back: 'Geri',
        cancel: 'İptal',
        remove: 'Kaldır',
        addDirector: 'Yönetici/UBO ekle',
        submitting: 'Gönderiliyor...',
        submitAndContinue: 'Kaydet ve devam et'
      },
      errors: {
        invalidFile: 'Belgeler PDF, JPG, PNG, DOC veya DOCX formatında ve en fazla 5 MB olabilir.',
        mersis:
          '16 haneli geçerli bir MERSİS numarası girin. Şirket numarası 0 ile başlamalı ve VKN ile uyumlu olmalıdır.',
        registryNumber: 'Geçerli bir sicil numarası girin. Örnek format: 012345-6',
        taxNumber: '10 haneli geçerli bir vergi numarası girin. Örnek: 1234567890',
        incomplete: 'Lütfen zorunlu alanları ve tüm belgeleri tamamlayın.',
        failed: 'Başvuru şu anda gönderilemedi. Lütfen tekrar deneyin.'
      },
      toast: { submitted: 'İşletme doğrulaması incelemeye gönderildi.' }
    },
    toast: {
      businessTypeUpdated: 'İşletme türü başarıyla güncellendi'
    },
    validation: {
      businessTypeRequired: 'Lütfen bireysel mi yoksa kayıtlı bir kuruluş mu olduğunuzu seçin.',
      saveFailed: 'Doğrulama tipi şu anda kaydedilemedi. Lütfen tekrar deneyin.'
    }
  },
  forms: {
    userSheet: {
      status: {
        active: 'Aktif',
        inactive: 'Pasif',
        invited: 'Davet Edildi'
      },
      editTitle: 'Kullanıcıyı Düzenle',
      createTitle: 'Yeni Kullanıcı',
      editDescription: 'Aşağıdaki kullanıcı bilgilerini güncelleyin.',
      createDescription: 'Yeni bir kullanıcı oluşturmak için bilgileri doldurun.',
      firstName: 'Ad',
      lastName: 'Soyad',
      email: 'E-posta',
      phone: 'Telefon',
      role: 'Rol',
      statusLabel: 'Durum',
      selectRole: 'Rol seçin',
      selectStatus: 'Durum seçin',
      createSuccess: 'Kullanıcı oluşturuldu',
      createError: 'Kullanıcı oluşturulamadı. Tekrar deneyin.',
      updateSuccess: 'Kullanıcı güncellendi',
      updateError: 'Kullanıcı güncellenemedi. Tekrar deneyin.',
      createButton: 'Kullanıcı Oluştur',
      updateButton: 'Kullanıcıyı Güncelle'
    },
    tableActions: {
      update: 'Güncelle',
      edit: 'Düzenle',
      duplicate: 'Kopyala',
      copyProductId: "Ürün ID'sini kopyala",
      copyToLive: 'Canlı moda kopyala',
      preview: 'Önizle',
      delete: 'Sil',
      share: 'Paylaş',
      archive: 'Arşivle',
      archiveProduct: 'Ürünü arşivle',
      archiveProductTitle: 'Ürünü arşivlemek istiyor musunuz?',
      archiveProductDescription:
        'Ürün silinmeyecek, arşive taşınacak ve aktif ürün listesinde görünmeyecek.',
      archiveProductSuccess: 'Ürün başarıyla arşivlendi',
      archiveProductError: 'Ürün arşivlenemedi',
      restore: 'Arşivden çıkar',
      restoreProductSuccess: 'Ürün arşivden çıkarıldı',
      restoreProductError: 'Ürün arşivden çıkarılamadı',
      duplicateProductSuccess: 'Ürün başarıyla kopyalandı',
      duplicateProductError: 'Ürün kopyalanamadı',
      deleteUserSuccess: 'Kullanıcı başarıyla silindi',
      deleteUserError: 'Kullanıcı silinemedi'
    }
  }
} as const;
