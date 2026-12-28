/* 악기 소리 목록. 어느 세트에서든 파트마다 하나를 골라 끼울 수 있다.
   legacy: 처음 두 세트의 소리(engine.js에 그대로 둠). layers: 겹쳐 내는 소리(f=소리 묶음, osc=신시사이저). fx: 이펙트를 차례로.
   art: 연주 표시(x 짧은 끊음, pop·slap 튕기기, c 커팅, m 막은 소리, p 뜯기, s 스트로크, str 현 가락) */
(globalThis.SM ??= {}).voices = (() => {
  const V = {}, add = (part, o) => { for (const id in o) V[id] = { part, load: [...new Set((o[id].layers || []).filter(l => l.f).map(l => l.f))], ...o[id] }; };
  add('keys', {
    'city:keys': { name: '반짝이는 전자 피아노', kind: '처음 소리', legacy: 'city', load: ['fm', 'tine'] },
    'rnb:keys': { name: '따뜻한 전자 피아노', kind: '처음 소리', legacy: 'rnb', load: ['fm', 'tine'] },
    rhodes: { name: '로즈 피아노', kind: '실제 녹음', layers: [{ f: 'rhodes', g: .8, pow: 1.15, rel: .22, lp: [2600, 9000] }], fx: [['hp', 90], ['sat', 1.2], ['eq', 380, -2, .8], ['eq', 2600, 2.5, .7], ['trem', .32], ['chorus', .22, .6, .0014]] },
    rhodesfm: { name: '로즈와 FM을 겹친 피아노', kind: '실제 녹음', layers: [{ f: 'rhodes', g: .6, pow: 1.15, rel: .18 }, { f: 'txfm', g: .3, pow: 1.1, rel: .16, lp: [3000, 9000] }], fx: [['hp', 140], ['eq', 380, -2.5, .8], ['eq', 3000, 2, .7], ['chorus', .5, .7, .002]] },
    wurli: { name: '월리처 피아노', kind: '실제 녹음', layers: [{ f: 'wurli', g: .8, pow: 1.1, rel: .16 }], fx: [['hp', 110], ['sat', 1.6], ['eq', 1200, 1.5, .8], ['trem', .4], ['lp', 7500]] },
    txfm: { name: '80년대 FM 피아노', kind: '실제 녹음', layers: [{ f: 'txfm', g: .8, pow: 1.1, rel: .2, lp: [3500, 11000] }], fx: [['hp', 160], ['eq', 3200, 1.5, .7], ['chorus', .7, .8, .0024]] },
    grand: { name: '그랜드 피아노', kind: '실제 녹음', layers: [{ f: 'grand', g: .85, pow: 1.25, rel: .28 }], fx: [['hp', 45], ['eq', 300, -2, .8], ['hs', 6000, 2]] },
    tape: { name: '낡은 테이프 피아노', kind: '실제 녹음', layers: [{ f: 'wurli', g: .5, pow: 1.1, rel: .2 }, { f: 'rhodes', g: .5, pow: 1.1, rel: .25 }], fx: [['hp', 150], ['sat', 2.4], ['wob', .55, .0011], ['lp', 3000], ['eq', 900, 2, .8]] },
    poly: { name: '신스 화음', kind: '신시사이저', layers: [{ osc: [['sawtooth', -8, .4], ['sawtooth', 7, .4], ['square', 0, .16, -1]], g: .3, cut: [700, 3600, .16], floor: .35, att: .004, dec: .22, sus: .45, rel: .14 }], fx: [['hp', 170], ['chorus', .7, .6, .0026]] }
  });
  add('keys', {
    organ: { name: '해먼드 느낌 오르간', kind: '직접 합성', layers: [{ osc: [['sine', 0, .5, -1], ['sine', 0, .5], ['sine', 2, .4, 1], ['sine', -2, .22, 19 / 12], ['sine', 1, .16, 2]], g: .3, cut: [5200, 1500, .3], floor: 1, att: .008, dec: .3, sus: 1, rel: .06 }], fx: [['hp', 150], ['sat', 2.2], ['trem', .3, 3.1], ['chorus', .5, 5.6, .0007], ['lp', 5200]] },
    bright: { name: '밝은 팝 피아노', kind: '실제 녹음', layers: [{ f: 'grand', g: .85, pow: 1, rel: .16 }], fx: [['hp', 95], ['eq', 280, -3.5, .8], ['eq', 2400, 3, .7], ['hs', 7000, 3.5], ['comp', -24, 4, .006, .14]] },
    supersaw: { name: '일곱 겹 슈퍼소우', kind: '직접 합성', layers: [{ f: 'ssaw', g: .62, pow: 1, rel: .07, lp: [500, 13000] }], fx: [['hp', 190], ['eq', 420, -2.5, .8], ['hs', 6500, 2.5], ['comp', -18, 3, .004, .09]] },
    housep: { name: '하우스 피아노', kind: '실제 녹음', layers: [{ f: 'grand', g: .8, pow: .8, rel: .1 }], fx: [['hp', 210], ['eq', 1500, 3, .8], ['hs', 5000, 4], ['comp', -28, 6, .003, .1], ['chorus', .3, .7, .0018]] }
  });
  add('bass', {
    'city:bass': { name: '통통 튀는 베이스', kind: '처음 소리', legacy: 'city', load: ['finger', 'slap', 'pop'] },
    'rnb:bass': { name: '낮은 베이스', kind: '처음 소리', legacy: 'rnb', load: ['finger'] },
    jazz: { name: '재즈 베이스', kind: '실제 녹음', layers: [{ f: 'jbass', g: .9, pow: 1.05, rel: .07, lp: [2600, 5200] }], fx: [['hp', 34], ['eq', 90, 2, .8], ['eq', 300, -2.5, .8], ['eq', 1000, 2, .8], ['sat', 1.3], ['comp', -20, 4, .012, .12]] },
    jazzpop: { name: '재즈 베이스와 튕기는 소리', kind: '실제 녹음', layers: [{ f: 'jbass', not: 'pop slap', g: .9, pow: 1.05, rel: .07, lp: [2600, 5200] }, { f: 'slap', art: 'slap', g: .7, rel: .07 }, { f: 'pop', art: 'pop', g: .62, rel: .06 }], fx: [['hp', 34], ['eq', 90, 2, .8], ['eq', 300, -2.5, .8], ['eq', 1200, 2, .8], ['sat', 1.2], ['comp', -20, 4, .008, .12]] },
    flat: { name: '부드러운 플랫 베이스', kind: '실제 녹음', layers: [{ f: 'fbass', g: .95, pow: 1.05, rel: .1, lp: [1300, 1900] }], fx: [['hp', 32], ['eq', 80, 2.5, .8], ['eq', 280, -2, .9], ['sat', 1.6], ['comp', -20, 4, .015, .15]] },
    upright: { name: '콘트라베이스', kind: '실제 녹음', layers: [{ f: 'ubass', g: .95, pow: 1.05, rel: .14 }], fx: [['hp', 38], ['eq', 110, 1.5, .8], ['eq', 420, -2, .9], ['eq', 1800, 2, .8], ['comp', -18, 3, .02, .15]] },
    moog: { name: '신스 베이스', kind: '신시사이저', layers: [{ osc: [['sawtooth', -5, .5], ['square', 4, .34], ['sine', 0, .6, 0]], g: .5, cut: [260, 1900, .11], floor: .28, q: 3.4, att: .003, dec: .2, sus: .62, rel: .05 }], fx: [['hp', 32], ['sat', 1.6], ['comp', -16, 3, .006, .1]] },
    deep: { name: '808 서브 베이스', kind: '신시사이저', layers: [{ osc: [['sine', 0, 1], ['triangle', 0, .28], ['sine', 0, .1, 1]], g: .7, cut: [420, 900, .3], floor: .6, att: .006, dec: .5, sus: .7, rel: .09 }], fx: [['hp', 28], ['sat', 2.4], ['eq', 700, 3, .7]] }
  });
  add('bass', {
    pick: { name: '피크로 치는 록 베이스', kind: '실제 녹음', layers: [{ f: 'pbass', g: .9, pow: .9, rel: .05 }], fx: [['hp', 36], ['eq', 85, 2.5, .8], ['eq', 320, -2.5, .9], ['sat', 3], ['eq', 1700, 3.5, .8], ['lp', 5200], ['comp', -22, 5, .008, .12]] },
    pump: { name: '댄스 신스 베이스', kind: '신시사이저', layers: [{ osc: [['sawtooth', -7, .42], ['sawtooth', 7, .42], ['square', 0, .3, 0], ['sine', 0, .75, 0]], g: .5, cut: [220, 3200, .09], floor: .22, q: 2.2, att: .003, dec: .16, sus: .7, rel: .04 }], fx: [['hp', 32], ['sat', 2], ['eq', 110, 2, .9], ['comp', -16, 4, .004, .08]] }
  });
  add('gtr', {
    'city:gtr': { name: '커팅 기타', kind: '처음 소리', legacy: 'city', load: ['clean', 'mute'] },
    'rnb:gtr': { name: '울림 있는 기타', kind: '처음 소리', legacy: 'rnb', load: ['clean', 'mute'] },
    strat: { name: '전기 기타 커팅', kind: '실제 녹음', layers: [{ f: 'strat', g: .85, pow: 1.15, rel: .12, lp: [3600, 6500] }], fx: [['hp', 260], ['eq', 2600, 2.5, .8], ['comp', -22, 3, .004, .1], ['pan', .4], ['chorus', .18, .8, .0014]] },
    stratwet: { name: '울림 깊은 전기 기타', kind: '실제 녹음', layers: [{ f: 'strat', g: .85, pow: 1.1, rel: .35, lp: [2600, 5000] }], fx: [['hp', 200], ['eq', 1700, 2, .8], ['pan', -.34], ['chorus', .6, .5, .0024]] },
    arch: { name: '통기타', kind: '실제 녹음', layers: [{ f: 'agtr', g: .85, pow: 1.15, rel: .22 }], fx: [['hp', 95], ['eq', 220, -2, .8], ['eq', 3200, 2.5, .7], ['hs', 7000, 2], ['comp', -20, 2.5, .01, .15], ['chorus', .16, .3, .001]] },
    seq: { name: '반짝이는 아르페지오 신스', kind: '신시사이저', layers: [{ osc: [['square', -4, .3], ['sawtooth', 5, .34]], g: .32, cut: [900, 5200, .07], floor: .2, q: 2, att: .002, dec: .09, sus: .25, rel: .1 }], fx: [['hp', 300], ['pan', .22], ['chorus', .5, .7, .002]] },
    pluckv: { name: '비브라폰 분산화음', kind: '실제 녹음', layers: [{ f: 'vibes', g: .7, pow: 1.1, rel: .5, min: 60 }], fx: [['hp', 240], ['pan', .28]] }
  });
  add('gtr', {
    wall: { name: '양쪽에서 치는 디스토션 기타', kind: '실제 녹음', dual: .85, layers: [{ f: 'egtr', dual: 1, not: 'm', g: .5, rel: .05, pow: .7 }, { f: 'pmute', dual: 1, art: 'm', g: .62, pow: .9, mute: .3 }], fx: [['amp', 11, 4, .34, 5]] },
    crunch: { name: '살짝 찌그러진 기타 두 대', kind: '실제 녹음', dual: .7, layers: [{ f: 'egtr', dual: 1, not: 'm', g: .5, rel: .06, pow: .9 }, { f: 'pmute', dual: 1, art: 'm', g: .6, pow: 1, mute: .3 }], fx: [['amp', 2.6, 2.5, .44, 5.5]] },
    pickclean: { name: '맑게 뜯는 전기 기타', kind: '실제 녹음', layers: [{ f: 'egtr', g: .8, pow: 1.1, rel: .12 }], fx: [['hp', 210], ['eq', 2600, 3, .8], ['hs', 6000, 3], ['comp', -24, 4, .004, .12], ['pan', .32], ['chorus', .35, .6, .0018]] },
    plucks: { name: '짧게 튀는 신스', kind: '직접 합성', layers: [{ f: 'pluck', g: .7, pow: 1.1, rel: .12 }], fx: [['hp', 260], ['hs', 6500, 2], ['pan', -.18], ['chorus', .4, .8, .0018]] }
  });
  add('solo', {
    leadg: { name: '길게 우는 리드 기타', kind: '실제 녹음', layers: [{ f: 'egtr', g: .55, pow: .6, rel: .09, min: 57 }], fx: [['amp', 9, 6, .3, 4], ['pan', .08]] },
    octg: { name: '맑은 리드 기타', kind: '실제 녹음', layers: [{ f: 'egtr', g: .6, pow: .9, rel: .12, min: 57 }], fx: [['amp', 1.8, 3, .5, 5], ['pan', -.12], ['chorus', .3, .6, .0016]] },
    hookv: { name: '목소리 닮은 훅 신스', kind: '직접 합성', layers: [{ f: 'hook', g: .8, pow: 1, rel: .1 }], fx: [['hp', 260], ['eq', 2600, 2, .8], ['comp', -20, 3, .006, .1], ['chorus', .4, .7, .0018]] },
    sawl: { name: '슈퍼소우 리드', kind: '직접 합성', layers: [{ f: 'ssaw', g: .6, pow: 1, rel: .08, lp: [2500, 12000] }], fx: [['hp', 320], ['eq', 1800, 2, .8], ['comp', -18, 3, .004, .1]] },
    pluckl: { name: '짧은 신스 훅', kind: '직접 합성', layers: [{ f: 'pluck', g: .8, pow: 1, rel: .14 }], fx: [['hp', 280], ['hs', 6000, 2], ['chorus', .3, .8, .0016]] },
    vibel: { name: '비브라폰 훅', kind: '실제 녹음', layers: [{ f: 'vibes', g: .8, pow: 1.1, rel: .4, min: 60 }], fx: [['hp', 240], ['hs', 5000, 2]] }
  });
  add('fx', { air: { name: '바람 소리와 낮은 충격음', kind: '직접 합성', fxs: 1 } });
  const T = { tomh: ['tomh', .62, -.3], tomm: ['tomm', .66, .05], toml: ['toml', .72, .35] };
  add('drums', {
    'city:drums': { name: '80년대 드럼', kind: '처음 소리', legacy: 'city', load: ['drA', 'drB'] },
    'rnb:drums': { name: '느긋한 드럼', kind: '처음 소리', legacy: 'rnb', load: ['drB'] },
    studio: { name: '스튜디오 드럼', kind: '실제 녹음', load: ['kitS', 'drB'], fx: [['hs', 7000, 1.5], ['comp', -14, 3, .014, .1]], kit: { ...T, kick: ['kick', .92, 0], snare: ['snare', .8, .03, { gate: .12 }], ghost: ['snare', .34, .03], hat: ['hat', .3, .12], open: ['open', .3, .12], ped: ['ped', .2, .12], tamb: ['tamb', .2, -.4], clap: ['clap', .24, -.1], crash: ['crash', .36, -.1], side: ['side', .42, .05, { gate: .08 }], snap: ['drB:snap', .24, -.12, { room: .2 }] } },
    room: { name: '작은 방의 재즈 드럼', kind: '실제 녹음', load: ['kitR', 'drB'], fx: [['eq', 320, -2, .8], ['hs', 6500, 2], ['comp', -16, 3, .012, .12]], kit: { ...T, kick: ['kick', .95, 0], snare: ['snare', .72, .05, { room: .1 }], ghost: ['snare', .34, .05], hat: ['hat', .34, .25], open: ['open', .32, .25], tamb: ['shaker', .22, -.38], clap: ['clap', .2, -.1], crash: ['crash', .36, -.25], side: ['side', .5, .08, { room: .14 }], snap: ['drB:snap', .28, -.12, { room: .25 }] } },
    dusty: { name: '먼지 낀 로파이 드럼', kind: '실제 녹음', load: ['kitL', 'drB'], fx: [['hp', 45], ['sat', 2.2], ['lp', 6500], ['eq', 180, 2, .8], ['comp', -18, 4, .008, .14]], kit: { ...T, kick: ['kick', .95, 0], snare: ['snare', .78, .04], ghost: ['snare', .36, .04], hat: ['hat', .34, .2], open: ['open', .3, .2], tamb: ['shaker', .2, -.3], clap: ['clap', .2, 0], crash: ['crash', .3, -.2], side: ['side', .5, .05], snap: ['drB:snap', .28, -.1] } },
    linn: { name: '80년대 린드럼', kind: '드럼 머신', load: ['kitM', 'drB'], fx: [['hs', 7500, 2], ['comp', -14, 3, .01, .09]], kit: { ...T, kick: ['kick', .95, 0], snare: ['snare', .78, .03, { gate: .36 }], ghost: ['snare', .26, .03], hat: ['hat', .27, .2], open: ['open', .26, .2], tamb: ['tamb', .22, -.4], clap: ['clap', .34, -.08, { gate: .2 }], crash: ['crash', .34, -.2], tomh: ['tomh', .6, -.4, { gate: .3 }], tomm: ['tomm', .62, 0, { gate: .3 }], toml: ['toml', .68, .4, { gate: .3 }], side: ['side', .36, .1], snap: ['drB:snap', .26, 0] } },
    tr808: { name: '808 드럼', kind: '드럼 머신', load: ['kit8', 'drB'], fx: [['ls', 70, 1.5], ['comp', -14, 2.5, .014, .1]], kit: { ...T, kick: ['kick', 1, 0], snare: ['snare+clap', .56, .03, { room: .14 }], ghost: ['snare', .22, .03], hat: ['hat', .24, .2], open: ['open', .2, .2], tamb: ['shaker', .24, -.38], clap: ['clap', .28, -.12], crash: ['crash', .24, -.2], side: ['side', .3, .14, { room: .16 }], snap: ['drB:snap', .34, -.12, { room: .25 }] } },
    cajon: { name: '카혼과 셰이커', kind: '실제 녹음', load: ['kitC', 'kitR', 'drB'], fx: [['eq', 90, 2, .8], ['hs', 5500, 2], ['comp', -16, 2.5, .012, .12]], kit: { kick: ['kick', .95, 0], snare: ['snare', .62, .05, { room: .1 }], ghost: ['snare', .3, .05], hat: ['shaker', .22, .3], open: ['shaker', .22, .3], tamb: ['shaker', .26, -.34], clap: ['clap', .24, -.1], crash: ['kitR:crash', .24, -.2], side: ['side', .4, .1], snap: ['drB:snap', .26, 0], tomh: ['side', .5, -.2], tomm: ['side', .55, 0], toml: ['kick', .6, .2] } }
  });
  add('drums', {
    rockkit: { name: '크고 거친 록 드럼', kind: '실제 녹음', load: ['kitB', 'drB'], fx: [['eq', 380, -3.5, .8], ['eq', 90, 2, .9], ['hs', 6500, 3], ['sat', 1.4], ['comp', -18, 4, .016, .11]], kit: { ...T, kick: ['kick', 1, 0], snare: ['snare', .86, .02, { room: .2, pow: 1 }], ghost: ['snare', .4, .02], roll: ['snare', .7, .02], hat: ['hat', .3, .22], wash: ['wash', .3, .22], open: ['open', .32, .22], ride: ['ride', .3, -.25], tamb: ['tamb', .2, -.4], shaker: ['tamb', .14, -.4], clap: ['clap', .22, 0], crash: ['crash', .4, -.12], side: ['side', .45, .04], snap: ['side', .36, .04] } },
    popkit: { name: '박수를 겹친 팝 드럼', kind: '실제 녹음과 직접 합성', load: ['kitP', 'drB'], fx: [['ls', 80, -1.5], ['eq', 350, -2, .8], ['hs', 6500, 5], ['comp', -16, 3, .01, .08]], kit: { ...T, kick: ['kick', .62, 0], snare: ['snare', .78, 0, { room: .08, pow: 1 }], ghost: ['snare', .3, 0], hat: ['hat', .4, .15], open: ['open', .34, .15], tamb: ['tamb', .24, -.38], shaker: ['shaker', .28, .35], clap: ['clap', .42, 0, { room: .1 }], crash: ['crash', .32, -.15], side: ['side', .4, .05], snap: ['drB:snap', .42, -.05, { room: .14 }] } },
    club: { name: '네 박자 클럽 드럼', kind: '직접 합성과 드럼 머신', load: ['kitD', 'drB'], fx: [['ls', 70, -2], ['hs', 7000, 5], ['comp', -14, 3, .012, .08]], kit: { ...T, kick: ['kick', .6, 0, { pow: .8 }], snare: ['snare', .5, 0, { room: .12 }], ghost: ['snare', .24, 0], hat: ['hat', .3, .15], open: ['open', .46, .08], ride: ['ride', .3, -.2], tamb: ['tamb', .16, -.4], shaker: ['shaker', .3, .3], clap: ['clap', .62, 0, { room: .16 }], crash: ['crash', .34, -.1], side: ['side', .4, .05], snap: ['drB:snap', .3, 0] } }
  });
  add('pad', {
    'city:pad': { name: '현악기', kind: '처음 소리', legacy: 'city', load: ['strings', 'warm'] },
    'rnb:pad': { name: '패드', kind: '처음 소리', legacy: 'rnb', load: ['strings', 'warm'] },
    vsec: { name: '현악 합주', kind: '실제 녹음', layers: [{ f: 'vsec', art: 'str', g: .8, att: .09, rel: .55, pow: 1.05 }, { f: 'vsec', art: 'pad', g: .46, att: .22, rel: .6, pow: 1.05 }], fx: [['hp', 190], ['eq', 420, -2, .8], ['hs', 6000, 2], ['chorus', .3, .3, .0016]] },
    analog: { name: '아날로그 패드', kind: '신시사이저', layers: [{ osc: [['sawtooth', -9, .3], ['sawtooth', 8, .3], ['triangle', 0, .3]], g: .2, cut: [500, 1500, 1.4], floor: .8, att: .32, dec: .8, sus: .85, rel: .6 }], fx: [['hp', 200], ['chorus', .9, .35, .0032]] },
    mixpad: { name: '패드에 얹은 현악기', kind: '실제 녹음', layers: [{ f: 'warm', art: 'pad', g: .6, att: .3, rel: .6 }, { f: 'vsec', art: 'str', g: .8, att: .1, rel: .6 }], fx: [['hp', 180], ['hs', 5000, 1.5], ['chorus', .6, .35, .003]] }
  });
  add('brass', {
    'city:brass': { name: '신스 브라스', kind: '처음 소리', legacy: 'city', load: ['poly', 'horns'] },
    'rnb:brass': { name: '관악기', kind: '처음 소리', legacy: 'rnb', load: ['horns'] },
    horns: { name: '트럼펫과 트롬본', kind: '실제 녹음', layers: [{ f: 'rbrass', g: .8, rel: .1, pow: 1.1 }, { f: 'rbrass', g: .36, oct: -1, rel: .1, pow: 1.1 }], fx: [['hp', 190], ['eq', 480, -1.5, .8], ['eq', 2600, 2, .8], ['comp', -20, 3, .006, .12], ['chorus', .25, .5, .0014]] },
    wide: { name: '넓은 신스 브라스', kind: '신시사이저', layers: [{ osc: [['sawtooth', -11, .34], ['sawtooth', 0, .34], ['sawtooth', 10, .34]], g: .26, cut: [800, 5200, .22], floor: .4, att: .012, dec: .3, sus: .7, rel: .14 }], fx: [['hp', 220], ['eq', 1500, 1.5, .8], ['chorus', .7, .5, .0026]] },
    flutes: { name: '플루트', kind: '실제 녹음', layers: [{ f: 'flute', g: .8, rel: .16, min: 60, pow: 1.1 }], fx: [['hp', 240], ['hs', 5000, 1.5], ['pan', -.2]] }
  });
  add('lead', {
    'city:lead': { name: '밝은 신스', kind: '처음 소리', legacy: 'city', load: [] },
    'rnb:lead': { name: '부드러운 신스', kind: '처음 소리', legacy: 'rnb', load: [] },
    fluteL: { name: '플루트', kind: '실제 녹음', layers: [{ f: 'flute', g: .85, rel: .12, min: 60, pow: 1 }], fx: [['hp', 220], ['eq', 2400, 1.5, .8], ['hs', 6000, 1.5]] },
    vibesL: { name: '비브라폰', kind: '실제 녹음', layers: [{ f: 'vibes', g: .85, rel: .45, ring: .25, min: 58, pow: 1 }], fx: [['hp', 200], ['eq', 2600, 2, .8]] },
    pianoL: { name: '그랜드 피아노', kind: '실제 녹음', layers: [{ f: 'grand', g: .8, rel: .25, ring: .1, pow: 1 }, { f: 'grand', oct: 1, g: .28, rel: .25, ring: .1, pow: 1 }], fx: [['hp', 160], ['eq', 2500, 2, .8]] },
    gtrL: { name: '전기 기타', kind: '실제 녹음', layers: [{ f: 'strat', g: .85, rel: .12, ring: .06, pow: .9, lp: [2600, 5000] }], fx: [['hp', 180], ['sat', 2], ['eq', 1500, 2, .8], ['comp', -24, 5, .004, .2], ['chorus', .3, .6, .0016]] },
    glide: { name: '맑은 신스', kind: '신시사이저', layers: [{ osc: [['square', -5, .26], ['sawtooth', 6, .3], ['triangle', 0, .4]], g: .34, cut: [1600, 3600, .3], floor: .6, att: .01, dec: .2, sus: .85, rel: .09, vib: 14 }], fx: [['hp', 200], ['chorus', .35, .7, .0016]] }
  });
  /* 진짜 앰프로 친 락 기타. chord: 화음 하나가 녹음 하나(engine.js의 power) */
  add('gtr', {
    rwall: { name: '정통 락 기타 두 대', kind: '실제 녹음, 앰프 모델', load: ['rwallL', 'rwallR'], chord: { f: ['rwallL', 'rwallR'], pan: .9, g: 1.8, m: 2 }, fx: [['hp', 100], ['eq', 650, 2.5, .7], ['eq', 1500, 4, .8], ['eq', 3300, -8, .8], ['lp', 9000]] },
    rheavy: { name: '묵직하고 거친 기타 두 대', kind: '실제 녹음, 앰프 모델', load: ['rheavyL', 'rheavyR'], chord: { f: ['rheavyL', 'rheavyR'], pan: .95, g: 1.8, m: 1.35 }, fx: [['hp', 88], ['eq', 130, 1.5, .9], ['eq', 1500, 4, .8], ['eq', 3400, -7.5, .8], ['lp', 9000]] },
    rcrunch: { name: '가볍게 찌그러진 화음 기타 두 대', kind: '실제 녹음, 앰프 모델', load: ['rcrunchL', 'rcrunchR'], chord: { f: ['rcrunchL', 'rcrunchR'], tri: 1, pan: .75, g: 1.9, m: 2 }, fx: [['hp', 115], ['eq', 250, -2, .8], ['eq', 1300, 4, .8], ['eq', 3400, -5, .8], ['lp', 9500]] }
  });
  add('solo', { rlead: { name: '앰프에 물린 리드 기타', kind: '실제 녹음, 앰프 모델', layers: [{ f: 'rlead', g: 1.4, pow: .7, rel: .1, min: 57 }], fx: [['hp', 170], ['eq', 1300, 3, .8], ['eq', 3300, -7, .8], ['lp', 8000], ['pan', .06]] } });
  Object.defineProperty(V, 'add', { value: add }); /* trend.js가 새 소리를 더할 때 쓴다(목록에는 안 보인다) */
  return V;
})();
