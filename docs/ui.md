# Arayüz sistemi

Angular Material kullanılır. Mavi ve gri tonlar; tek satırlık araç çubuğu, ilk ekranı dolduran haftalık saat ızgarası ve kartsız kenar paneli.

## Yerleşim

- Araç çubuğu: hafta gezinme, "Bugün", hafta aralığı, haftanın randevu sayısı, arama, çalışan ve durum süzgeci, "Yeni randevu".
- Takvim: 08.00–20.00 arası saat ızgarası; bu aralığın dışına düşen randevu varsa ızgara o saate kadar uzar ve mesai dışı saatler soluk gösterilir. Bugünün sütunu açık tonla, şu anki saat ince bir çizgiyle gösterilir (yalnız içinde bulunulan haftada). Aynı saate düşen randevular sütunu paylaşır.
- Randevu bloğu: en küçük yazı 12 px. Önce başlık, sonra saat; müşteri adı 60 dakika ve üstünde ve sığarsa. Sığmayan satır yarım kesilmez, hiç gösterilmez. İptal edilen randevu kesik çizgili, üstü çizili ve soluk renklidir.
- Kenar paneli: seçili günün randevu listesi ve ekip listesi. Ekip satırı hem renk anahtarı hem çalışan süzgecidir.
- Form ve ayrıntı pencereleri tarayıcının `<dialog>` öğesiyle açılır. Seçilen çalışan ve saat, yüklü haftadaki bir randevuyla kesişiyorsa hangi randevu olduğu saat alanlarının altında yazılır. API'nin 409 yanıtı formun üstünde gösterilir.
- 720 px altında takvim tek gün gösterir; gün şeridinden gün seçilir. Sayfada yatay taşma olmaz.

## Tema sınırı

src/theme.scss içindeki mat.theme, mat.theme-overrides ve bileşen `*-overrides` Sass API’si.

- Bileşen renkleri, tipografisi, ölçüleri ve durumları kütüphanenin açık tema API’sinden yönetilir.
- `src/styles.css` yalnızca yerleşimi, haftalık takvim ile randevu bloklarının geometrisini ve çalışan renginden türeyen tonları tanımlar.
- Kütüphanenin ürettiği iç sınıflara bağlanan seçiciler, `::ng-deep` ve `!important` kullanılmaz.
- Takvimdeki randevu bloğu, gün başlığı ve saat aralığı kendi başına birer düğmedir; standart aksiyon butonunun sabit yüksekliğine zorlanmaz.
- Simgeler `main.ts` içindeki satır içi SVG bileşeninden gelir; simge yazı tipi ya da ek paket yoktur.

## Kontrol

- Masaüstü: 1440 × 1000; telefon: 390 × 844.
- Gerçek API ve PostgreSQL ile arayüzden kayıt oluşturma ve çakışma uyarısı doğrulandı.
- Form, ayrıntı penceresi, sonuçsuz arama ve dar ekran taşmaları kontrol edildi.

[Bileşen kütüphanesi belgeleri](https://material.angular.dev)
