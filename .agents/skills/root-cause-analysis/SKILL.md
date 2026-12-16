---
name: root-cause-analysis
description: Step-by-step runbook for diagnosing software and AI-system defects via hypothesis testing, 5-Whys, and blast-radius mapping before touching code.
---

# Root Cause Analysis (RCA) Runbook

Bir hata, performans darboğazı, tutarsız AI davranışı veya mimari arıza incelenirken aşağıdaki adımları sırasıyla uygula:

1. **Semptom Kaydı:** Ne bozuldu, hangi girdi/koşul altında bozuldu, beklenen vs. gerçekleşen çıktı nedir?
2. **Uçtan Uca İz Sürme (Trace):** Giriş noktasından (UI / API / Webhook / Prompt) veri katmanına veya model yanıtına kadar çağrı zincirini dosya ve satır numaralarıyla çıkar.
3. **Hipotez Matrisi:** Olası nedenleri listele (H1, H2, H3). Her birini kod/log/veri kanıtıyla doğrula veya ele.
4. **5 Whys (5 Neden):** Yüzeysel hatadan ("null döndü") gerçek kök nedene ("asenkron yarış durumunda doğrulama katmanı atlandığı için sözleşme ihlal edildi") in.
5. **Blast Radius (Etki Alanı) Haritası:** Düzeltilecek bileşene bağımlı olan tüm upstream/downstream modülleri ve korunması gereken sözleşmeleri listele.
6. **Kayıt:** Tüm bulguları `docs/02_ROOT_CAUSE_ANALYSIS.md` içine yaz ve kodlamaya ancak kök neden kesinleştikten sonra geç.
