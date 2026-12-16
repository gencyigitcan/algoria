# 05 — Doğrulama, Regresyon Kanıtları ve Case Kapanış Raporu

**Durum:** Tamamlandı  
**Sorumlu Roller:** `qa-verification-engineer`, `security-reliability-reviewer`

## 1. Kök Neden Tekrar Üretim Testi (Red → Green)
- **Çözüm Öncesi:** `pushLead` 429/4xx cevabını başarı sayıp talebi `sent` yapıyor, her denemede yeni `Idempotency-Key` gönderiyor, mesai UTC ile hesaplanıyor, telefon log'a yazılıyordu (RCA-1…8).
- **Çözüm Sonrası:** Aşağıdaki testler ve çalışan uygulamada elle deneme (kayıt, büyük harfli e-posta ile birleşme, rızasız talep, `retry` 400/404, `reconcile` 200, log'da telefon yok).

## 2. Regresyon, Build ve Sınır Durumu Kontrolleri
| Kontrol Türü | Çalıştırılan Komut / Senaryo | Sonuç | Notlar |
| :--- | :--- | :--- | :--- |
| Build & Type Check | Çalışma zamanı bağımlılığı ve derleme adımı yok (Node 24 doğrudan `.ts` çalıştırır) | Uygulanamaz | `package.json` değişmedi |
| Birim / Entegrasyon | `node --test "tests/**/*.test.ts"` | 20/20 geçti (temiz klonda da) | RCA-1…9, T1, T2, T3 kapsanıyor |
| Sınır Durumları | Cuma 18:30, 08:30, 17:00, 18:00 sınırı; 429 `Retry-After`; 422 kalıcı hata; çift webhook; eşzamanlı çift `retry`; sayfalı `reconcile` | Geçti | `tests/*.test.ts` |
| Elle uçtan uca | `scripts/start.ts` ile API + sahte CRM; kayıt, retry, reconcile | Geçti | Geçici DB kullanıldı |
| Kök neden testi (RCA-9) | `crm-sync.test.ts` «saat sabitken» adımı, düzeltme geri alınarak | Kırmızı → yeşil | Düzeltmesiz `3 ≠ 4`; düzeltmeyle geçti |
| Gizli test benzeri deneyler | Depo dışı geçici testler: sabit saat + gerçek bekleme, `Retry-After: 0`, pencere 3/600 ms yoklama; `retry` (429, eşzamanlı ×5 + kopan cevap, `crm_id`'siz eski `sent`, CRM kapalı, 422); `reconcile` (24 kayıt, sayfa 2, sınır 3/500 ms) | 13/13 geçti | Depoya eklenmedi (boyut sınırı) |
| Teslim paketi | `scripts/teslim.ts` | Kuruldu | Alıntılı boyut 53.936 / 54.000 (50.000 uyarı eşiğinin üstünde) |

## 3. Bağımsız Güvenlik ve Mimari İnceleme (Gate 5 Review)
- [x] Yalnızca onaylı kapsamdaki dosyalara müdahale edildi.
- [x] Mevcut API, veri ve tip sözleşmeleri korundu (dışa aktarılan adlar değişmedi; yalnız imzalar genişletildi, `package.json` değişmedi).
- [x] Hassas veri, secret veya debug kalıntısı yok (log'da telefon yok, test anahtarları sahte).
- [x] Kabul ölçütleri test kanıtıyla eşleşti. T5 bilinçli olarak yapılmadı (ADR-06).

### Bilinen sınırlar (düzeltilmedi, bilinçli)
- Hasat `Idempotency-Key` yalnız 24 saat geçerli: Hasat'ta kaydı oluşmuş ama yerelde `failed` kalmış bir talep 24 saatten sonra «Yeniden dene» ile gönderilirse çift kayıt açılabilir. Önlem: eski talepte önce `POST /api/crm/reconcile`.
- Geçici hatada 5 denemeden (`MAX_ATTEMPTS`, başlangıç davranışı) sonra talep `failed` olur ve elle «Yeniden dene» ister; otomatik geri çekilme (backoff) yok.
- Düzeltme öncesi kayıtların `respond_by` ve büyük harfli `email` değerleri geriye dönük düzeltilmedi (göç betiği yok); `crm_id`'siz eski `sent` kayıtlar `reconcile` ile kuyruğa döner.
- Bilinmeyen `external_ref` taşıyan webhook (ör. ERP kayıtları) başlangıçtaki gibi `404` alır.
- WAL modu `-wal` dosyası üretir; Pelikan BT'nin yedekleme betiği dosya kopyalıyorsa bunu da almalıdır (OQ-05).
- Bozuk yüzde kodlu statik yol (`GET /%E0%A4%A`) başlangıçtaki gibi yakalanıp `500` döner (süreç çökmez).

## 4. Yönetici Kapanış Özeti
> Talepler 429 cevabında sahte `sent` olduğu, her denemede yeni `Idempotency-Key` gittiği, mesai UTC ile hesaplandığı ve e-posta normalleştirilmediği için kayboluyor veya çiftleniyordu. Sabit anahtar, `Retry-After` uyumu, İstanbul mesaisi, e-posta normalleştirme, log koruması ve SQLite dayanıklılığı ile düzeltildi. T1 (durum, yeniden deneme, mutabakat), T2 ve T3 eklendi. T4 KVKK nedeniyle reddedildi; T5, T6, T7 yapılmadı. Süre bölümü tahminidir.
