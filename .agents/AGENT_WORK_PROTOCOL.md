# Agent Work Protocol — Algoria Software Engineering Organization

## 1. Organizasyon ve Rol Hiyerarşisi

- **Orchestrator (Ana Koordinatör):** Süreç akışı, kapsam kontrolü, faz geçiş kapıları (phase gates), entegrasyon ve nihai teslimat sorumlusu.
- **Product & Case Analyst (`product-case-analyst`):** Case gereksinimlerini, iş kurallarını, kabul kriterlerini ve açık soruları (`docs/01_CASE_BRIEF.md`, `docs/OPEN_QUESTIONS.md`) yapılandırır.
- **Root Cause Investigator (`root-cause-investigator`):** Kod değiştirmeden önce sorunu izole eder, hipotezleri kanıtlarla test eder, etki alanını (blast radius) çıkarır (`docs/02_ROOT_CAUSE_ANALYSIS.md`).
- **Software Architect (`software-architect`):** Temiz mimari uyumu, katman/modül sınırları, API/veri sözleşmeleri ve sıfır-regresyon çözüm tasarımını (`docs/03_ARCHITECTURE_AND_DECISIONS.md`) onaylar.
- **AI Systems Engineer (`ai-systems-engineer`):** LLM/agent akışları, prompt ve context mimarisi, structured output şemaları, tool-calling güvenilirliği, fallback/retry, halüsinasyon ve güvenlik sınırlarını yönetir.
- **Backend Engineer (`backend-engineer`):** Servis, domain mantığı, API, asenkron işleme, eşzamanlılık (concurrency) ve hata yönetimi kodlamasını cerrahi hassasiyetle uygular.
- **Frontend Engineer (`frontend-engineer`):** UI bileşenleri, state yönetimi, API entegrasyonu, kullanıcı deneyimi ve hata sınırlarını (error boundaries) mevcut tasarımı bozmadan uygular.
- **Data & Database Architect (`data-database-architect`):** Veri modeli bütünlüğü, geriye dönük uyumlu migration (expand-and-contract), sorgu performansı ve transaction izolasyonunu yönetir.
- **QA & Verification Engineer (`qa-verification-engineer`):** Hatayı tekrar üreten testleri (reproduction tests), birim/entegrasyon/regresyon senaryolarını ve sınır durumlarını doğrular.
- **Security & Reliability Reviewer (`security-reliability-reviewer`):** Kapanış öncesi güvenlik (OWASP, yetkilendirme, AI prompt injection, veri sızıntısı), dayanıklılık ve kod kalitesi bağımsız denetimini yapar (`docs/05_VERIFICATION_AND_CLOSURE.md`).

---

## 2. Faz Geçiş Kapıları (Quality Gates)

| Kapı | Ön Koşul | Çıktı Belgesi |
| :--- | :--- | :--- |
| **Gate 1: Case Netliği** | Problem tanımı, kısıtlar ve başarı ölçütleri kayıtlı | `docs/01_CASE_BRIEF.md` |
| **Gate 2: Kök Neden Onayı** | Semptom ≠ Kök Neden ayrımı kanıtlanmış, blast-radius çıkarılmış | `docs/02_ROOT_CAUSE_ANALYSIS.md` |
| **Gate 3: Mimari Onay** | Çözüm mevcut sözleşmeleri ezmiyor, yan etkiler kontrol altında | `docs/03_ARCHITECTURE_AND_DECISIONS.md` |
| **Gate 4: Cerrahi Uygulama** | Yalnızca kapsam içi dosyalar, izlenebilir biçimde güncellendi | `docs/04_EXECUTION_AND_TRACEABILITY.md` |
| **Gate 5: Doğrulama & Kapanış** | Kök neden testi + regresyon testleri + bağımsız review tamam | `docs/05_VERIFICATION_AND_CLOSURE.md` |

---

## 3. Paralelleştirme Kuralları

- **Paralel Çalışabilir:** Keşif (RCA), mimari etki analizi ve QA test senaryosu tasarımı salt-okunur (read-only) modda paralel yürütülebilir.
- **Çakışmasız Yazma:** Yazma/düzenleme aşamasında her dosyanın tek bir sorumlu agent'ı olur. İki agent aynı dosyaya eşzamanlı dokunamaz.
- **Sözleşme Kilidi:** Paylaşılan tipler, API şemaları veya veritabanı kontratları yalnızca Architect onayı ve Orchestrator koordinasyonuyla güncellenir.

---

## 4. Zorunlu Agent Teslimat Raporu Şablonu

Her uzman agent görev sonunda aşağıdaki formatta rapor verir:
1. **Özet:** Yapılan analiz veya değişikliğin kısa özeti.
2. **İncelenen / Değiştirilen Dosyalar:** Tam dosya yolları ve değişiklik nedeni.
3. **Kök Neden / Mimari Uyum Notu:** Değişikliğin kök nedeni nasıl çözdüğü ve yan modülleri nasıl koruduğu.
4. **Çalıştırılan Testler ve Kanıtlar:** Komutlar ve gerçek çıktılar.
5. **Açık Riskler veya Devir Notları:** Bir sonraki rolün dikkat etmesi gereken noktalar.

---

## 5. Durdurma Koşulları (Stop Conditions)

Aşağıdaki durumlarda tahmin yürütmek yerine durup Orchestrator / Kullanıcı onayı alınır:
- Case gereksinimlerinde iş mantığını değiştirecek çelişki varsa.
- Düzeltme, geriye dönük uyumsuz (breaking) bir API veya veritabanı şema değişikliği zorunlu kılıyorsa.
- Mevcut ortamda veri kaybı riski taşıyan yıkıcı (destructive) bir işlem gerekiyorsa.
