---
trigger: always_on
description: "Enforces Root Cause Analysis (RCA) before coding and strict zero-regression, surgical change discipline."
---

# Non-Regression & Root-Cause-First Rules

- **Teşhis Önce Gelir:** Kök neden (`docs/02_ROOT_CAUSE_ANALYSIS.md`) kanıtlarıyla belirlenmeden uygulama kodunda düzeltmeye başlama.
- **Bir Yerleri Ezme (Minimal Blast Radius):** Yalnızca sorunla doğrudan ilişkili modüllere müdahale et. Çalışan yan modüllerde kapsam dışı refactor, biçimlendirme veya isim değişikliği yapma.
- **Sözleşme Bütünlüğü:** Mevcut API yanıtlarını, fonksiyon imzalarını, veritabanı şemalarını ve paylaşılan tipleri onay olmadan kırma.
- **Varsayım Yok:** Gereksinimlerde maddi bir belirsizlik varsa sessizce tahmin yürütme; `docs/OPEN_QUESTIONS.md` üzerinden netleştir.
