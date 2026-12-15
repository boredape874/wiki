import { ScriptEventSource, system } from '@minecraft/server';

console.warn('IHC_BOOT Index and Hangul Controls 1.0.0');

function indices() {
  const rows = 30;
  const columns = 11;
  function locate(selection, leadingButtons) {
    const index = selection - leadingButtons;
    if (!Number.isInteger(index) || index < 0 || index >= rows * columns) return null;
    return [Math.floor(index / columns), index % columns];
  }
  return [0, 1].map(leadingButtons => {
    let selection = leadingButtons;
    let matched = 0;
    const samples = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const actual = locate(selection, leadingButtons);
        const expected = [row, column];
        if (actual?.[0] === row && actual[1] === column) matched++;
        if (row === 0 || (row === 1 && column === 0) || (row === rows - 1 && column === columns - 1)) {
          samples.push({selection, expected, actual});
        }
        selection++;
      }
    }
    const invalid = [-1, selection, 0.5].map(input => ({input, actual:locate(input, leadingButtons)}));
    return {
      leadingButtons, rows, columns, matched, samples, invalid,
      header: leadingButtons ? locate(0, leadingButtons) : null,
      firstWithoutOffset:locate(leadingButtons, 0),
    };
  });
}

const leading = Array.from('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ');
const trailing = ['', ...Array.from('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')];
const splitFinal = new Map([
  ['ㄳ','ㄱㅅ'], ['ㄵ','ㄴㅈ'], ['ㄶ','ㄴㅎ'], ['ㄺ','ㄹㄱ'],
  ['ㄻ','ㄹㅁ'], ['ㄼ','ㄹㅂ'], ['ㄽ','ㄹㅅ'], ['ㄾ','ㄹㅌ'],
  ['ㄿ','ㄹㅍ'], ['ㅀ','ㄹㅎ'], ['ㅄ','ㅂㅅ'],
]);
const base = 0xac00;
const finalsPerVowel = 28;
const vowelsPerInitial = 21;

function appendVowel(syllable, vowel) {
  const index = syllable.codePointAt(0) - base;
  const final = trailing[index % finalsPerVowel];
  if (!final) return syllable + String.fromCodePoint(base + leading.indexOf('ㅇ') * vowelsPerInitial * finalsPerVowel + vowel * finalsPerVowel);
  const [previous, next] = splitFinal.has(final) ? splitFinal.get(final) : ['', final];
  const first = String.fromCodePoint(syllable.codePointAt(0) - trailing.indexOf(final) + trailing.indexOf(previous));
  const second = String.fromCodePoint(base + (leading.indexOf(next) * vowelsPerInitial + vowel) * finalsPerVowel);
  return first + second;
}

function hangul() {
  const expectations = [
    ['갃','ㅏ',0,'각사'], ['갅','ㅏ',0,'간자'], ['갆','ㅏ',0,'간하'],
    ['갉','ㅏ',0,'갈가'], ['갊','ㅏ',0,'갈마'], ['갋','ㅏ',0,'갈바'],
    ['갌','ㅏ',0,'갈사'], ['갍','ㅏ',0,'갈타'], ['갎','ㅏ',0,'갈파'],
    ['갏','ㅏ',0,'갈하'], ['값','ㅣ',20,'갑시'],
    ['읽','ㅓ',4,'일거'], ['앉','ㅏ',0,'안자'], ['없','ㅓ',4,'업서'],
    ['각','ㅏ',0,'가가'], ['가','ㅏ',0,'가아'],
  ];
  return expectations.map(([syllable,vowel,vowelIndex,expected]) => ({
    syllable,vowel,expected,actual:appendVowel(syllable,vowelIndex),
  }));
}

system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== 're12:batch' || event.sourceType !== ScriptEventSource.Server) return;
  console.warn('RE12_CAPTURE '+JSON.stringify({indices:indices(),hangul:hangul()}));
});
