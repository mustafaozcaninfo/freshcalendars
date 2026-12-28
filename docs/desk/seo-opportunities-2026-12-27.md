# /news/ fırsat raporu: tıklamayı PDF'ler ve "fiyatlı menü / tam fikstür" getiriyor (27 Aralık 2026)

Girdi: Search Console tam dışa aktarımı (`scripts/news-gsc-export.mjs`, 12 Kasım-26 Aralık 2026, 45 gün, 321.966 sorgu-sayfa satırı), site sahibinin `^(\S+\s+){7,}\S+$` regex'iyle aldığı iki dışa aktarım (web ve görsel, son 3 ay), `docs/desk/traffic.json` (kendi okur ölçümümüz) ve `docs/desk/bing.json`.

## 1. Üç bulgu

**1. Google tıklamalarının üçte biri haber sayfasına değil, PDF'e gidiyor.** 45 günde /news/ altında yaklaşık 10.900 tıklamanın 3.468'i doğrudan bir PDF dosyasına indi (3.868 PDF, tıklama oranı %1,02; haber sayfalarında %0,57). Günlük raporlarımız (`search-console-pages.json`) PDF adreslerini saymıyordu, okur ölçümü de PDF açılışını göremiyor. Sonuç: çıktısı kazanan haber, masanın puan tablosunda "1 okur" görünüyordu.

| Haber | PDF tıklaması | Sayfa tıklaması |
|---|---:|---:|
| black-friday-2026-ad-tracker-walmart-target-best-buy | 254 | 9 |
| lunar-new-year-2027-year-of-the-goat | 155 | 5 |
| f1-calendar-2027-race-dates-sprint-weekends-printable | 136 | 3 |
| wetherspoon-christmas-menu-2026 | 125 | 5 |
| college-basketball-2026-27-key-dates-season-start-march-madness-printable | 113 | 1 |
| is-whole-foods-open-christmas-day-2026-christmas-eve-hours (yemek fiyat listesi) | 79 | 2 |
| social-security-cola-2027-scams-increase-chart | 78 | 0 |
| supercross-2027-schedule-anaheim-january-9-every-round | 54 | 1 |

**2. Tıklanan kelimeler belli.** Bulmaca ve mağaza dışındaki sorgularda gösterimin tıklamaya dönme oranı:

| Sorguda geçen kelime | Tıklama | Gösterim | Oran |
|---|---:|---:|---:|
| download | 119 | 2.976 | %4,00 |
| menu | 206 | 8.520 | %2,42 |
| prices | 145 | 6.818 | %2,13 |
| pdf | 483 | 23.890 | %2,02 |
| schedule | 189 | 19.025 | %0,99 |
| calendar | 325 | 85.880 | %0,38 |
| open / hours | 325 | 134.350 | %0,24 |
| when is / date | 115 | 81.728 | %0,14 |
| deadline / order by | 0 | 2.429 | %0,00 |

Site sahibinin 8+ kelimelik sorgu listesinde de aynı tablo: 1.000 sorgunun 301 tıklamasının 174'ü "pdf / free download" geçen 47 sorgudan geldi (oran %5,9; diğer kalıplar %0,2-0,3). Uzun sorguların çoğu bulmaca ipucu veya yapay zekâ modunun kurduğu cümleler ("identify tractor supply black friday deals, store hours, and online sale dates"); bunlar gösterim üretiyor, tıklama üretmiyor.

**3. Emek, getirisi en düşük kalıplara gidiyor.** Haber başına 45 günlük Google tıklaması (sayfa + PDF) ve 15 günlük gerçek okur:

| Kalıp | Haber | Tıklama/haber | Okur/haber |
|---|---:|---:|---:|
| ABD hazır bayram yemeği: menü ve fiyat | 17 | 21,4 | 31,1 |
| Birleşik Krallık pub/restoran menüsü ve fiyatı | 20 | 17,1 | 1,1 |
| TV'de film/özel yayın saati | 22 | 16,8 | 19,5 |
| Yıllık başvuru takvimi (ay takvimi, maaş dönemi, borsa tatili) | 24 | 15,2 | 7,6 |
| Eyalet finalleri / tek mekânlı turnuva | 22 | 14,7 | 4,0 |
| Birleşik Krallık açılış saatleri | 69 | 10,0 | 60,7 |
| Yıllık spor takvimi / fikstür | 64 | 7,6 | 4,6 |
| ABD "X açık mı" / saatler | 170 | 4,6 | 6,5 |
| Okul takvimi | 157 | 1,4 | 0,5 |
| Günün TV'de spor sayfası | 71 | 1,2 | 5,6 |
| Noel teslimat son tarihi | 27 | 1,1 | 3,1 |
| Takımın aylık maç programı | 154 | 0,6 | 2,1 |

Not: geçen haftaki "en çok görüntülenen" listesi (Shutterfly 57 bin vb.) Cloudflare kenar sayımıdır ve çoğu bottur; aynı sayfanın gerçek okuru 18'dir. Karar için `traffic.json` içindeki `beacon` ve Search Console tıklaması kullanılır.

## 2. Ne yapıyoruz

1. **Rapor körlüğü giderildi:** `scripts/news-gsc.mjs` artık her haberin PDF tıklamasını (`pdf`) yazıyor; `search-console.md` içinde "Printables Google ranks by themselves" bölümü var.
2. **Masa kuralı:** `docs/DESK.md` "A printable that ranks" talep türü ve "Write for the words that click" maddesi.
3. **İlk parti (23 konu) kuyruklarda** (`docs/desk/w1.md`, `w2.md`, `w3.md`, "printable-led"): Birleşik Krallık fiyatlı menüleri ve Sevgililer Günü yemek fırsatları, ABD Super Bowl / Sevgililer Günü / Paskalya hazır yemek fiyatları, 2027 ödeme çizelgeleri, dart-kriket-at yarışı fikstürleri, eyalet basketbol finalleri ve konferans turnuvası braketleri.

## 3. Sıradaki adaylar (henüz kuyrukta değil)

- **Ramazan 2027 imsakiyesi (şehir bazlı):** mevcut PDF 21. sırada olduğu halde 41 tıklama aldı; Ramazan şubat başında. Önce mevcut haberin güncellenmesi (arama masası brief'i), sonra şehir sayfaları için kaynak yöntemi kararı gerekir.
- **Birleşik Krallık zincirleri, yıl boyu fiyat listeleri:** Harvester, Beefeater, Brewers Fayre, Hungry Horse, Miller & Carter, Nando's, Greggs.
- **Paskalya ve Anneler Günü (ABD, 9 Mayıs) restoran menüleri ve fiyatları.**
- **Eyalet basketbol ve güreş finalleri:** futbol finallerinin kalıbı (GHSA, OSSAA, UIL) eyalet eyalet tekrarlanır.
- **2027 fikstürleri:** MLB takım takvimleri, County Championship, Super League, Grand National.

## 4. Azaltılması önerilenler (karar site sahibinde)

Okul takvimleri (157 haber, haber başına 1,4 tıklama), takımların aylık maç programları (154 haber, 0,6), aylar öncesinden yazılan "sports on TV today" sayfaları (71 haber, 1,2) ve teslimat son tarihi sayfaları (27 haber, 1,1).

## 5. Ek (28 Aralık): zamanlama, okur niyeti ve önümüzdeki beş hafta

**Tıklama etkinliğin dibinde gelir.** Etkinliği pencerede olan 668 haberde Google tıklamalarının %52'si etkinlikten iki gün önce ile bir gün sonrası arasında, %67'si son yedi günde geldi. Yayından etkinliğe kalan süreye göre haber başına tıklama: 0-1 gün 5,5; 2-3 gün 4,3; 4-7 gün 6,6; 8-14 gün 5,8; 15-30 gün 4,1; 31+ gün 4,3. Yeni haberlerin %98'i yayınlandığı gün veya ertesi gün Google'da gösterim aldı. Erken yazmak kazandırmıyor; `docs/DESK.md` "Near-term lane and closed templates".

**Sayfa soruyu cevaplıyor mu?** 45 günde 40+ gösterimli her sorgu, düştüğü haberin metniyle karşılaştırıldı: gösterimlerin %95'inde sorgunun bütün kelimeleri sayfada var. Açık kalan üç tür: sayfanın adını anmadığı banka/zincir, okurun kendi kelimesi ("stores", "timetable", "flyer", "playoffs", kısaltmalar) ve zincirin Noel saatleri sayfasına düşen başka tatil sorguları. Asıl sorun kelime değil sıra: Google gösterimlerimizin %87'si 8. sıra ve altında (tıklama oranı %0,4); aynı sayfalar 3-5. sırada %1,7 alıyor.

**Okur ilk ekranı okuyup çıkıyor.** Ortalama 42-70 saniye, sayfanın %15-29'u; görüntülemelerin yalnızca %2,6'sı site içinden geliyor. Cevap, ana tablo ve "sıradaki" bağlantı ilk ekranda olmalı.

**Önümüzdeki beş hafta.** Altı araştırma oturumu 29 Aralık-31 Ocak için 207 tarihli konu topladı: `docs/desk/trend-leads-2026-12-28.jsonl` (her satırda tarih, sorgu, resmi kaynak ve `source_ok`; `false` olanlar yazılmadan önce doğrulanır, çoğunun haberi zaten var). İlk 19'u kuyruklarda ("near-term"). Araştırma masası listeyi yedi günlük şeride göre kullanır.

**Kapanan beşinci kalıp:** yayın servislerinin aylık "new on" listeleri (14 haber, 45 günde toplam 5 tıklama).

## 6. Ek (28 Aralık): "8. sıradan ilk 5'e nasıl çıkılır?"

**Kendi verimiz.** Ortalama sıra yanıltıcı: 1-3. sırada bile "open/hours" sorguları %0,32, "when is" sorguları %0,61 tıklanıyor (cevabı sonuç sayfası veriyor). Aynı sıralarda "menu/prices" %11,4, "pdf/printable" %2,7-3,3, "schedule/on TV" %1,5-2,4. Sıra, yalnızca okurun sayfayı açmak zorunda olduğu sorgularda para ediyor.

| 258 haberde ölçülen | Tıklama oranı |
|---|---:|
| Sorgu başlıkta aynen geçiyor / geçmiyor | %0,82 / %0,17 |
| Habere 8-15 iç bağlantı / 0-1 iç bağlantı | %1,16 / %0,16 |
| Aynı sorguda tek sayfamız / iki sayfamız (ortanca sıra) | 7,7 / 8,8 |

Başlık eşleşmesi, uzunluk ve tablo sırayı değiştirmiyor (hepsinde ortanca 8); tıklamayı değiştiriyor.

**Üsttekiler ne yapıyor** (`serp-study-2026-12-28.md`, 14 sorgu): başlıkta sorgu + yıl, cevap ilk paragrafta, güncel tarih, resmi kaynağa bağlantı. Girilebilir sonuç sayfaları: zincir menü fiyatları, ABD'de tek tatilde zincir saatleri, takvim hesabı, tek filmin tüm yayınları. Kapalı olanlar: sınav kurumu, federal kurum, markanın kendi satışı.

**Arama motorlarının söylediği** (`ranking-levers-2026-12-28.md`): 8'den 5'e çıkaran bir reçete yok; kanıtı güçlü kaldıraçlar özgün değer, doğru zamanda güncellik, tek güçlü adres, iç bağlantı ve itibar. Google News ve Discover'da yokuz (45 günde 69 ve 114 gösterim); başvuru yok, uygunluk otomatik. Günde 40 haberde asıl risk "ölçekli içerik" ve "kapı sayfası" politikaları: yalnızca zincir veya bölge adı değişen sayfalar.
