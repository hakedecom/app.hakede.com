# Hakede Kurulum ve Calistirma

Bu dokuman Hakede uygulamasini yerelde calistirma, veritabanini hazirlama ve Docker ile calistirma adimlarini aciklar.

## Gereksinimler

- [Bun](https://bun.sh) 1.x veya guncel surumu
- PostgreSQL 15+ veya Supabase PostgreSQL projesi
- Clerk uygulamasi
- Git
- Docker Desktop (yalnizca Docker ile calistirma icin)

Node.js 22+, Dockerfile ile Node tabanli imaj olusturmak isterseniz gerekir. Yerel gelistirme icin Bun yeterlidir.

## 1. Depoyu hazirlayin

```powershell
git clone https://github.com/hakedeteam/app.hakede.com.git
Set-Location app.hakede.com
bun install --frozen-lockfile
```

## 2. Ortam degiskenlerini ayarlayin

Ornek dosyayi `.env` olarak kopyalayin:

```powershell
Copy-Item env.example.txt .env
```

`.env` icindeki asagidaki degiskenler yerel calisma icin zorunludur:

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
DATABASE_URL=postgresql://kullanici:sifre@localhost:5432/hakede
```

Varsayilan giris ve kayit yonlendirmeleri de tanimli olmalidir:

```dotenv
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/auth/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/auth/sign-up"
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/dashboard/overview"
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/dashboard/overview"
```

### Dogrulama belgeleri

Kimlik ve isletme dogrulama belgeleri Supabase Storage'a sifreli olarak yazilir. Bu akislari kullanacaksaniz asagidakiler de zorunludur:

```dotenv
SUPABASE_URL=https://<proje-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

Supabase tarafinda uygulamanin kullandigi belge bucket'ini olusturun ve servis anahtarini sadece sunucu ortaminda saklayin. `SUPABASE_SECRET_KEY`, `CLERK_SECRET_KEY` ve `DATABASE_URL` istemciye aktarilmamalidir.

### Istege bagli ayarlar

```dotenv
# Clerk webhook ile kullanici/organizasyon senkronizasyonu icin
CLERK_WEBHOOK_SIGNING_SECRET=whsec_...

# Sentry hata takibi icin
NEXT_PUBLIC_SENTRY_DSN=https://...@...ingest.sentry.io/...
NEXT_PUBLIC_SENTRY_ORG=...
NEXT_PUBLIC_SENTRY_PROJECT=...
SENTRY_AUTH_TOKEN=sntrys_...
NEXT_PUBLIC_SENTRY_DISABLED="false"

# Uygulamanin herkese acik adresi
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Gelistirmede Sentry kullanmayacaksaniz `NEXT_PUBLIC_SENTRY_DISABLED="true"` ayarlayabilirsiniz.

> `.env` gizli bilgi icerir ve Git tarafindan ignore edilir. Anahtarlari repoya, issue'lara veya istemci tarafina koymayin.

## 3. Veritabanini hazirlayin

`DATABASE_URL` ayarlandiktan sonra repodaki surumlu migration'lari uygulayin:

```powershell
bun run db:migrate
```

Yerel gelistirmede schema degisikligi yaptiktan sonra yeni migration uretmek icin:

```powershell
bun run db:generate
bun run db:migrate
```

`bun run db:push` yalnizca gecici yerel prototipleme icindir. Paylasilan veya uretim veritabanlarinda surumlu migration kullanin.

Veritabanini arayuzden incelemek icin:

```powershell
bun run db:studio
```

## 4. Gelistirme sunucusunu baslatin

```powershell
bun run dev
```

Uygulama `http://localhost:3000` adresinde calisir. Gelistirme komutu Next.js Turbopack kullanir.

## Kalite Kontrolleri

```powershell
bun run lint
bun run typecheck
bun run format:check
bun run build
```

`bun run build`, uretim derlemesini olusturur. Basarili derleme sonrasinda yerel uretim sunucusunu calistirmak icin:

```powershell
bun run start
```

## Docker ile Calistirma

`Dockerfile.bun` Bun tabanli, `Dockerfile` Node.js tabanli uretim imaji olusturur. Istemciye dahil edilen `NEXT_PUBLIC_*` degiskenlerini build aninda gecin; gizli degiskenleri yalnizca container calisirken verin.

```powershell
docker build -f Dockerfile.bun `
  --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_... `
  --build-arg NEXT_PUBLIC_CLERK_SIGN_IN_URL=/auth/sign-in `
  --build-arg NEXT_PUBLIC_CLERK_SIGN_UP_URL=/auth/sign-up `
  --build-arg NEXT_PUBLIC_SENTRY_DISABLED=true `
  -t hakede .

docker run --rm -p 3000:3000 `
  -e CLERK_SECRET_KEY=sk_live_... `
  -e DATABASE_URL="postgresql://..." `
  -e SUPABASE_URL=https://<proje-ref>.supabase.co `
  -e SUPABASE_SECRET_KEY=sb_secret_... `
  --name hakede `
  hakede
```

Uretimde `pk_live_...` ve `sk_live_...` Clerk anahtarlarini kullanin. Veritabani migration'larini container baslamadan once CI/CD adiminda veya kontrollu bir release komutuyla calistirin.

## Sik Karsilasilan Sorunlar

| Belirti | Cozum |
| --- | --- |
| `DATABASE_URL is not set` | `.env` dosyasini olusturun, `DATABASE_URL` degerini girin ve gelistirme sunucusunu yeniden baslatin. |
| Clerk giris sayfasi acilmiyor | Publishable ve secret key'leri kontrol edin; Clerk Dashboard'da `http://localhost:3000` adresini izinli gelistirme origin'i olarak ekleyin. |
| Belge yukleme basarisiz | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` ve Storage bucket yapilandirmasini kontrol edin. |
| Tablo bulunamiyor | `bun run db:migrate` komutunu calistirin. |
| Port 3000 kullanimda | Diger Next.js surecini kapatin veya `bun run dev -- --port 3001` ile farkli port kullanin. |

## Yararlı Komutlar

```powershell
# Bagimliliklari kilit dosyasina uygun kur
bun install --frozen-lockfile

# Gelistirme sunucusu
bun run dev

# Migration uygula
bun run db:migrate

# Lint, tip ve uretim derlemesi
bun run lint
bun run typecheck
bun run build
```
