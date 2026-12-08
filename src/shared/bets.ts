/** Yasal bahis (İddaa tarzı) tahmin türleri kataloğu. Oran yok; sadece tahmin etiketi. */
export type Bet = {key: string; label: string; spoken: string; group: string};

export const GROUP_COLORS: Record<string, string> = {
  'Maç Sonucu': '#FFD23F',
  'Çifte Şans': '#FFB347',
  'Karşılıklı Gol': '#00F5A0',
  'Alt / Üst': '#00F5A0',
  'İlk Yarı Sonucu': '#4DA3FF',
  'İlk Yarı Alt / Üst': '#4DA3FF',
  'İkinci Yarı Sonucu': '#4DA3FF',
  'İY / MS': '#B388FF',
  'Toplam Gol': '#FF8A65',
  'Tek / Çift': '#F06292',
  Handikap: '#7EE787',
  'Takım Golü': '#26C6DA',
  'Maç Sonucu + Alt/Üst': '#FF7043',
  'Maç Sonucu + KG': '#FF7043',
  'Çifte Şans + Alt/Üst': '#FF7043',
  'Çifte Şans + KG': '#FF7043',
  'İlk Gol': '#FFEB3B',
  'Korner / Kart': '#CE93D8',
  'Beraberlikte İade': '#FFD23F',
  'İlk Yarı Çifte Şans': '#4DA3FF',
  'İkinci Yarı Çifte Şans': '#4DA3FF',
  'Yarı Kazanma': '#FFB347',
  'İkinci Yarı Alt / Üst': '#4DA3FF',
  'İlk Yarı Takım Golü': '#26C6DA',
  'Tam Gol Sayısı': '#FF8A65',
  'İlk Yarı Toplam Gol': '#FF8A65',
  'Daha Çok Gol Yarısı': '#00F5A0',
  'Takım Hangi Yarıda Çok Gol': '#26C6DA',
  'Gol Yemez': '#7EE787',
  'İlk Gol Dakikası': '#FFEB3B',
  'Korner Sonucu': '#CE93D8',
  'İlk Yarı Korner': '#CE93D8',
  'Kırmızı Kart': '#FF6F91',
  Penaltı: '#FF6F91',
  'Alt/Üst + KG': '#FF7043',
  'Maç Skoru': '#B388FF',
  'İlk Yarı Skoru': '#B388FF',
  Özel: '#F5F7FA',
};

const bets: Bet[] = [];
const add = (group: string, key: string, label: string, spoken: string) => bets.push({key, label, spoken, group});
const k = (s: string) => s.replace('.', '_');
const RES = [['1', '1', 'bir'], ['X', 'X', 'beraberlik'], ['2', '2', 'iki']] as const;
const LINES_OU = ['0.5', '1.5', '2.5', '3.5', '4.5', '5.5', '6.5'];
const CS = [['1X', '1-X', 'bir beraberlik'], ['12', '1-2', 'bir iki'], ['X2', 'X-2', 'beraberlik iki']] as const;
const DIG = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş'];

// Maç sonucu
for (const [c, l, s] of RES) add('Maç Sonucu', `MS${c}`, `MS ${l}`, `maç sonucu ${s}`);
// Çifte şans
for (const [c, l, s] of [['1X', '1-X', 'bir beraberlik'], ['12', '1-2', 'bir iki'], ['X2', 'X-2', 'beraberlik iki']]) add('Çifte Şans', `CS_${c}`, `ÇŞ ${l}`, `çifte şans ${s}`);
// Karşılıklı gol
add('Karşılıklı Gol', 'BTTS_YES', 'KG Var', 'karşılıklı gol var');
add('Karşılıklı Gol', 'BTTS_NO', 'KG Yok', 'karşılıklı gol yok');
// Alt / Üst
for (const l of LINES_OU) {
  add('Alt / Üst', `OVER_${k(l)}`, `${l} Üst`, `${l} üst`);
  add('Alt / Üst', `UNDER_${k(l)}`, `${l} Alt`, `${l} alt`);
}
// İlk yarı
for (const [c, l, s] of RES) add('İlk Yarı Sonucu', `IY${c}`, `İY ${l}`, `ilk yarı ${s}`);
for (const l of ['0.5', '1.5', '2.5']) {
  add('İlk Yarı Alt / Üst', `IY_OVER_${k(l)}`, `İY ${l} Üst`, `ilk yarı ${l} üst`);
  add('İlk Yarı Alt / Üst', `IY_UNDER_${k(l)}`, `İY ${l} Alt`, `ilk yarı ${l} alt`);
}
for (const [c, l, s] of RES) add('İkinci Yarı Sonucu', `Y2_${c}`, `2Y ${l}`, `ikinci yarı ${s}`);
// İY / MS
for (const [a, al, as] of RES) for (const [b, bl, bs] of RES) add('İY / MS', `IYMS_${a}${b}`, `İY/MS ${al}/${bl}`, `ilk yarı ${as}, maç sonu ${bs}`);
// Toplam gol aralığı
add('Toplam Gol', 'TG_0_1', '0-1 Gol', 'toplam gol 0 ile 1 arası');
add('Toplam Gol', 'TG_2_3', '2-3 Gol', 'toplam gol 2 ile 3 arası');
add('Toplam Gol', 'TG_4_5', '4-5 Gol', 'toplam gol 4 ile 5 arası');
add('Toplam Gol', 'TG_6P', '6+ Gol', 'toplam gol 6 ve üzeri');
add('Tek / Çift', 'TEK', 'Tek', 'toplam gol tek');
add('Tek / Çift', 'CIFT', 'Çift', 'toplam gol çift');
// Handikap
for (const [a, b] of [['1', '0'], ['2', '0'], ['3', '0'], ['0', '1'], ['0', '2'], ['0', '3']]) for (const [c, l, s] of RES) add('Handikap', `HCP_${a}${b}_${c}`, `Hnd ${a}:${b} · MS ${l}`, `handikap ${a} ${b}, maç sonucu ${s}`);
// Takım golü
for (const [side, name] of [['EV', 'Ev'], ['DEP', 'Dep']] as const) for (const l of ['0.5', '1.5', '2.5', '3.5']) {
  add('Takım Golü', `${side}_OVER_${k(l)}`, `${name} ${l} Üst`, `${name === 'Ev' ? 'ev sahibi' : 'deplasman'} ${l} üst`);
  add('Takım Golü', `${side}_UNDER_${k(l)}`, `${name} ${l} Alt`, `${name === 'Ev' ? 'ev sahibi' : 'deplasman'} ${l} alt`);
}
// Kombineler
for (const [c, l, s] of RES) {
  add('Maç Sonucu + Alt/Üst', `MS${c}_OVER_2_5`, `MS ${l} & 2.5 Üst`, `maç sonucu ${s} ve 2.5 üst`);
  add('Maç Sonucu + Alt/Üst', `MS${c}_UNDER_2_5`, `MS ${l} & 2.5 Alt`, `maç sonucu ${s} ve 2.5 alt`);
  add('Maç Sonucu + KG', `MS${c}_BTTS_YES`, `MS ${l} & KG Var`, `maç sonucu ${s} ve karşılıklı gol var`);
  add('Maç Sonucu + KG', `MS${c}_BTTS_NO`, `MS ${l} & KG Yok`, `maç sonucu ${s} ve karşılıklı gol yok`);
}
for (const [c, l, s] of [['1X', '1-X', 'bir beraberlik'], ['12', '1-2', 'bir iki'], ['X2', 'X-2', 'beraberlik iki']]) {
  add('Çifte Şans + Alt/Üst', `CS_${c}_OVER_2_5`, `ÇŞ ${l} & 2.5 Üst`, `çifte şans ${s} ve 2.5 üst`);
  add('Çifte Şans + Alt/Üst', `CS_${c}_UNDER_2_5`, `ÇŞ ${l} & 2.5 Alt`, `çifte şans ${s} ve 2.5 alt`);
  add('Çifte Şans + KG', `CS_${c}_BTTS_YES`, `ÇŞ ${l} & KG Var`, `çifte şans ${s} ve karşılıklı gol var`);
  add('Çifte Şans + KG', `CS_${c}_BTTS_NO`, `ÇŞ ${l} & KG Yok`, `çifte şans ${s} ve karşılıklı gol yok`);
}
// İlk gol
add('İlk Gol', 'FIRSTGOAL_HOME', 'İlk Gol Ev', 'ilk golü ev sahibi atar');
add('İlk Gol', 'FIRSTGOAL_AWAY', 'İlk Gol Dep', 'ilk golü deplasman atar');
add('İlk Gol', 'FIRSTGOAL_NONE', 'Gol Yok', 'maçta gol olmaz');
// Korner / Kart
for (const l of ['7.5', '8.5', '9.5', '10.5', '11.5', '12.5']) {
  add('Korner / Kart', `CORNER_OVER_${k(l)}`, `Korner ${l} Üst`, `korner ${l} üst`);
  add('Korner / Kart', `CORNER_UNDER_${k(l)}`, `Korner ${l} Alt`, `korner ${l} alt`);
}
for (const l of ['3.5', '4.5', '5.5', '6.5']) {
  add('Korner / Kart', `CARD_OVER_${k(l)}`, `Kart ${l} Üst`, `kart ${l} üst`);
  add('Korner / Kart', `CARD_UNDER_${k(l)}`, `Kart ${l} Alt`, `kart ${l} alt`);
}

// ---- Ek pazarlar (İddaa / Misli kataloğundaki oyuncu dışı bahisler)
// Taraf
add('Beraberlikte İade', 'DNB_1', 'Bİ Ev (1)', 'beraberlikte iade ev sahibi');
add('Beraberlikte İade', 'DNB_2', 'Bİ Dep (2)', 'beraberlikte iade deplasman');
for (const [c, l, s] of CS) {
  add('İlk Yarı Çifte Şans', `IY_CS_${c}`, `İY ÇŞ ${l}`, `ilk yarı çifte şans ${s}`);
  add('İkinci Yarı Çifte Şans', `Y2_CS_${c}`, `2Y ÇŞ ${l}`, `ikinci yarı çifte şans ${s}`);
}
add('Yarı Kazanma', 'WIN_BOTH_HOME', 'Ev İki Yarıyı da Kazanır', 'ev sahibi iki yarıyı da kazanır');
add('Yarı Kazanma', 'WIN_BOTH_AWAY', 'Dep İki Yarıyı da Kazanır', 'deplasman iki yarıyı da kazanır');
add('Yarı Kazanma', 'WIN_ANY_HOME', 'Ev En Az Bir Yarıyı Kazanır', 'ev sahibi en az bir yarıyı kazanır');
add('Yarı Kazanma', 'WIN_ANY_AWAY', 'Dep En Az Bir Yarıyı Kazanır', 'deplasman en az bir yarıyı kazanır');
// Alt / Üst
for (const l of ['0.5', '1.5', '2.5']) {
  add('İkinci Yarı Alt / Üst', `Y2_OVER_${k(l)}`, `2Y ${l} Üst`, `ikinci yarı ${l} üst`);
  add('İkinci Yarı Alt / Üst', `Y2_UNDER_${k(l)}`, `2Y ${l} Alt`, `ikinci yarı ${l} alt`);
}
for (const [side, name, sp] of [['EV', 'Ev', 'ev sahibi'], ['DEP', 'Dep', 'deplasman']] as const) for (const l of ['0.5', '1.5']) {
  add('İlk Yarı Takım Golü', `${side}_IY_OVER_${k(l)}`, `${name} İY ${l} Üst`, `${sp} ilk yarı ${l} üst`);
  add('İlk Yarı Takım Golü', `${side}_IY_UNDER_${k(l)}`, `${name} İY ${l} Alt`, `${sp} ilk yarı ${l} alt`);
}
// Goller
add('Karşılıklı Gol', 'IY_BTTS_YES', 'İY KG Var', 'ilk yarı karşılıklı gol var');
add('Karşılıklı Gol', 'IY_BTTS_NO', 'İY KG Yok', 'ilk yarı karşılıklı gol yok');
add('Karşılıklı Gol', 'Y2_BTTS_YES', '2Y KG Var', 'ikinci yarı karşılıklı gol var');
add('Karşılıklı Gol', 'Y2_BTTS_NO', '2Y KG Yok', 'ikinci yarı karşılıklı gol yok');
add('Tek / Çift', 'IY_TEK', 'İY Tek', 'ilk yarı toplam gol tek');
add('Tek / Çift', 'IY_CIFT', 'İY Çift', 'ilk yarı toplam gol çift');
for (let g = 0; g <= 5; g++) add('Tam Gol Sayısı', `GOALS_${g}`, `Tam ${g} Gol`, `maçta tam ${DIG[g]} gol`);
add('İlk Yarı Toplam Gol', 'IYTG_0', 'İY 0 Gol', 'ilk yarı gol olmaz');
add('İlk Yarı Toplam Gol', 'IYTG_1', 'İY 1 Gol', 'ilk yarı tam bir gol');
add('İlk Yarı Toplam Gol', 'IYTG_2P', 'İY 2+ Gol', 'ilk yarı iki ve üzeri gol');
add('Daha Çok Gol Yarısı', 'MOREGOAL_1', 'İlk Yarı Çok Gol', 'en çok gol ilk yarıda olur');
add('Daha Çok Gol Yarısı', 'MOREGOAL_X', 'Yarılar Eşit', 'iki yarıda eşit sayıda gol olur');
add('Daha Çok Gol Yarısı', 'MOREGOAL_2', 'İkinci Yarı Çok Gol', 'en çok gol ikinci yarıda olur');
for (const [side, name, sp] of [['HOME', 'Ev', 'ev sahibi'], ['AWAY', 'Dep', 'deplasman']] as const) {
  add('Takım Hangi Yarıda Çok Gol', `${side}_HALF_1`, `${name} İlk Yarı Çok`, `${sp} ilk yarıda daha fazla gol atar`);
  add('Takım Hangi Yarıda Çok Gol', `${side}_HALF_X`, `${name} Yarılar Eşit`, `${sp} iki yarıda eşit gol atar`);
  add('Takım Hangi Yarıda Çok Gol', `${side}_HALF_2`, `${name} İkinci Yarı Çok`, `${sp} ikinci yarıda daha fazla gol atar`);
  add('Gol Yemez', `CLEANSHEET_${side}`, `${name} Gol Yemez`, `${sp} kalesini gole kapatır`);
}
for (const [a, b] of [[0, 15], [16, 30], [31, 45], [46, 60], [61, 75], [76, 90]]) add('İlk Gol Dakikası', `FG_MIN_${a}_${b}`, `${a}-${b}. dk`, `ilk gol ${a} ile ${b} dakikalar arasında`);
// Korner / Kart / Diğer olaylar
add('Korner Sonucu', 'CORNER_1', 'Korner Ev Çok', 'korner sayısı ev sahibi fazla');
add('Korner Sonucu', 'CORNER_X', 'Korner Eşit', 'korner sayısı eşit');
add('Korner Sonucu', 'CORNER_2', 'Korner Dep Çok', 'korner sayısı deplasman fazla');
for (const l of ['3.5', '4.5', '5.5']) {
  add('İlk Yarı Korner', `IY_CORNER_OVER_${k(l)}`, `İY Korner ${l} Üst`, `ilk yarı korner ${l} üst`);
  add('İlk Yarı Korner', `IY_CORNER_UNDER_${k(l)}`, `İY Korner ${l} Alt`, `ilk yarı korner ${l} alt`);
}
add('Kırmızı Kart', 'RED_YES', 'Kırmızı Kart Var', 'maçta kırmızı kart çıkar');
add('Kırmızı Kart', 'RED_NO', 'Kırmızı Kart Yok', 'maçta kırmızı kart çıkmaz');
add('Penaltı', 'PEN_YES', 'Penaltı Var', 'maçta penaltı olur');
add('Penaltı', 'PEN_NO', 'Penaltı Yok', 'maçta penaltı olmaz');
// İkili (kombine)
for (const l of ['1.5', '3.5']) {
  for (const [c, lb, s] of RES) {
    add('Maç Sonucu + Alt/Üst', `MS${c}_OVER_${k(l)}`, `MS ${lb} & ${l} Üst`, `maç sonucu ${s} ve ${l} üst`);
    add('Maç Sonucu + Alt/Üst', `MS${c}_UNDER_${k(l)}`, `MS ${lb} & ${l} Alt`, `maç sonucu ${s} ve ${l} alt`);
  }
  for (const [c, lb, s] of CS) {
    add('Çifte Şans + Alt/Üst', `CS_${c}_OVER_${k(l)}`, `ÇŞ ${lb} & ${l} Üst`, `çifte şans ${s} ve ${l} üst`);
    add('Çifte Şans + Alt/Üst', `CS_${c}_UNDER_${k(l)}`, `ÇŞ ${lb} & ${l} Alt`, `çifte şans ${s} ve ${l} alt`);
  }
}
for (const [ou, ouL] of [['OVER', 'Üst'], ['UNDER', 'Alt']] as const) for (const [kg, kgL] of [['YES', 'Var'], ['NO', 'Yok']] as const)
  add('Alt/Üst + KG', `${ou}_2_5_BTTS_${kg}`, `2.5 ${ouL} & KG ${kgL}`, `2.5 ${ouL.toLowerCase()} ve karşılıklı gol ${kgL.toLowerCase()}`);
// Skor
for (let h = 0; h <= 4; h++) for (let a = 0; a <= 4; a++) add('Maç Skoru', `SCORE_${h}_${a}`, `Skor ${h}-${a}`, `maç skoru ${DIG[h]} ${DIG[a]}`);
for (const [h, a] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 1], [1, 2], [2, 2]]) add('İlk Yarı Skoru', `IYSCORE_${h}_${a}`, `İY Skor ${h}-${a}`, `ilk yarı skoru ${DIG[h]} ${DIG[a]}`);
add('Özel', 'CUSTOM', 'Özel', '');

export const BETS: readonly Bet[] = bets;
export const betInfo = (key: string): Bet | undefined => BETS.find((b) => b.key === key);
export const betColor = (key: string): string => GROUP_COLORS[betInfo(key)?.group ?? 'Özel'] ?? '#F5F7FA';
export const BET_GROUPS: readonly string[] = [...new Set(BETS.map((b) => b.group))];
