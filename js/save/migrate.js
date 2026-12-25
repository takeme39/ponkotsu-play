// 古い版のセーブを今の形に直す。過去の項目は、今のデータを読まずに、その時の値で書く
// 1→2: 県選手権を足した。大会の番号、乗り換え、ドライバーの控え、特別な依頼
export function toV2(data) {
  const g = data.game; if (!g) return data;
  return { ...data, game: {
    ...g, cup: 0, top: 0, from: 0, season: 1, phase: g.phase === 'end' ? 'cup' : g.phase, trophies: g.results.filter(r => r.place <= 3).length, clear: false,
    race: g.race && { ...g.race, cars: g.race.cars.map(c => ({ ...c, ace: c.id === 'kuro' })) },
    driver: { id: 'sora', ...g.driver }, drivers: {}, garage: [g.car.body], away: {}, met: g.week > 17 ? [...g.met, 'tetsu'] : g.met, big: { done: 0, wait: 0 },
  } };
}
