# 04 — Uygulama Planı ve Gereksinim İzlenebilirliği (Execution & Traceability)

**Durum:** Tamamlandı — 6 commit, 20 test geçiyor  
**Sorumlu Roller:** `Orchestrator`, `software-architect`

---

## 1. Atomik Git Commit Yol Haritası (`starter..HEAD`)

`ODEV.md` kuralı gereği değişiklikler `starter` etiketinin üstüne küçük, anlamlı ve atomik commit'lerle işlenecektir:

| Sıra | Commit Başlığı (Gerçekleşen) | Kapsam / Sorumlu Agent | Değişen Dosyalar |
| :--- | :--- | :--- | :--- |
| **1** | `docs: öncelik planını ve kapsam kararlarını yaz` | `product-case-analyst` | `TESLIM.md` |
| **2** | `fix(leads): e-posta normalleştirmesi, KVKK log koruması ve SQLite kilit dayanıklılığı` | `backend-engineer`, `data-database-architect` | `intake.ts`, `repository.ts`, `log.ts`, `db.ts`, `tests/leads.test.ts` |
| **3** | `fix(hours): yanıt süresi ve bot kapanış mesajını İstanbul mesaisine sabitle` | `backend-engineer`, `frontend-engineer` | `business-hours.ts`, `chatbot.js`, `tests/business-hours.test.ts`, `tests/web.test.ts` |
| **4** | `fix(crm): sabit idempotency-key, 429/4xx hata yönetimi ve idempotent webhook` | `backend-engineer` | `hasat-client.ts`, `sync-worker.ts`, `webhook.ts`, `repository.ts`, `tests/crm-sync.test.ts` |
| **5** | `feat(crm): T1 CRM durumu, yeniden deneme, mutabakat ve T3 anlık aktarım` | `backend-engineer`, `frontend-engineer` | `crm/*`, `server.ts`, `main.ts`, `admin.html`, `admin.js`, `styles.css`, `tests/crm-sync.test.ts` |
| **6** | `feat(admin): T2 acil ve mesai dışı taleplerin öne çıkarılması` | `frontend-engineer`, `qa-verification-engineer` | `admin-sort.js`, `admin.html`, `admin.js`, `styles.css`, `tests/web.test.ts` |

Not: `TESLIM.md` bölüm 2–7 ayrı commit değil, ilk commit'e işlendi (geçmiş `fixup` ile temizlendi). Gerçek geçmiş: `nextreach-iletisim-gecmis` dalı.

--- | :--- | :--- | :--- |
| **Commit 1** | `docs: öncelik planını belirle (Bölüm 0)` | `product-case-analyst` | `TESLIM.md` (Yalnızca «1. Öncelik» bölümü) |
| **Commit 2** | `fix(leads): e-posta normalleştirmesi, KVKK log koruması ve SQLite kilit dayanıklılığı` | `backend-engineer`, `data-database-architect` | `apps/api/src/leads/intake.ts`, `apps/api/src/leads/repository.ts`, `apps/api/src/shared/log.ts`, `apps/api/src/db.ts`, `tests/leads.test.ts` |
| **Commit 3** | `fix(hours): yanıt süresi ve bot kapanış mesajını İstanbul mesaisine sabitle` | `backend-engineer`, `frontend-engineer` | `apps/api/src/leads/business-hours.ts`, `apps/web/public/chatbot.js`, `tests/business-hours.test.ts`, `tests/web.test.ts` |
| **Commit 4** | `fix(crm): deterministik idempotency-key, 429/4xx hata yönetimi ve idempotent webhook` | `backend-engineer` | `apps/api/src/crm/hasat-client.ts`, `apps/api/src/crm/sync-worker.ts`, `apps/api/src/crm/webhook.ts`, `tests/crm-sync.test.ts` |
| **Commit 5** | `feat(crm): T1 CRM durumu, tekil yeniden deneme, mutabakat ve T3 anlık tetikleme` | `backend-engineer`, `frontend-engineer` | `apps/api/src/crm/*`, `apps/api/src/http/server.ts`, `apps/api/src/main.ts`, `apps/web/public/admin.html`, `apps/web/public/admin.js`, `apps/web/public/styles.css`, `tests/crm-sync.test.ts` |
| **Commit 6** | `feat(admin): T2 acil/mesai dışı öne çıkarma ve T5 arama/filtre` | `frontend-engineer`, `qa-verification-engineer` | `apps/web/public/admin-sort.js`, `apps/web/public/admin.html`, `apps/web/public/admin.js`, `apps/web/public/styles.css`, `tests/web.test.ts` |
| **Commit 7** | `docs: teslim notlarını tamamla (Bölüm C)` | `security-reliability-reviewer`, `Orchestrator` | `TESLIM.md` (Tüm bölümler + sözcük ve diff sınırı doğrulaması + `npm run teslim`) |

---

## 2. Gereksinim — Kök Neden — Test İzlenebilirlik Matrisi

| Kapsam | Kök Neden / Talep | Hedef Modül | Yazılacak / Doğrulanacak Regresyon Testi | Durum |
| :--- | :--- | :--- | :--- | :--- |
| Kayıp talepler (`429` / `4xx`) | `RCA-1` | `hasat-client.ts`, `sync-worker.ts` | `429 Retry-After` alındığında `sent` işaretlenmez, hız sınırına uyulur ve sonra gönderilir; `422` `failed` olur | Tamamlandı |
| Çift CRM kaydı (timeout/ağ kopması) | `RCA-2` | `hasat-client.ts` | `dropResponses` / timeout sonrası yeniden denemede aynı `Idempotency-Key` ile tek Hasat kaydı oluşur | Tamamlandı |
| Büyük harf/boşluklu e-posta çift talep | `RCA-3` | `intake.ts`, `repository.ts` | `tests/leads.test.ts:32` + normalleştirilmiş `email` alanı doğrulaması | Tamamlandı |
| Çift webhook'un `sent` kaydı `failed` yapması | `RCA-4` | `webhook.ts`, `repository.ts` | Aynı `event.id` iki kez gönderildiğinde ikisi de `200` döner ve talep `sent` kalır | Tamamlandı |
| Cuma akşamı yanlış `respond_by` (UTC vs `UTC+3`) | `RCA-5` | `business-hours.ts` | `docs/is-kurallari.md` içindeki 4 örnek + Cuma 18:30 İstanbul (`15:30Z`) -> Pazartesi 11:00 İstanbul (`08:00Z`) | Tamamlandı |
| Yurt dışı (Almanya) ziyaretçide yanlış kapanış mesajı | `RCA-6` | `chatbot.js` | Pazartesi 17:00 CET (`16:00Z`) mesai dışı mesajı (`Salı`), hafta içi mesai içi ve hafta sonu (`Pazartesi`) testleri | Tamamlandı |
| Log'da telefon numarası sızıntısı (KVKK) | `RCA-7` | `intake.ts`, `log.ts` | Talep alındığında stdout/stderr log çıktısında telefon numarasının hiç geçmediği testi | Tamamlandı |
| Yedekleme anında `SQLITE_BUSY` | `RCA-8` | `db.ts` | `PRAGMA busy_timeout` ve dosya DB'de `WAL` modu doğrulaması | Tamamlandı |
| CRM durumu, Retry ve Reconcile | `T1` | `server.ts`, `crm/*`, `admin.*` | `404`, rızasız `4xx`, eşzamanlı çift `retry` tek kayıt, çok sayfalı + hız sınırlı `reconcile` (sahte `sent` kaydı düzeltme dahil) | Tamamlandı |
| Acil ve mesai dışı talepler üstte | `T2` | `admin-sort.js`, `admin.js` | Mesai dışı gelen normal talebin mesai içi normal talepten üstte olduğu ve grup içi `respond_by` sırasının korunduğu test | Tamamlandı |
| Anlık aktarım | `T3` | `server.ts`, `main.ts`, `sync-worker.ts` | `POST /api/leads` sonrası zamanlayıcı beklemeden arka plan aktarım (`crm-sync.test.ts`) | Tamamlandı |
| Arama ve filtre | `T5` | — | — | **Yapılmadı** (bkz. ADR-06) |
