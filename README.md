# ProjeVitrini

Ekiplerin projelerini fotoğrafları, amacı, yapılanları ve raporlarıyla tek sayfada topladığı bir platform. Her proje kendi linkini alır:

```
https://alanadin.com/p/proje-adi
```

Ekip bu linki yarışma ya da hackathon başvuru formuna yapıştırır, jüri her şeyi tek sayfada görür ve isterse PDF olarak kaydeder.

## Neler var

- **Ana sayfa:** yayındaki projeler, arama ve kategori filtresi
- **Kayıt ve giriş:** e-posta ve şifreyle
- **Projelerim paneli:** proje ekleme, düzenleme, yayınlama/taslağa alma, silme, linki kopyalama
- **Proje düzenleme formu:** ad, tek cümlelik özet, ekip, amaç, ne yaptığı, yapılanlar, yarışmalar, teknolojiler, GitHub/demo linki, YouTube videosu, en fazla 12 fotoğraf, PDF/DOCX/PPTX raporlar
- **Herkese açık proje sayfası:** proje künyesi, galeri, video, indirilebilir raporlar, "PDF olarak kaydet" butonu
- **Güvenlik:** herkes sadece kendi projesini düzenleyebilir (Supabase Row Level Security)

## Kullanılan teknolojiler

| Parça | Ne işe yarıyor | Ücret |
|---|---|---|
| HTML, CSS, JavaScript | Sitenin kendisi (framework yok, derleme gerekmiyor) | — |
| [Supabase](https://supabase.com) | Veritabanı, kullanıcı girişi, fotoğraf ve dosya deposu | Ücretsiz plan |
| [GitHub](https://github.com) | Kodun saklandığı yer | Ücretsiz |
| [Netlify](https://www.netlify.com) | Hosting (siteyi internette yayınlar), ücretsiz HTTPS | Ücretsiz plan |
| Alan adı (.com) | `alanadin.com` adresi | Yıllık ücretli |

## Klasör yapısı

```
index.html          Ana sayfa
giris.html          Giriş / kayıt
panel.html          Projelerim
duzenle.html        Proje ekleme ve düzenleme formu
proje.html          Herkese açık proje sayfası (/p/proje-adi buraya yönlenir)
404.html            Bulunamayan sayfalar
_redirects          Netlify için /p/... yönlendirmesi
css/style.css       Tüm tasarım
js/config.js        AYARLAR: sadece bu dosyayı düzenlemen gerekiyor
js/app.js           Ortak fonksiyonlar
js/*.js             Her sayfanın kodu
js/demo-data.js     Ayar yapılmadan önce gösterilen örnek projeler
supabase/kurulum.sql  Veritabanı kurulumu (Supabase'de bir kez çalıştırılır)
```

---

# Kurulum: adım adım

Sırayı değiştirme. Netlify her güncellemede kredi harcadığı için önce ayarları bitirip siteyi bir kerede yüklüyoruz.

## Adım 1 — Supabase (veritabanı)

1. [supabase.com/dashboard](https://supabase.com/dashboard) adresine git, **Continue with GitHub** ile giriş yap (GitHub hesabın yoksa önce Adım 3'teki gibi aç).
2. **New project** → bir isim ver (ör. `proje-vitrini`) → bir veritabanı şifresi belirle ve bir yere not et → Region olarak **Central EU (Frankfurt)** seç → **Create new project**. Hazırlanması 1–2 dakika sürer.
3. Sol menüden **SQL Editor** → **New query**. Bu klasördeki `supabase/kurulum.sql` dosyasını Not Defteri ile aç, tamamını kopyala, yapıştır, **Run**'a bas. "Success. No rows returned" yazısını görmelisin.
4. Sol menüden **Authentication** → **Sign In / Providers** → **Email** bölümünde **Confirm email** seçeneğini **kapat** → **Save**.
   > Neden? Supabase'in ücretsiz e-posta servisi onay maillerini sadece senin ekibindeki adreslere gönderiyor. Açık kalırsa başka ekipler kayıt olamaz.

## Adım 2 — `js/config.js` dosyasını doldur

1. Supabase'de projenin sayfasında üstteki **Connect** butonuna ya da **Project Settings → API Keys** sayfasına git.
2. İki değeri kopyala:
   - **Project URL** → `https://xxxxxxxx.supabase.co` gibi
   - **Publishable key** → `sb_publishable_...` ile başlar (eski projelerde adı **anon public**)
3. Bu klasördeki `js/config.js` dosyasını Not Defteri ya da VS Code ile aç ve iki satırı değiştir:

```js
SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
SUPABASE_KEY: 'sb_publishable_xxxxxxxxxxxx',
```

İstersen `SITE_NAME` satırından sitenin adını da değiştir. Dosyayı kaydet.

> Publishable key herkese açık olabilir, sorun değil. **secret** ya da **service_role** anahtarını asla bu dosyaya yazma.

## Adım 3 — GitHub (kodu yükle)

1. Hesabın yoksa [github.com/signup](https://github.com/signup) adresinden aç.
2. [github.com/new](https://github.com/new) → Repository name: `proje-vitrini` → **Public** → **Create repository**.
3. Açılan sayfada **uploading an existing file** linkine tıkla.
4. Bilgisayarında bu klasörü aç, **içindeki her şeyi** seç (Ctrl+A) ve tarayıcıya sürükle.
   > Klasörün kendisini değil, içindekileri sürükle. Yoksa dosyalar `proje-vitrini/proje-vitrini/...` gibi iç içe olur.
5. En altta **Commit changes**'a bas.

## Adım 4 — Netlify (hosting)

1. [app.netlify.com/signup](https://app.netlify.com/signup) → **Sign up with GitHub**.
2. **Add new project** → **Import an existing project** → **GitHub** → izin ver → `proje-vitrini` reposunu seç.
3. Ayarlar ekranında:
   - **Build command:** boş bırak
   - **Publish directory:** boş bırak (ya da `.`)
4. **Deploy** butonuna bas. 1 dakika içinde `https://rastgele-isim.netlify.app` gibi bir adresin olur.
5. Bu adresi aç, **Giriş yap → Hesap oluştur** ile kayıt ol ve bir deneme projesi ekle. Çalışıyorsa sıradaki adıma geç.

## Adım 5 — Alan adı (.com) satın al

İki iyi seçenek var, birini seç:

| | Türk firması (isimtescil, Natro vb.) | Cloudflare |
|---|---|---|
| Ödeme | TL, yerli kartla | USD, yurt dışı alışverişe açık kart |
| Panel | Türkçe | İngilizce |
| Yenileme | İlk yıldan farklı olabilir, sepette kontrol et | Her yıl aynı fiyat |

**Türk firmasından almak için (en kolay):**
1. [isimtescil.net](https://www.isimtescil.net) ya da [natro.com](https://www.natro.com) adresine git, istediğin ismi ara (ör. `projevitrini.com`).
2. Boştaysa **1 yıl** olarak sepete ekle.
3. Sepette önerilen **hosting, e-posta, SSL, site oluşturucu** gibi ek paketleri **ekleme**. Hosting Netlify'da ücretsiz, SSL de Netlify'dan otomatik geliyor. Sadece alan adı kalsın.
4. Ödemeyi yap. Alan adı birkaç dakika içinde paneline düşer.

**Cloudflare'den almak için:** [domains.cloudflare.com](https://domains.cloudflare.com) → isim ara → satın al.

## Adım 6 — Alan adını Netlify'a bağla

1. Netlify'da projeni aç → **Domain management** → **Add a domain** → `alanadin.com` yaz → **Verify** → **Add domain**.
2. Netlify sana DNS kayıtlarını gösterecek. Alan adını aldığın firmanın paneline git, alan adının **DNS Yönetimi** bölümünü aç ve şu iki kaydı ekle (aynı isimde eski A/CNAME kayıtları varsa sil):

| Tür | Ad / Host | Değer |
|---|---|---|
| A | `@` (ya da boş) | `75.2.60.5` |
| CNAME | `www` | `rastgele-isim.netlify.app` (kendi Netlify adresin) |

   > Cloudflare kullanıyorsan kayıtların yanındaki turuncu bulutu **gri (DNS only)** yap.
   > Netlify ekranında farklı bir değer yazıyorsa Netlify'ın yazdığını kullan.

3. Kayıtların yayılması birkaç dakika ile 24 saat arası sürer. Netlify'da alan adının yanında "Awaiting External DNS" yazısı kaybolunca **HTTPS** bölümünde sertifika otomatik oluşur.

## Adım 7 — Supabase'e yeni adresi bildir

Supabase → **Authentication** → **URL Configuration** → **Site URL** alanına `https://alanadin.com` yaz → **Save**.

Bitti. Artık projeler `https://alanadin.com/p/proje-adi` adresinde.

---

## Kontrol listesi

- [ ] Ana sayfa açılıyor, üstte sarı "Demo modu" yazısı **yok**
- [ ] Yeni hesap açılabiliyor
- [ ] Proje eklenip fotoğraf ve PDF yüklenebiliyor
- [ ] "Projeyi yayınla" işaretlenince proje ana sayfada görünüyor
- [ ] `alanadin.com/p/proje-adi` linki çıkış yapılmış (gizli sekme) halde açılıyor
- [ ] Taslak proje gizli sekmede "bulunamadı" diyor
- [ ] "PDF olarak kaydet" düzgün bir çıktı veriyor
- [ ] Telefondan açınca sayfa düzgün görünüyor

## Sık karşılaşılan sorunlar

| Sorun | Çözüm |
|---|---|
| Üstte "Demo modu" yazıyor | `js/config.js` doldurulmamış ya da GitHub'a eski hali yüklenmiş. GitHub'da dosyayı açıp kalem ikonuyla düzenle. |
| "Veritabanı tablosu bulunamadı" | `supabase/kurulum.sql` çalıştırılmamış. Adım 1.3'ü tekrar yap. |
| Kayıtta "Email address not authorized" | Adım 1.4'teki **Confirm email** kapatılmamış. |
| `/p/proje-adi` linki 404 veriyor | `_redirects` dosyası GitHub'a yüklenmemiş ya da yanlış klasörde. Ana dizinde, `index.html` ile yan yana olmalı. |
| Fotoğraf yüklenmiyor | 5 MB'tan büyük ya da HEIC formatında olabilir. JPG'ye çevirip tekrar dene. |
| Site açılıyor ama projeler gelmiyor | Supabase projesi uykuya geçmiş olabilir (aşağıya bak). |

## Bilmen gerekenler

- **Supabase ücretsiz plan:** 500 MB veritabanı, 1 GB dosya alanı. Proje **1 hafta hiç kullanılmazsa uykuya geçer**; Supabase önce uyarı e-postası atar. Uyuyan projeyi panelden tek tıkla uyandırırsın. Jüri değerlendirmesi süren bir yarışma varsa o hafta siteyi bir kez açman yeterli.
- **Netlify ücretsiz plan:** ayda 300 kredi; GitHub'a yaptığın her güncelleme (production deploy) 15 kredi. Yani ayda yaklaşık 20 güncelleme. Değişiklikleri biriktirip tek seferde yükle. Proje içeriğini (yazılar, fotoğraflar) siteden değiştirmek kredi harcamaz, sadece kod değişikliği harcar.
- **Alan adı:** yıllık ödenir. Süresi dolmadan yenilemezsen site o adreste açılmaz, Netlify adresin çalışmaya devam eder.

## Kendine göre değiştir

- **Site adı:** `js/config.js` → `SITE_NAME`
- **Renkler:** `css/style.css` dosyasının en üstündeki `:root` bölümü
- **Kategoriler ve aşamalar:** `js/app.js` → `CATEGORIES` ve `STATUSES`
- **Yerelde denemek:** klasörde terminal aç, `python -m http.server 8000` yaz, tarayıcıda `http://localhost:8000` aç. (Dosyaya çift tıklayarak açarsan çalışmaz.) Yerelde proje linkleri `/proje.html?p=proje-adi` şeklinde çalışır.
