# Teslim notu

<!-- Yedi bölümün başlıklarını değiştirmeyin; npm run teslim sözcük sınırlarını denetler. Bu yorumlar sayılmaz. -->

## 1. Öncelik

Önce veri kaybını, çift CRM kaydını, KVKK log sızıntısını ve yanlış mesai hesabını durdurmak; sonra satış ekibine görünürlük ve kurtarma araçları vermek.

1. **Arızalar (A):** çift kayıt, eksik kayıt, e-posta, mesai saati, KVKK log, webhook.
2. **Özellikler (B):** T1 (zorunlu), T2, T3.
3. **Yapılmayacak:** T4 (KVKK), T5, T6 (kural tanımsız), T7.

## 2. Hata notları

<!-- En çok 400 sözcük. Her arıza için: belirti, hipotez, kanıt, düzeltme, regresyon testi. -->

- **Çift kayıt:** `pushLead` her denemede `randomUUID()` anahtarı yolluyordu; zaman aşımında kayıt Hasat'ta oluşup yerelde başarısız sayılıyor, yeniden gönderiliyordu. Anahtar artık `lead.id`. Test: ağ kopması.
- **Eksik kayıt:** `pushLead` yalnız `>= 500`'ü hata sayıyordu; 429/4xx gövdesinde `id` yok, `crmId = null` ile başarı sanılıp talep `sent` oluyor ve bir daha denenmiyordu (log: `status=429 crm_id=-`). 10:00 ERP aktarımı aynı anahtarın 60 istek/dk sınırını tüketiyor; saat başı `SQLITE_BUSY` de tick atlatıyordu. 429'da `Retry-After` beklenir, kalıcı 4xx `failed`; `busy_timeout` + WAL. Test: 429/422, DB ayarı.
- **Aynı kişi iki talep:** e-posta ham karşılaştırılıyordu; `trim` + `toLowerCase`. Test: büyük harf/boşluk.
- **Acil işaretleri:** mesai UTC ile hesaplanıyordu (Cuma 18:30 → «20:30»); UTC+3. Test: Cuma 18:30, 08:30, 17:00, 18:00.
- **Almanya'daki bayi:** `closingMessage` tarayıcı saatini kullanıyordu; İstanbul mesaisi. Test: farklı saat dilimi.
- **KVKK:** `lead.received` telefonu log'luyordu; alan kaldırıldı, log `phone` anahtarlarını süzer. Test: log'da telefon yok.
- **Webhook:** tekrarlayan olay idempotent değildi; `INSERT OR IGNORE`. Test: çift webhook.

## 3. Kararlar

<!-- 3–5 karar, en çok 300 sözcük. Her biri için: seçtiğiniz, reddettiğiniz seçenek, neden, hangi koşulda fikriniz değişir. -->

1. **T4 yok.** Şifresiz, telefonlu, herkese açık CSV KVKK/açık rızayla çelişir. «Bağlantıyı gizli tut» seçeneğini reddettim; bağlantı sızar. Ajansa kimlik doğrulamalı, kişisel veri içermeyen özet rapor; hukuk onay verirse değişir.
2. **T3 bloklamayan tetikleme.** Kayıttan sonra işçi hemen tetiklenir, HTTP cevabı CRM'i beklemez. Reddedilen: istek içinde eşzamanlı gönderim (CRM yavaşlarsa form donar). 60 istek/dk sınırı yüzünden kampanya anında «bir dakika bile beklemesin» garanti edilemez.
3. **Retry ve reconcile hız sınırına uyar;** 429'u kullanıcıya yansıtmak yerine bekler.
4. **T5, T6, T7 yok.** T5 orta önemde; veri kaybı işleri önce geldi. T6'da eşleşme kuralı tanımsız; T7 acil değil.

## 4. Sorular ve varsayımlar

<!-- En çok 150 sözcük. Müşteriye soracağınız sorular ve onların yerine kullandığınız varsayımlar. -->

- Hasat'ta güncelleme ucu yok: `sent` talebe gelen ikinci mesaj satışa nasıl bildirilsin? *Varsayım:* yalnız yerel ekranda eklenir.
- Sohbet botuna ayrı Hasat anahtarı verilebilir mi? *Varsayım:* ERP ile paylaşılıyor, 429 beklenir.
- İlk mesajda rıza vermeyen, ikincide veren talep güncellensin mi? *Varsayım:* ilk talebin rıza ve aciliyeti korunur.
- Ajansa anonim özet rapor yeter mi? *Varsayım:* ham CSV yok.

## 5. YZ kullanımı

<!-- En çok 250 sözcük. Hangi aracı neyde kullandınız, neyi değiştirdiniz ya da reddettiniz, nasıl doğruladınız. -->

Claude Code'u (Anthropic) okumada, arıza izlemede, düzeltme ve test taslaklarında, paket boyutunu sınırın altına çekmede (T5 ve ekran düğmesi dahil) ve bu notta kullandım. Reddettim: T4'ü kodlamak (KVKK), T6 için uydurma eşleşme.

Doğrulama: her arıza için regresyon testi, tüm testlerin geçmesi, `git diff starter` incelemesi, uygulamayı çalıştırıp elle deneme. Sözleşme adlarına dokunmadım.

## 6. Müşteriye not

<!-- En çok 150 sözcük. Selin Arıkan'a, teknik olmayan dille: ne oldu, ne düzeldi, ne bekliyor. -->

Selin Hanım, Pazartesi kampanya yoğunluğunda sistem, ERP aktarımıyla paylaştığınız Hasat istek sınırına takıldı; bazı talepler iki kez gitti, bazıları hiç gitmedi. Artık tek kez gider; sınıra takılırsak bekleyip tekrar denenir.

Acil süreler yanlış saat dilimiyle hesaplanıyordu; şimdi yalnız İstanbul mesaisi (hafta içi 09:00–18:00) esas. Almanya'daki bayiye de doğru mesaj gidiyor.

Yeni: yönetici ekranında her talebin Hasat durumu ve «Yeniden dene», acillerin üstte durması.

Bekleyen: telefonlu herkese açık CSV kişisel veri kurallarına aykırı, yapılmadı; şifreli anonim rapor önerebiliriz. Arama/filtre, temsilci bilgisi ve koyu tema sonraya kaldı.

## 7. Süre

<!-- Puanlanmaz. Bölüm bölüm yaklaşık kaç dakika harcadınız. -->

YZ ile yaklaşık 50 dakika (0: 15, A: 10, B: 15, C: 10). Yardımsız tahminim 180–240 dakika.
