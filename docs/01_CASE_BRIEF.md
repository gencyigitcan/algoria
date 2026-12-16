# 01 — Case Brief & Requirements (FDE Yazılım Ödevi: Pelikan'daki Sohbet Botu)

**Durum:** Tamamlandı — vaka çözüldü, teslim paketi kuruldu (bkz. `05_VERIFICATION_AND_CLOSURE.md`)  
**Sorumlu Rol:** `product-case-analyst`  
**Kaynak:** `case/ODEV.md`

---

## 1. Vaka Özeti (Case Summary)
- **Rol:** NextReach — Forward Deployed Engineer (FDE)
- **Müşteri & Ortam:** Pelikan Endüstri (kendi sunucusunda / on-premise, **internete kapalı** ortamda 3 haftadır çalışan sistem).
- **Sistem:** Açılış sayfasındaki «Bize Ulaşın» formunun yerini alan **kural tabanlı sohbet botu** ve talepleri aktardığı **Hasat CRM** (yerelde sahte/mock Hasat CRM ile birlikte çalışır).
- **Müşteri Şikâyeti (Satış Müdürü):**
  > *«Pazartesiden beri bazı talepler CRM'de iki kez görünüyor, bazıları hiç gelmiyor, acil işaretleri de saçma.»*

---

## 2. Gözlenen Sorunlar ve İncelenecek 3 Ana Arıza Ekseni (Bölüm A)
1. **Mükerrer Kayıt (Duplicate Leads):** Bazı taleplerin Hasat CRM'de **iki kez** görünmesi (idempotency, retry, double-submit, event/webhook tekrarı veya race condition şüphesi).
2. **Kayıp Talep (Missing / Dropped Leads):** Bazı taleplerin Hasat CRM'e **hiç ulaşmaması** (sessiz hata yutma, doğrulama/mapping uyumsuzluğu, geçici CRM hatasında kayıp, queue/async drop şüphesi).
3. **Hatalı Aciliyet İşaretlemesi (Broken Urgency Flagging):** «Acil» işaretlerinin anlamsız/hatalı atanması (kural motoru önceliği, Türkçe karakter/büyük-küçük harf/kelime sınırı eşleşmesi, boolean/string dönüşümü veya negatif ifade kaçırma şüphesi).

---

## 3. Ödev Bölümleri ve Teslimat Yapısı
| Bölüm | Başlık | Kritik Gereksinim ve Çıktı |
| :--- | :--- | :--- |
| **Bölüm 0** | Kurulum ve Okuma | `README.md`, `TICKET.md`, `docs/` okunacak. Uygulama ve testler çalıştırılacak. **`TESLIM.md` «Öncelik» bölümü yazılıp ilk commit atılacak.** |
| **Bölüm A** | Arıza Ayıklama (RCA & Fix) | Şikâyetteki sorunların kök nedenleri kanıtlarıyla bulunacak, düzeltilecek, kanıtlar not edilecek ve **her biri için regresyon testi** yazılacak. |
| **Bölüm B** | Entegrasyon ve Özellik | `TALEPLER.md` içindeki **`T1` zorunludur**. Diğer talepler arasından bilinçli önceliklendirme yapılacak; **neyin yapıldığı kadar neyin neden yapılmadığı da** belgelenecek. |
| **Bölüm C** | Notlar ve Teslim | `TESLIM.md` («YZ kullanımı» dahil) eksiksiz tamamlanacak, tüm değişiklikler commit'lenmiş olarak `npm run teslim` ile `teslim/teslim.zip` üretilecek. |

---

## 4. Katı Kısıtlar ve Korunması Gereken Sözleşmeler (Non-Regression Invariants)
1. **Sözleşme Dokunulmazlığı (`docs/sozlesme.md`):**
   - Mevcut uç noktaların (endpoints), alanların (fields) ve dışa aktarılan fonksiyonların (exported functions) **adları kesinlikle değiştirilemez** (değerlendiricinin gizli otomasyon testleri bunlara dayanıyor).
   - Yeni uç nokta, alan veya fonksiyon **eklenebilir** (additive change serbest, breaking change yasak).
2. **Sıfır Harici Paket (Air-Gapped Kısıtı):**
   - Pelikan sunucusu internete kapalıdır; Node.js 24+ yerleşik modülleri dışında **yeni çalışma zamanı paketi (`npm install` / dependency) eklenemez** ve ağ bağlantısına ihtiyaç duyulamaz.
3. **Kapsam Dışı (Out-of-Scope):**
   - Kimlik doğrulama (AuthN), yetkilendirme (AuthZ) ve webhook imzası kapsam dışındadır (`TALEPLER.md` ile teyit edilecek).
4. **Git & Paket Boyutu Disiplini:**
   - Değişiklikler `starter` git etiketinin (`tag`) üstüne **küçük, atomik ve anlamlı commit'lerle** yapılmalıdır.
   - `npm run teslim` yalnızca **commit edilmiş** değişiklikleri paketler (`TESLIM.md`, `GIT_LOG.txt`, `CHANGES.diff.txt`, `TEST_CIKTISI.txt`) ve diff boyut sınırını denetler — gereksiz dosya/formatlama diff'i üretmekten kaçınılmalıdır!
5. **YZ Şeffaflığı ve Mülakat Hazırlığı:**
   - `TESLIM.md` «YZ kullanımı» bölümüne hangi aracın nerede kullanıldığı, hangi önerilerin değiştirildiği/reddedildiği ve nasıl doğrulandığı dürüstçe yazılacaktır.
   - Teslim sonrası 60 dk görüşmenin ilk iki bölümünde **YZ olmadan** kod anlatımı ve canlı hata ayıklama yapılacağı için üretilen her satır sade, okunabilir ve tamamen hakim olunabilir yapıda tutulacaktır.
