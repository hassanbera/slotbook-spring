# SlotBook

Zamanına yer aç. Ekibin için haftalık randevu takvimi.

**Angular 22 + TypeScript · Java 17 · Spring Boot 3.5 · Spring Data JPA · Flyway · PostgreSQL 17**

![Masaüstü görünümü](docs/desktop.png)

[Telefon görünümü](docs/mobile.png)

## Arayüz

**Angular Material** · Mavi ve gri tonlar; tek satırlık araç çubuğu, ilk ekranı dolduran haftalık saat ızgarası ve kartsız kenar paneli. Tema sınırları ve doğrulama notları: [Arayüz sistemi](docs/ui.md).

## Özellikler

- Haftalık takvim, hafta gezinme ve çalışan bazında renkler
- Çalışan ve randevu oluşturma, düzenleme ve durum geçişleri
- Çalışan, durum ve metin filtreleri
- PostgreSQL exclusion constraint ile eşzamanlı çakışma koruması
- Sürüm numarasıyla eski ekranlardan değişiklik koruması
- Tamamlanan ve iptal edilen randevularda düzenleme engeli

## Çalıştırma

Gereksinimler: Node.js 22.22.3+, Java 17+ (JAVA_HOME tanımlı), Docker Compose.

```sh
git clone https://github.com/hassanbera/slotbook-spring.git
cd slotbook-spring
docker compose up -d --wait
```

API için bir terminal:

```sh
cd backend
./mvnw spring-boot:run
```

Windows PowerShell üzerinde `./mvnw` yerine `.\mvnw.cmd` kullan.

Arayüz için ikinci terminal (repo kökünden):

```sh
cd frontend
npm ci
npm start
```

- Arayüz: http://localhost:5207
- API: http://127.0.0.1:4207/api
- Veritabanı: localhost:55507
- Sağlık: http://127.0.0.1:4207/api/health

API ilk açılışta sürümlenmiş Flyway migrationlarını uygular. İkinci migration yalnızca ilk kurulumda kurgusal demo verilerini ekler; sonraki açılışlarda mevcut kayıtlar korunur. `docker compose down` servisi durdurur ve verileri volume içinde korur.

## Mimari

```text
frontend/src/             Angular standalone bileşeni, tipler ve HTTP istemcisi
backend/src/main/java/dev/bera/app/
  model/                 Veri modelleri
  repository/            JPA ve PostgreSQL erişimi
  service/               İş kuralları ve transactionlar
  controller/            HTTP giriş / çıkış
  common/                Doğrulama ve hata yanıtları
database/                 Okunabilir sürümlenmiş SQL
tests/api.test.mjs         Gerçek HTTP + PostgreSQL testleri
scripts/test.mjs           İzole test veritabanı ve API süreç yönetimi
```

Controller → Service → Repository → JPA → PostgreSQL. Controller veritabanına erişmez. İlişkiler SQL içinde foreign key ve indekslerle, JPA içinde model eşlemeleriyle korunur. İş kuralları service katmanındadır.

## API

Başarılı yanıtlar `{"data": ...}`; iş kuralı hataları `{"error": "..."}` biçimindedir. Geçersiz girdi 400, eksik kayıt 404, çakışma 409 döndürür. Bozuk JSON, eksik sorgu parametresi ve desteklenmeyen yöntem de aynı biçimde 4xx döner.

| Yöntem | Yol |
| --- | --- |
| GET | /api/health |
| GET | /api/employees |
| POST | /api/employees |
| GET | /api/appointments |
| POST | /api/appointments |
| PUT | /api/appointments/{id} |
| PATCH | /api/appointments/{id}/status |

Örnek istek ve kritik senaryolar [tests/api.test.mjs](tests/api.test.mjs) içinde çalıştırılabilir biçimde bulunur.

## Doğrulama

Repo kökünde:

```sh
npm test
```

Test scripti kendi rastgele isimli veritabanını oluşturur, backend'i derler, ayrı bir portta başlatır ve HTTP testlerini çalıştırır. Sonunda yalnızca kendi oluşturduğu test veritabanını kaldırır. Geliştirme kayıtlarına dokunmaz. Docker çalışıyor olmalıdır. Sunucu çıktısı `test-results/server.log` dosyasına yazılır.

Testler; bitişik ve çakışan saatleri, on eşzamanlı çakışan rezervasyondan yalnız birinin kabulünü, aynı sürümden gelen iki düzenlemeden birinin reddini, karşılıklı çalışan değişiminde kilitlenme olmamasını, iptalin saati serbest bırakmasını, tamamlanan ya da iptal edilen kaydın değiştirilememesini, ofsetli saatin doğru ana çevrilmesini ve ofsetsiz saatin reddini kapsar. Aynı adımlar her push ve pull request'te `.github/workflows/ci.yml` ile çalışır.

Üretim derlemeleri:

```sh
cd backend
./mvnw -q package
```

```sh
cd frontend
npm run build
```

## Yapılandırma

`DB_URL` (varsayılan `jdbc:postgresql://localhost:55507/slotbook`), `DB_USER`, `DB_PASSWORD`, `PORT`, `HOST`. Yerel Compose hesabı `app`, parolası `local-development-only` değeridir; bunlar sadece yerel geliştirme içindir. Dağıtımda environment secret kullan.

API zaman damgalarında `Z` ya da UTC ofseti zorunludur; ofsetsiz değer 400 döner. Randevular `timestamptz` sütunlarında an olarak tutulur ve JDBC oturumu UTC'ye sabitlenir (`hibernate.jdbc.time_zone=UTC`), böylece veritabanı sunucusunun saat dilimi saklanan anı etkilemez. Arayüz saatleri cihazın yerel saat dilimiyle gösterir. Görüşme süresi en fazla 12 saattir; listeleme aralığı 31 günü aşamaz.

Çakışma kuralı [başlangıç, bitiş) aralığıdır: biri biterken diğeri başlayabilir. Kural yalnızca SCHEDULED randevular içindir; iptal edilen ya da tamamlanan kayıt saati serbest bırakır. Kuralı veritabanındaki `no_overlap` GiST exclusion constraint'i uygular; API ihlali 409 olarak bildirir. Oluşturma ve düzenleme, ilgili çalışan satırlarını kimlik sırasıyla kilitleyen bir transaction içinde çalışır; böylece aynı çalışana gelen eşzamanlı yazmalar sıraya girer ve iki randevunun çalışanları karşılıklı değiştirilirken kilitlenme oluşmaz. Düzenleme ve durum istekleri kaydın `version` değerini gönderir; eski sürüm 409 döner.

Bu sürüm tek çalışma alanlıdır; giriş ve kullanıcı bazında yetkilendirme içermez. API ve geliştirme arayüzü varsayılan olarak localhost üzerinde dinler. Üretim için kimlik doğrulama ve yetkilendirme ekle, Angular `frontend/dist/browser` çıktısını statik sun, aynı origin altındaki `/api` isteklerini backend'e yönlendir. Backend'in ağ dinleme adresini dağıtım ortamında açıkça yapılandır.