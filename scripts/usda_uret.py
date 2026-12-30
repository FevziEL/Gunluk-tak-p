#!/usr/bin/env python3
"""USDA SR Legacy CSV arşivinden src/veri/yiyecekler.json dosyasını üretir.

Arşiv: https://fdc.nal.usda.gov/download-datasets (SR Legacy, 2018-04, CSV). Lisans: CC0 1.0.
Kullanım: python3 scripts/usda_uret.py <arsiv.zip>
Kalori ve protein yalnızca arşivden okunur; burada elle yazılmış besin değeri yoktur.
"""
import csv, io, json, pathlib, sys, zipfile

Z = zipfile.ZipFile(sys.argv[1])
KOK = 'FoodData_Central_sr_legacy_food_csv_2018-04/'
oku = lambda ad: csv.DictReader(io.TextIOWrapper(Z.open(KOK + ad), 'utf-8'))
AD = {r['fdc_id']: r['description'] for r in oku('food.csv')}
BESIN, OLCU = {}, {}
for r in oku('food_nutrient.csv'):
    if r['nutrient_id'] in ('1008', '1003'):
        BESIN.setdefault(r['fdc_id'], {})[r['nutrient_id']] = float(r['amount'])
for r in oku('food_portion.csv'):
    if float(r['amount'] or 1) == 0: continue  # miktarı boş bırakılmış ölçüler
    OLCU.setdefault(r['fdc_id'], {})[r['modifier']] = float(r['gram_weight']) / float(r['amount'] or 1)

BARDAK, KASIK, FINCAN = 200, 15, 236.588  # ml: su bardağı, silme yemek kaşığı, ABD "cup"
cikti = []

def olcu(no, metin):
    return next(g for m, g in OLCU[no].items() if m.startswith(metin))

def ekle(id, ad, no=None, birim=(), aile=None, cesit=None, durum='hazir', varsayilan=None, notu=None, **ek):
    birimler = []
    for b in birim:
        tur, kaynak = b[0], b[1]
        if isinstance(kaynak, (int, float)):
            birimler.append({'ad': tur, 'gram': kaynak, 'kaynak': b[2]})
        elif tur in ('su bardağı', 'yemek kaşığı') and kaynak.startswith('cup'):
            ml = BARDAK if tur == 'su bardağı' else KASIK
            birimler.append({'ad': tur, 'gram': round(olcu(b[2] if len(b) > 2 else no, kaynak) * ml / FINCAN, 1),
                             'kaynak': f'USDA "cup" ağırlığından {ml} ml için hesap'})
        else:
            birimler.append({'ad': tur, 'gram': round(olcu(no, kaynak), 1), 'kaynak': f'USDA ölçüsü: {kaynak}'})
    birimler.append({'ad': 'gram', 'gram': 1, 'kaynak': ''})
    v = varsayilan or ((1, birimler[0]['ad']) if birimler[0]['ad'] != 'gram' else (100, 'gram'))
    assert v[1] in [b['ad'] for b in birimler], id
    k = {'id': id, 'ad': ad, 'aile': aile or ad, 'cesit': cesit, 'durum': durum,
         'kcal100': BESIN[no]['1008'] if no else None, 'protein100': BESIN[no]['1003'] if no else None,
         'kaynak': 'USDA FoodData Central' if no else 'Ambalaj değeri bekleniyor', 'kaynakNo': no,
         'kaynakAd': AD[no] if no else None, 'not': notu, 'grup': None,
         'birimler': birimler, 'varsayilanMiktar': v[0], 'varsayilanBirim': v[1]}
    k.update(ek)
    cikti.append(k)

YAKIN = 'Yakın eşleşme: '
YAGSIZ = 'Yağsız, sade haşlanmış. Kullandığın yağı ayrıca ekle.'
KASIK_USDA = 'Silme kaşık. '

ekle('yumurta', 'Yumurta (haşlanmış)', '173424', [('adet', 'large')], 'Yumurta', 'Haşlanmış', 'pismis', (2, 'adet'))
ekle('yumurta-cig', 'Yumurta (çiğ)', '171287', [('adet', 'large')], 'Yumurta', 'Çiğ', 'cig', (2, 'adet'))
ekle('beyaz-peynir', 'Beyaz peynir', '173420', [('dilim', 'wedge'), ('küp', 'cubic inch')],
     notu=YAKIN + 'USDA kaydı feta. Ambalajındaki değer farklıysa düzelt.')
ekle('lor', 'Lor', varsayilan=(100, 'gram'))
ekle('zeytin-siyah', 'Zeytin (siyah)', '169094', [('adet', 'large')], 'Zeytin', 'Siyah', varsayilan=(5, 'adet'),
     notu=YAKIN + 'USDA kaydı konserve siyah zeytin. Sele zeytini daha yağlı olabilir.')
ekle('zeytin-yesil', 'Zeytin (yeşil)', '169096', [('adet', 'olive')], 'Zeytin', 'Yeşil', varsayilan=(5, 'adet'))
ekle('ekmek-tam-bugday', 'Tam buğday ekmeği', '172688', [('dilim', 'slice')])
ekle('yogurt', 'Yoğurt (tam yağlı)', '171284', [('yemek kaşığı', 'cup (8 fl oz)'), ('su bardağı', 'cup (8 fl oz)')], 'Yoğurt',
     varsayilan=(1, 'su bardağı'))
ekle('kefir-az-yagli', 'Kefir (az yağlı, sade)', '170904', [('su bardağı', 'cup')], 'Kefir', 'Az yağlı')
ekle('kefir-tam-yagli', 'Kefir (tam yağlı)', None, [('su bardağı', 'cup', '170904')], 'Kefir', 'Tam yağlı')
for id, ad, no, o in [('elma', 'Elma', '171688', 'medium'), ('muz', 'Muz', '173944', 'medium'), ('portakal', 'Portakal', '169097', 'fruit'),
                      ('mandalina', 'Mandalina', '169105', 'medium'), ('armut', 'Armut', '169118', 'small'), ('uzum', 'Üzüm', '174683', 'grapes')]:
    ekle(id, ad, no, [('adet', o)], 'Meyve', ad, 'cig', (10, 'adet') if id == 'uzum' else None)
ekle('cilek', 'Çilek', '167762', [('su bardağı', 'cup, halves')], 'Meyve', 'Çilek', 'cig')

EZME = [('yemek kaşığı', olcu('172470', 'tbsp'), 'USDA ölçüsü: 2 tbsp = 32 g fıstık ezmesi')]
ekle('fistik-ezmesi-sade', 'Fıstık ezmesi (sade)', '172470', EZME, 'Fıstık ezmesi', 'Sade', grup='ezme')
ekle('fistik-ezmesi-balli', 'Fıstık ezmesi (ballı)', None, EZME, 'Fıstık ezmesi', 'Ballı', grup='ezme')
ekle('fistik-ezmesi-hurmali', 'Fıstık ezmesi (hurmalı)', None, EZME, 'Fıstık ezmesi', 'Hurmalı', grup='ezme')
ekle('findik-ezmesi-sade', 'Fındık ezmesi (sade)', '170581', EZME, 'Fındık ezmesi', 'Sade', grup='ezme',
     notu=YAKIN + 'fındığın kendi değeri. Yalnızca %100 fındıktan yapılan ezme için uygun.')
ekle('findik-ezmesi-balli', 'Fındık ezmesi (ballı)', None, EZME, 'Fındık ezmesi', 'Ballı', grup='ezme')
ekle('findik-ezmesi-hurmali', 'Fındık ezmesi (hurmalı)', None, EZME, 'Fındık ezmesi', 'Hurmalı', grup='ezme')

P, C = 'Pişmiş', 'Çiğ'
ekle('tavuk-gogus', 'Tavuk göğsü (pişmiş)', '171477', [], 'Tavuk göğsü', P, 'pismis', (150, 'gram'))
ekle('tavuk-gogus-cig', 'Tavuk göğsü (çiğ)', '171077', [], 'Tavuk göğsü', C, 'cig', (150, 'gram'))
ekle('tavuk-but', 'Tavuk but, derisiz (pişmiş)', '172388', [], 'Tavuk but', P, 'pismis')
ekle('tavuk-but-cig', 'Tavuk but, derisiz (çiğ)', '173627', [], 'Tavuk but', C, 'cig')
ekle('somon', 'Somon (pişmiş)', '175168', [], 'Somon', P, 'pismis', (150, 'gram'))
ekle('somon-cig', 'Somon (çiğ)', '175167', [], 'Somon', C, 'cig', (150, 'gram'))
ekle('alabalik', 'Alabalık (pişmiş)', '173718', [], 'Alabalık', P, 'pismis', (150, 'gram'))
ekle('alabalik-cig', 'Alabalık (çiğ)', '173717', [], 'Alabalık', C, 'cig', (150, 'gram'))
LEVREK = YAKIN + 'USDA kaydı farklı levrek türlerinin karışımı.'
ekle('levrek', 'Levrek (pişmiş)', '173694', [], 'Levrek', P, 'pismis', (150, 'gram'), LEVREK)
ekle('levrek-cig', 'Levrek (çiğ)', '175142', [], 'Levrek', C, 'cig', (150, 'gram'), LEVREK)
ekle('hamsi-cig', 'Hamsi (çiğ)', '174182', [], 'Hamsi', C, 'cig', (150, 'gram'), 'Çiğ ağırlık. Kızartma yağını ayrıca ekle.')
ekle('kiyma', 'Dana kıyma, %10 yağlı (pişmiş)', '174031', [], 'Kıyma', P, 'pismis')
ekle('kiyma-cig', 'Dana kıyma, %10 yağlı (çiğ)', '174030', [], 'Kıyma', C, 'cig')
ekle('biftek', 'Dana biftek, yağsız (pişmiş)', '174054', [], 'Dana biftek', P, 'pismis', (150, 'gram'), YAKIN + 'USDA kaydı sığır üst sırt (top sirloin).')
ekle('biftek-cig', 'Dana biftek, yağsız (çiğ)', '174055', [], 'Dana biftek', C, 'cig', (150, 'gram'), YAKIN + 'USDA kaydı sığır üst sırt (top sirloin).')
ekle('kusbasi', 'Dana kuşbaşı (pişmiş)', '171203', [], 'Dana kuşbaşı', P, 'pismis')
ekle('kusbasi-cig', 'Dana kuşbaşı (çiğ)', '171206', [], 'Dana kuşbaşı', C, 'cig')
H, K = 'Haşlanmış', 'Kuru'
for id, ad, ph, kuru, o, ok in [('mercimek', 'Mercimek', '172421', '172420', 'tbsp', 'tablespoon'),
                                ('kuru-fasulye', 'Kuru fasulye', '175203', '175202', 'tbsp', 'tbsp')]:
    ekle(id, f'{ad} (haşlanmış)', ph, [('yemek kaşığı', o)], ad, H, 'pismis', (6, 'yemek kaşığı'), KASIK_USDA + YAGSIZ)
    ekle(id + '-kuru', f'{ad} (kuru)', kuru, [('yemek kaşığı', ok)] if ok in OLCU[kuru] else [], ad, K, 'cig', (50, 'gram'))
def tahil(id, ad, pis, kuru, m):
    ekle(id, f'{ad} (pişmiş)' if id != 'nohut' else f'{ad} (haşlanmış)', pis, [('yemek kaşığı', m), ('su bardağı', m)], ad,
         H if id == 'nohut' else P, 'pismis', (6, 'yemek kaşığı'), KASIK_USDA + YAGSIZ)
    ekle(id + '-kuru', f'{ad} ({"kuru" if id != "pirinc-pilavi" else "çiğ pirinç"})', kuru, [], ad, K, 'cig', (50, 'gram'))
tahil('nohut', 'Nohut', '173757', '173756', 'cup')
tahil('makarna', 'Makarna', '168928', '168927', 'cup penne')
tahil('pirinc-pilavi', 'Pirinç pilavı', '168880', '169760', 'cup')
tahil('bulgur', 'Bulgur', '170287', '170688', 'cup')
ekle('zeytinyagi', 'Zeytinyağı', '171413', [('yemek kaşığı', 'tablespoon'), ('çay kaşığı', 'tsp')])

SALATA = ['170457', '168409', '169247']
ort = lambda n: round(sum(BESIN[i][n] for i in SALATA) / 3, 2)
ekle('salata', 'Mevsim salata (yağsız)', varsayilan=(150, 'gram'), aile='Salata', kcal100=ort('1008'), protein100=ort('1003'),
     durum='cig', kaynak='USDA FoodData Central (hesap)', kaynakNo=' + '.join(SALATA),
     kaynakAd='Domates, salatalık ve marulun eşit ağırlıkta ortalaması', **{'not': 'Yağını ayrıca ekle.'})

pathlib.Path(__file__).parent.parent.joinpath('src/veri/yiyecekler.json').write_text(json.dumps(cikti, ensure_ascii=False, indent=1) + '\n')
for k in cikti: print(k['id'], k['kcal100'], k['protein100'], k['kaynakNo'], [(b['ad'], b['gram']) for b in k['birimler'][:-1]], '|', k['kaynakAd'])
