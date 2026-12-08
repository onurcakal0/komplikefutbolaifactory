import type {Predictions} from '../../schemas/predictions';
import {betInfo} from '../../shared/bets';
import {findTeam} from '../../shared/teams';
import {picksOf, spokenNum, topPick} from '../../shared/coupon';
import {ordinalWords} from './numbers';
import type {SceneScript} from './template';

/** TTS "2.5" değerini "iki nokta beş" okuyabilir; Türkçe ondalık virgül kullan. */
const spoken = (s: string) => s.replace(/(\d)\.(\d)/g, '$1,$2'); // ondalık virgül; ".5" sonra "buçuk" okunur (numbers.ts)

/**
 * Format: karşılama + tahmincileri sırayla say, sonra her tahmincinin kuponu gösterilir
 * ama yalnız en yüksek oranlı maç okunur, kapanışta izleyiciye soru.
 */
export function predictionsScript(d: Predictions): SceneScript[] {
  const names = d.predictors.filter((p) => picksOf(d, p.id).length > 0).map((p) => p.name).join(', ');
  return [
    {id: 'intro', text: `[excited] ${ordinalWords(d.week)} hafta tahminleri! Komplike Futbol ekibi olarak sizler için bir tahmin hazırladık! Tahmincilerimiz: ${names}!`},
    ...d.predictors.filter((p) => picksOf(d, p.id).length > 0).map((p) => {
      const k = topPick(picksOf(d, p.id));
      const badges = k.badges.map((b) => spoken(betInfo(b.type)?.spoken || b.label)).join(', ');
      return {id: `kupon-${p.id}`, text: `[excited] ${p.name}! En yüksek oranlı maçı: ${findTeam(k.match.home).name}, ${findTeam(k.match.away).name}. Tahmin: ${badges}! Oran ${spokenNum(k.odds)}!`};
    }),
    {id: 'cta', text: `[excited] Peki sizin tahminleriniz neler? Yorumlara yazın! ${d.cta} Yatırım tavsiyesi değildir.`},
  ];
}
