export type IconKind =
  | 'xg' | 'shotOn' | 'shot' | 'possession' | 'pass' | 'accuracy' | 'corner' | 'foul' | 'offside'
  | 'chance' | 'save' | 'loss' | 'cross' | 'card' | 'tackle' | 'steal' | 'duelWon' | 'duelLost' | 'dribble' | 'keypass' | 'generic';

/** Etiketten ikon türü: Türkçe büyük/küçük harf ve yazım farklarına dayanıklı. */
export function iconFor(label: string): IconKind {
  const l = label.toLocaleLowerCase('tr-TR');
  const has = (...s: string[]) => s.some((x) => l.includes(x));
  if (has('xg', 'beklenen')) return 'xg';
  if (has('isabetli şut')) return 'shotOn';
  if (has('şut')) return 'shot';
  if (has('topla oynama', 'hakimiyet')) return 'possession';
  if (has('isabeti')) return 'accuracy';
  if (has('kilit pas')) return 'keypass';
  if (has('pas')) return 'pass';
  if (has('korner')) return 'corner';
  if (has('ofsayt')) return 'offside';
  if (has('faul')) return 'foul';
  if (has('fırsat')) return 'chance';
  if (has('kurtar')) return 'save';
  if (has('top kaybı')) return 'loss';
  if (has('orta')) return 'cross';
  if (has('kart')) return 'card';
  if (has('müdahale')) return 'tackle';
  if (has('top çalan', 'top çal')) return 'steal';
  if (has('kazanılan ikili')) return 'duelWon';
  if (has('kaybedilen ikili', 'ikili')) return 'duelLost';
  if (has('dripling', 'çalım')) return 'dribble';
  return 'generic';
}

