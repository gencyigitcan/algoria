# Algoria — AI-First Software Engineering & Case Resolution Workspace

Bu dizin, yapay zeka odaklı ürün geliştiren yazılım organizasyonu standartlarında teknik vaka (case) analizi, **kanıta dayalı Kök Neden Analizi (RCA)** ve **sıfır-regresyon ("bir yerleri ezmeden")** prensibiyle mimariye uygun çözüm üretmek üzere yapılandırılmıştır.

## Dizin Yapısı

```text
Algoria/
├── Intent.md                        # Proje misyonu, başarı ölçütleri ve 7 fazlı mühendislik ilkeleri
├── AGENTS.md                        # Ana Orchestrator talimatları ve değişiklik kontrol kuralları
├── .agents/
│   ├── AGENT_WORK_PROTOCOL.md       # Rol hiyerarşisi, kalite kapıları (Gate 1-5) ve koordinasyon protokolü
│   ├── SECURITY_AND_SAFETY.md       # Stabilite, güvenlik ve AI/LLM güvenilirlik korkulukları
│   ├── agents/                      # Uzman yazılım geliştirme ekibi agent tanımları (9 uzman rol)
│   ├── rules/                       # Her zaman aktif RCA ve sıfır-regresyon kuralları
│   └── skills/                      # Kök neden analizi, cerrahi düzeltme ve kapanış doğrulama rehberleri
└── docs/
    ├── 01_CASE_BRIEF.md             # Vaka özeti, gereksinimler ve korunacak davranışlar
    ├── 02_ROOT_CAUSE_ANALYSIS.md    # Semptom, iz sürme, hipotezler, 5-Neden ve etki alanı (blast radius)
    ├── 03_ARCHITECTURE_AND_DECISIONS.md # Mimari çözüm tasarımı ve ADR kayıtları
    ├── 04_EXECUTION_AND_TRACEABILITY.md # Dosya sahipliği ve gereksinim-kod-test izlenebilirlik matrisi
    ├── 05_VERIFICATION_AND_CLOSURE.md   # Tekrar üretim testi, regresyon kanıtları ve kapanış raporu
    └── OPEN_QUESTIONS.md            # Varsayım yerine açık soru takip tablosu
```

## Çalışma Akışı

1. **Case Intake:** Vaka bilgileri ve mevcut kod/log girdileri `docs/01_CASE_BRIEF.md` içine işlenir.
2. **Root Cause Analysis:** Koda dokunmadan önce `root-cause-investigator` ile kök neden ve etki alanı `docs/02_ROOT_CAUSE_ANALYSIS.md` içinde kanıtlanır.
3. **Architecture & Safety Plan:** `software-architect` mevcut sözleşmeleri koruyan mimari çözümü `docs/03_ARCHITECTURE_AND_DECISIONS.md` içinde onaylar.
4. **Surgical Execution & Verification:** Uzman mühendis rolleri yalnızca kapsam içi dosyaları günceller; `qa-verification-engineer` ve `security-reliability-reviewer` doğrulamasıyla case kapatılır.
