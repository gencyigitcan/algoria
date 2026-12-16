# FDE Yazılım Ödevi: Pelikan'daki sohbet botu

Merhaba, ödevimize ayırdığınız zaman için teşekkür ederiz.

## Senaryo

NextReach'te Forward Deployed Engineer olarak çalışıyorsunuz. NextReach'in kural tabanlı sohbet botu, kurgusal müşterimiz Pelikan Endüstri'nin kendi sunucusunda üç haftadır çalışıyor. Bot, açılış sayfasındaki «Bize Ulaşın» formunun yerini aldı ve talepleri Pelikan'ın kullandığı Hasat CRM'e aktarıyor. Pelikan'ın satış müdürü bir şikâyet açtı: «Pazartesiden beri bazı talepler CRM'de iki kez görünüyor, bazıları hiç gelmiyor, acil işaretleri de saçma.» Sahaya siz iniyorsunuz.

## Başlangıç deposu

https://github.com/berkaygeldec/nextreach-iletisim

Depoyu klonlayın. Node.js 24 ya da üstü yeterli; `npm install` gerekmez, ağ bağlantısı istemez. `npm start` uygulamayı ve sahte Hasat CRM'i birlikte açar, `npm test` görünür testleri koşar. Önce `README.md`'yi, sonra `TICKET.md`'yi ve `docs/` klasörünü okuyun.

## Süre

Tahmini süre 180 dakikadır. 240 dakikayı geçmeyin; daha uzun çalışmak ya da listede fazladan iş yapmak puan getirmez. Teslim için 5 gününüz var; süreyi bu pencere içinde dilediğiniz gibi bölebilirsiniz.

## Dört bölüm

- **0 · Kurulum ve okuma (15 dk).** Uygulamayı çalıştırın, belgeleri okuyun. `TESLIM.md`'nin «Öncelik» bölümünü yazıp ilk commit'inizi atın.
- **A · Arıza ayıklama (60 dk).** Şikâyetteki sorunların nedenlerini bulun ve düzeltin. Her biri için kanıtınızı not edin ve bir regresyon testi yazın.
- **B · Entegrasyon ve özellik (75 dk).** `TALEPLER.md`'deki T1 zorunludur. Kalan süreyle listeden ne yapacağınızı siz seçin; liste bilerek süreye sığmayacak kadar uzun. Neyi yapmadığınızı ve nedenini yazmak da işin parçası.
- **C · Notlar ve teslim (30 dk).** `TESLIM.md`'yi tamamlayın ve teslim paketini kurun.

## Teslim

Değişikliklerinizi `starter` etiketinin üstüne küçük, anlamlı commit'lerle yapın. Sonra `npm run teslim` komutunu çalıştırın. Komut `teslim/teslim.zip` dosyasını kurar; içinde `TESLIM.md`, `GIT_LOG.txt`, `CHANGES.diff.txt` ve test özeti `TEST_CIKTISI.txt` bulunur. Platforma yalnız bu ZIP'i yükleyin. ZIP'e yalnız commit'lenmiş değişiklikler girer. Komut paketin boyutunu da denetler: değerlendirmenin okuyabileceği sınıra yaklaşırsa uyarır, aşarsa paketi kurmaz.

## Sözleşme

`docs/sozlesme.md`'deki uç noktaların, alanların ve dışa aktarılan fonksiyonların adlarını değiştirmeyin; kendi testlerimiz bunlara dayanır. Yeni uç nokta, alan ya da fonksiyon ekleyebilirsiniz. Pelikan'ın sunucusu internete kapalı olduğu için yeni bir çalışma zamanı paketi eklemeyin. Kimlik doğrulama, yetkilendirme ve webhook imzası bu ödevin kapsamı dışındadır (`TALEPLER.md`, «Kapsam dışı»).

## Yapay zekâ kuralları

Ödevde yapay zekâ araçlarını (Claude Code, Cursor, Copilot, ChatGPT ve benzerleri) kullanabilirsiniz. Kullandıysanız `TESLIM.md`'nin «YZ kullanımı» bölümüne hangi aracı neyde kullandığınızı, neyi değiştirdiğinizi ya da reddettiğinizi ve nasıl doğruladığınızı yazın. Kodun ve kararların sahibi sizsiniz. Ödevden sonraki 60 dakikalık görüşmenin ilk iki bölümü (kendi kodunuzu anlatmak ve küçük bir hatayı ayıklamak) yapay zekâ olmadan, ekranınız paylaşılarak yapılır; üçüncü bölümde yapay zekâ serbesttir ve ekranınızın tamamı görünür.

## Değerlendirme nasıl yapılır

Gönderdiğiniz dosyaları bir yapay zekâ asistanı okuyup ekibimize kanıt özeti ve görüşmede sorulacak soru önerileri hazırlar; kodunuzu ayrıca kendi testlerimizle çalıştırırız. Puanı ve kararı insanlar verir. Değerlendirmeye ya da sonuca itiraz etmek, insan incelemesi istemek ya da ek süre, erişilebilirlik ve görüşme dili gibi bir düzenleme talep etmek için burak.turker@algoriaventures.com adresine yazabilirsiniz. Ödev kurgusaldır; çalışmanız ürünlerimizde kullanılmaz.

İyi çalışmalar!
