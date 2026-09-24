# Hakede Güvenlik İncelemesi ve Mimari Önerisi

Bu doküman, Hakede uygulamasının mevcut güvenlik durumunu ve 2025–2026 döneminde öne çıkan saldırı/açık türlerine karşı önerilen güvenlik mimarisini içerir.

## Yönetici özeti

En acil riskler:

- Next.js sürümü kritik güvenlik uyarıları alıyor.
- `bun audit` toplam 22 güvenlik uyarısı raporluyor.
- Dependency install script politikası fail-closed değil.
- Internal API JWT claim’lerini manuel decode ediyor.
- Production log’larında stack trace ve dış hata mesajı sızma riski var.
- Internal API public network üzerinden erişilebilir durumda.
- Hassas müşteri ve banka alanlarının bir bölümü hâlâ düz metin tutuluyor.
- Go için `govulncheck` CI’a eklenmiş değil.

Temel hedef:

> DB, R2, build zinciri, Internal API veya tek bir kullanıcı hesabı ele geçirilse bile saldırganın tenant’lar arasında ilerleyememesi ve hassas verileri toplu olarak okuyamaması.

## 2025–2026 saldırı desenleri

### Supply-chain ve dependency saldırıları

2026’da saldırganlar npm, PyPI, Docker Hub, GitHub Actions ve geliştirici makinelerini hedefledi. Amaç genellikle doğrudan production sunucusuna saldırmak değil; build sırasında çalışan script’lerden token ve secret çalmaktı.

Hakede için sonuç:

- Dependency install script’leri varsayılan olarak kapalı olmalı.
- Lockfile zorunlu ve değişiklikleri review edilmeli.
- CI runner ephemeral olmalı.
- Build ortamına production secret verilmemeli.
- Dependency provenance ve release age kontrol edilmeli.

Kaynak: [Google/Mandiant 2026 supply-chain analizi](https://cloud.google.com/blog/topics/threat-intelligence/mitigation-guidance-for-supply-chain-compromise)

### Framework ve RSC açıkları

React Server Components tarafında 2025’te CVSS 10 seviyesinde kimlik doğrulamasız RCE açığı yayımlandı. React ekibi, RSC kullanan uygulamaların framework seviyesinde de etkilenebileceğini açıkladı.

Hakede için sonuç:

- Next.js ve React güvenlik sürümleri düzenli takip edilmeli.
- Next.js production sunucusu development modunda çalıştırılmamalı.
- Server Action ve route handler input’ları server-side doğrulanmalı.
- Framework güvenlik duyuruları çıktığında aynı gün patch uygulanmalı.

Kaynak: [React RSC güvenlik duyurusu](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)

### Token, session ve signing key saldırıları

Okta olayında HAR dosyaları içinde aktif session token’ları bulundu. Microsoft Storm-0558 olayında ise signing key ve eksik token scope doğrulaması kullanıldı.

Hakede için sonuç:

- Token, cookie ve authorization header’ları loglanmamalı.
- JWT claim’leri manuel decode edilip kimlik olarak kullanılmamalı.
- `iss`, `aud`, `exp`, `nbf`, `sub` ve `sid` doğrulanmalı.
- Session revoke mekanizması hızlı ve merkezi olmalı.
- Signing key KMS/Vault/HSM’de tutulmalı.

Kaynaklar: [Okta olay raporu](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), [Microsoft Storm-0558 analizi](https://www.microsoft.com/en-us/security/blog/2023/07/14/analysis-of-storm-0558-techniques-for-unauthorized-email-access/)

### Şifreli verinin çalışan uygulama üzerinden alınması

CircleCI olayında veriler disk üzerinde şifreli olmasına rağmen saldırgan çalışan process içindeki encryption key’lerine erişti.

Hakede için sonuç:

- DB şifrelemesi tek başına yeterli değil.
- Anahtarlar DB’den ve uygulama sunucusundan ayrı tutulmalı.
- KMS/Vault decrypt işlemleri audit edilmeli.
- Bulk decrypt işlemleri yasaklanmalı veya insan onayı gerektirmeli.

Kaynak: [CircleCI olay raporu](https://circleci.com/blog/jan-4-2023-incident-report/)

### Metadata sızıntısı

LastPass olayında hassas vault alanları şifreliydi; fakat URL ve müşteri metadata’sının bir bölümü açık kalmıştı.

Hakede için sonuç:

- E-posta, telefon, adres, dosya adı, IP ve URL de veri kabul edilmeli.
- Son dört hane yalnızca UI ihtiyacı varsa tutulmalı.
- Public object key içinde kullanıcı bilgisi bulunmamalı.
- Gereksiz metadata saklanmamalı.

Kaynak: [LastPass olay açıklaması](https://blog.lastpass.com/posts/notice-of-security-incident)

## Mevcut projede tespit edilen riskler

### 1. Next.js sürümü

[package.json](../package.json) ve [bun.lock](../bun.lock) içinde `next@16.2.12` bulunuyor.

`bun audit` bu sürüm için critical seviyede:

- Unauthenticated RCE
- Image Optimization API üzerinden RCE

Next.js’in 22 Eylül 2026 güvenlik duyurusuna göre desteklenen güvenli sürüme yükseltilmelidir.

### 2. Sharp sürümü

`sharp@0.35.3` için yüksek seviye libheif uyarıları bulunuyor. Proje görsel yükleme ve image optimization kullandığı için bu gerçek bir saldırı yüzeyidir.

Gerekli kontroller:

- `sharp` patched sürüme yükseltilmeli.
- Maksimum upload boyutu server-side uygulanmalı.
- MIME type magic-byte ile doğrulanmalı.
- SVG ya yasaklanmalı ya da sanitize edilmeli.
- Image optimizer rate limit arkasına alınmalı.

### 3. Dependency script politikası

[.npmrc](../.npmrc) içinde `ignore-scripts=true` bulunmuyor.

[Dockerfile.bun](../Dockerfile.bun) build sırasında doğrudan `bun install --frozen-lockfile` çalıştırıyor.

Önerilen başlangıç:

```ini
ignore-scripts=true
```

Gerekli native build paketleri için açık allowlist kullanılmalıdır.

### 4. JWT claim’lerinin manuel okunması

[internal_auth.go](../../internal-api.hakede.com/cmd/internal-api/internal_auth.go) içinde JWT payload’ı manuel decode ediliyor.

Bu yöntem imza, issuer, audience ve expiry doğrulamaz. Clerk API üzerinden session kontrolü mevcut riski azaltıyor olsa da güvenli kimlik doğrulama sınırı olarak resmi Clerk backend doğrulaması veya JWKS doğrulaması kullanılmalıdır.

### 5. Log ve stack trace sızıntısı

[main.go](../../internal-api.hakede.com/cmd/internal-api/main.go) içinde:

- Dış hata mesajları loglanıyor.
- Panic durumunda `debug.Stack()` kaydediliyor.

Production log’larında şunlar bulunmamalı:

- `Authorization`
- `Cookie`
- `Set-Cookie`
- `X-Hakede-Internal-Token`
- IBAN
- TCKN
- Telefon
- E-posta
- Request body
- Üçüncü taraf API response body’si

### 6. Public Internal API

[internal-api.ts](../src/lib/internal-api.ts) Internal API’ye service token ve Clerk token gönderiyor. Bu katman public DNS üzerinden erişilebiliyorsa saldırı yüzeyi büyür.

Öneri:

- Internal API private network arkasına alınmalı.
- App ile Internal API arasında mTLS veya workload identity kullanılmalı.
- `NEXT_PUBLIC_INTERNAL_API_URL` fallback’i kaldırılmalı.
- Public tarafta yalnızca Next.js BFF açık kalmalı.
- Service token kısa ömürlü ve rotasyonlu olmalı.

### 7. Hassas alanların düz metin tutulması

Aşağıdaki alanlar şifrelenmeli veya gerekmiyorsa saklanmamalıdır:

- E-posta
- Telefon
- Adres
- Banka adresi
- Hesap sahibi adı
- IBAN
- SWIFT
- TCKN
- Vergi numarası
- Doğum tarihi
- Kimlik belge metadata’sı
- Webhook secret
- API key secret
- License key

## Önerilen hedef mimari

```text
                         Internet
                            |
                    CDN / WAF / DDoS
                            |
                    Next.js BFF Layer
                  Clerk + CSRF + rate limit
                            |
                 Private Network / mTLS
                            |
                    Internal API Layer
             authorization + tenant isolation
                            |
          +-----------------+-----------------+
          |                                   |
   PostgreSQL private DB                 KMS / Vault
   ciphertext + blind index              KEK/HMAC/signing keys
          |                                   |
          +-----------------+-----------------+
                            |
                    Private R2 Storage
               encrypted documents/assets
```

## Katmanların sorumlulukları

### Edge katmanı

- DDoS ve bot kontrolü
- WAF
- Rate limit
- Request body size limiti
- HTTPS zorunluluğu
- Security headers
- Public/private route ayrımı

Önerilen header’lar:

```text
Strict-Transport-Security
Content-Security-Policy
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
```

### Next.js BFF katmanı

Tarayıcı doğrudan Internal API’ye bağlanmamalıdır.

Next.js:

1. Clerk session’ını doğrular.
2. Organization membership ve role kontrol eder.
3. Request body’yi Zod ile doğrular.
4. Internal API’ye server-side kimlik ile bağlanır.
5. Hassas veriyi response DTO ile sınırlar.

### Internal API katmanı

Her endpoint şu sırayı izlemelidir:

```text
1. TLS / mTLS doğrulaması
2. Kullanıcı token doğrulaması
3. Session aktiflik kontrolü
4. Organization membership kontrolü
5. Role ve scope kontrolü
6. Tenant context oluşturulması
7. Input schema doğrulaması
8. Tenant sınırlandırılmış DB sorgusu
9. Gerekliyse yetkili decrypt işlemi
10. Audit event yazılması
```

### Veri şifreleme katmanı

Önerilen alan yapısı:

```text
email_ciphertext
email_blind_index
email_key_version

phone_ciphertext
phone_blind_index
phone_key_version

iban_ciphertext
iban_blind_index
iban_key_version
```

Şifreleme kuralları:

- AES-256-GCM veya XChaCha20-Poly1305
- Her kayıt için rastgele nonce
- AAD ile tenant, tablo, kayıt ve alan bağlama
- Her veri amacı için ayrı key purpose
- Key version zorunluluğu
- KMS/Vault üzerinde KEK
- DB’de yalnızca ciphertext veya wrapped DEK

Örnek AAD:

```text
tenant_id:business-123
table:bank_verification_submissions
record_id:...
field:iban
key_version:v2
```

### R2 belge katmanı

- Kimlik belgeleri private bucket’ta tutulmalı.
- Object key içinde kullanıcı bilgisi bulunmamalı.
- Dosya uygulama seviyesinde şifrelenmeli.
- İndirme için 1–5 dakikalık signed URL kullanılmalı.
- Belge görüntüleme audit edilmelidir.
- Upload sonrası malware scan yapılmalıdır.
- Identity belgeleri ve ürün görselleri ayrı bucket/IAM policy kullanmalıdır.

### KMS/Vault katmanı

Ayrı key purpose’lar:

```text
hakede/pii/document
hakede/pii/identity
hakede/pii/bank
hakede/pii/contact
hakede/totp
hakede/blind-index
hakede/session-signing
```

KMS kuralları:

- Anahtarlar DB’de tutulmamalı.
- Uygulama tüm anahtarı başlangıçta indirmemeli.
- Decrypt işlemleri audit edilmeli.
- Bulk decrypt endpoint’i olmamalı.
- Key rotation ve eski version ile decrypt desteği olmalı.
- Production erişimi minimum IAM yetkileriyle sınırlandırılmalı.

## Öncelikli uygulama planı

### P0 — Hemen

- Next.js’i güvenli sürüme yükselt.
- `sharp` patched sürüme yükselt.
- Critical/high `bun audit` bulgularını reachability ile triage et.
- `debug.Stack()` ve dış hata mesajlarının production log’a yazılmasını durdur.
- Internal API erişimini private network/WAF/IP allowlist arkasına al.
- Service token’ları rotate et.
- Dependency install script’lerini fail-closed yap.

### P1 — Birinci güvenlik sprinti

- JWT manuel decode yaklaşımını kaldır.
- Clerk/JWKS imza doğrulaması ekle.
- E-posta, telefon, adres ve hesap sahibi alanlarını encrypt et.
- KMS/Vault entegrasyonu ekle.
- Hassas response DTO’ları oluştur.
- R2 identity bucket’ını private yap.
- Sentry ve application log redaction ekle.
- Bulk export ve bulk decrypt alarmı ekle.

### P2 — İkinci güvenlik sprinti

- AAD destekli encrypted envelope formatına geç.
- Key rotation worker oluştur.
- DB role ayrımı yap.
- CI/CD ephemeral runner kullan.
- Kısa ömürlü deploy credential’ları kullan.
- Dependency cooldown ve provenance kontrolü ekle.
- Upload malware scan servisi ekle.
- Security regression testleri yaz.

## Güvenlik doğrulama gereksinimleri

Her production release öncesi:

- `bun audit` çalıştırılmalı.
- `go test ./...` çalıştırılmalı.
- `govulncheck ./...` çalıştırılmalı.
- `bun run typecheck` çalıştırılmalı.
- Lockfile değişiklikleri review edilmeli.
- Secret scanning çalıştırılmalı.
- Hassas endpoint’ler için authorization testleri çalıştırılmalı.
- Upload, SSRF, IDOR, CSRF ve rate-limit testleri çalıştırılmalı.
- Sentry/log redaction doğrulanmalı.
- DB backup restore testi yapılmalı.

## Mevcut doğrulama sonucu

- `go test ./...`: başarılı.
- `bun run typecheck`: başarılı.
- `bun audit`: başarısız; 22 güvenlik uyarısı.
- `govulncheck`: ortamda kurulu değil.
- `lastschema.sql`: boş; gerçek şema kaynağı Drizzle migration dosyalarıdır.

## Sonuç

Hakede için en büyük risk yalnızca SQL injection değildir. Güncel framework açıkları, supply-chain saldırıları, token doğrulama hataları, log sızıntıları ve public Internal API birlikte değerlendirilmeli.

Hedef mimari; şifreli DB, private R2, KMS/Vault, doğrulanmış kimlik, tenant izolasyonu, minimum yetki, güvenli CI/CD ve izlenebilir admin işlemlerinin birlikte çalıştığı bir yapı olmalıdır.
## Uygulama durumu — 2026-09-23

Bu dokümandaki acil maddeler için hardening uygulanmıştır:

- Next.js `16.3.5` ve sharp `0.35.4` lockfile'a işlendi; `bun audit` artık açık bulmuyor.
- Bun/npm lifecycle script'leri fail-closed, frozen lockfile ve Bun `1.4.0` sabit.
- JWT RSA-SHA256 imzası, `exp` ve yapılandırılmış `iss`/`aud` doğrulanmadan kullanılmıyor.
- Production hata mesajı ve panic stack trace loglardan çıkarıldı.
- Live Internal API loopback varsayılanıyla çalışıyor; private network deklarasyonu olmadan public bind reddediliyor.
- `NEXT_PUBLIC_INTERNAL_API_URL` kaldırıldı; adres yalnızca server-side env'den okunuyor.
- Cross-site state-changing API istekleri proxy katmanında reddediliyor.
- Demo users route'ları 404'e kapatıldı.
- `govulncheck` ve dependency audit CI'a eklendi.
- Bank verification PII alanları için ciphertext kolonları ve kontrollü backfill/sonlandırma migration'ları eklendi.

R2 lifecycle, Sentry retention/access, KMS secret saklama ve firewall/security-group ayarları deployment tarafında ayrıca uygulanmalıdır.
## Güncel doğrulama sonucu — 2026-09-23

- `go test ./...`: başarılı.
- `bun run typecheck`: başarılı.
- `bun audit`: başarılı; 0 güvenlik uyarısı.
- `govulncheck`: `.github/workflows/security.yml` içine eklendi; CI'da çalışacak.
- `lastschema.sql`: boş; migration kaynağı Drizzle dosyalarıdır.
