/* 악기 세트: 악기, 음색, 울림, 크기를 한 묶음으로. 새 세트는 여기에 항목을 더하고 compose.js의 리듬 모음을 고르면 된다. */
(globalThis.SM ??= {}).sets = {
  city: {
    name: '도시의 밤', genre: '시티팝', style: 'city', feel: '통통 튀는 베이스와 반짝이는 전자 피아노', bpm: [96, 116], gain: .86, out: 1.06,
    voices: { lead: 'city:lead', keys: 'city:keys', bass: 'city:bass', gtr: 'city:gtr', drums: 'city:drums', brass: 'city:brass', pad: 'city:pad' },
    parts: { lead: '멜로디', keys: '전자 피아노', bass: '베이스', gtr: '기타', drums: '드럼', brass: '신스 브라스', pad: '현악기' },
    mix: { lead: .86, keys: .52, bass: .84, gtr: .58, drums: 1.55, brass: .62, pad: .36 },
    rev: { len: 1.7, damp: 5200 }, send: { lead: .20, keys: .16, gtr: .10, drums: .07, brass: .22, pad: .26, bass: 0 }, echo: { time: 3, fb: .28, lead: .16, keys: .05, gtr: .03 },
    kit: { file: 'drA', kick: ['kick', 1, 0], snare: ['snare', .82, .04, { gate: .34 }], ghost: ['snare', .30, .04], hat: ['hat', .26, .28], open: ['open', .26, .28], tamb: ['tamb', .20, -.42], clap: ['drB:clap', .30, -.1, { gate: .2 }], crash: ['crash', .36, -.3], tomh: ['tomh', .62, -.35, { gate: .2 }], tomm: ['tomm', .66, .05, { gate: .2 }], toml: ['toml', .72, .4, { gate: .2 }], side: ['side', .3, .1], snap: ['drB:snap', .3, 0] }
  },
  rnb: {
    name: '늦은 밤', genre: 'R&B', style: 'rnb', feel: '느긋하게 밀리는 드럼과 따뜻한 전자 피아노', bpm: [68, 92], gain: .86, out: .96,
    voices: { lead: 'rnb:lead', keys: 'rnb:keys', bass: 'rnb:bass', gtr: 'rnb:gtr', drums: 'rnb:drums', brass: 'rnb:brass', pad: 'rnb:pad' },
    parts: { lead: '멜로디', keys: '전자 피아노', bass: '낮은 베이스', gtr: '기타', drums: '드럼', pad: '패드', brass: '관악기' },
    mix: { lead: .56, keys: .74, bass: .63, gtr: .48, drums: 1.50, brass: .24, pad: .40 },
    rev: { len: 2.4, damp: 3200 }, send: { lead: .26, keys: .16, gtr: .30, drums: .09, brass: .34, pad: .30, bass: 0 }, echo: { time: 3, fb: .34, lead: .14, keys: .03, gtr: .22 },
    kit: { file: 'drB', kick: ['kick+kickw', 1, 0], snare: ['snare+clap', .60, .03, { room: .16 }], ghost: ['snare', .20, .03], hat: ['hat', .27, .22], open: ['open', .20, .22], tamb: ['shaker', .24, -.38], clap: ['clap', .20, -.15], crash: ['crash', .24, -.3], side: ['side', .30, .2, { room: .2 }], snap: ['snap', .30, -.12, { room: .25 }] }
  },
  /* ── 새 세트: 대부분 실제 악기를 녹음한 소리 ── */
  drive: {
    name: '한강 드라이브', genre: '시티팝', style: 'city', art: 'city', feel: '실제 로즈 피아노와 재즈 베이스, 관악기가 앞으로 나와요', bpm: [94, 114], gain: .86, out: 1, duck: .14,
    parts: { lead: '멜로디', keys: '피아노', bass: '베이스', gtr: '기타', drums: '드럼', brass: '관악기', pad: '현악기' }, voices: { lead: 'city:lead', keys: 'rhodesfm', bass: 'jazzpop', gtr: 'strat', drums: 'studio', brass: 'horns', pad: 'vsec' },
    mix: { lead: 0.929, keys: 0.505, bass: 0.809, gtr: 0.297, drums: 1.253, brass: 0.383, pad: 0.628 }, rev: { len: 1.6, damp: 5600 }, send: { lead: .18, keys: .12, gtr: .08, drums: .06, brass: .18, pad: .22, bass: 0 }, echo: { time: 3, fb: .26, lead: .14, keys: .03, gtr: .02 }
  },
  neon: {
    name: '네온 사인', genre: '시티팝', style: 'city', art: 'city', feel: '80년대 린드럼과 FM 피아노, 신스 베이스예요', bpm: [100, 120], gain: .86, out: 1, duck: .2,
    parts: { lead: '멜로디', keys: 'FM 피아노', bass: '신스 베이스', gtr: '기타', drums: '드럼 머신', brass: '신스 브라스', pad: '패드' }, voices: { lead: 'glide', keys: 'txfm', bass: 'moog', gtr: 'strat', drums: 'linn', brass: 'wide', pad: 'analog' },
    mix: { lead: 1.054, keys: 0.326, bass: 0.44, gtr: 0.297, drums: 1.239, brass: 1.156, pad: 0.713 }, rev: { len: 1.9, damp: 6200 }, send: { lead: .22, keys: .18, gtr: .12, drums: .08, brass: .24, pad: .28, bass: 0 }, echo: { time: 3, fb: .32, lead: .18, keys: .06, gtr: .05 }
  },
  dawn: {
    name: '새벽 세 시', genre: 'R&B', style: 'rnb', art: 'rnb', feel: '로즈 피아노와 부드러운 베이스, 작은 방의 드럼이에요', bpm: [66, 92], gain: .86, out: .95, duck: .16,
    parts: { lead: '멜로디', keys: '로즈 피아노', bass: '베이스', gtr: '기타', drums: '드럼', pad: '패드', brass: '관악기' }, voices: { lead: 'rnb:lead', keys: 'rhodes', bass: 'flat', gtr: 'stratwet', drums: 'room', pad: 'mixpad', brass: 'horns' },
    mix: { lead: 0.553, keys: 0.729, bass: 0.621, gtr: 0.45, drums: 1.282, pad: 0.392, brass: 0.1 }, rev: { len: 2.1, damp: 3600 }, send: { lead: .24, keys: .14, gtr: .26, drums: .08, brass: .3, pad: .28, bass: 0 }, echo: { time: 3, fb: .32, lead: .13, keys: .03, gtr: .2 }
  },
  slow808: {
    name: '비 오는 창가', genre: 'R&B', style: 'rnb', art: 'rnb', feel: '묵직한 808과 월리처 피아노예요', bpm: [64, 88], gain: .86, out: .95, duck: .34,
    parts: { lead: '멜로디', keys: '월리처 피아노', bass: '서브 베이스', gtr: '기타', drums: '808 드럼', pad: '패드', brass: '플루트' }, voices: { lead: 'rnb:lead', keys: 'wurli', bass: 'deep', gtr: 'stratwet', drums: 'tr808', pad: 'analog', brass: 'flutes' },
    mix: { lead: 0.553, keys: 0.541, bass: 0.29, gtr: 0.45, drums: 1.03, pad: 0.764, brass: 0.18 }, rev: { len: 2.6, damp: 3400 }, send: { lead: .28, keys: .18, gtr: .32, drums: .07, brass: .34, pad: .32, bass: 0 }, echo: { time: 3, fb: .36, lead: .16, keys: .05, gtr: .24 }
  },
  ballad: {
    name: '첫눈', genre: '발라드', style: 'ballad', art: 'ballad', feel: '그랜드 피아노와 현악 합주가 천천히 차올라요', bpm: [60, 84], gain: .86, out: 1, tone: 'rnb', duck: .05,
    parts: { lead: '멜로디', keys: '그랜드 피아노', pad: '현악 합주', bass: '베이스', gtr: '기타', drums: '드럼' }, voices: { lead: 'fluteL', keys: 'grand', pad: 'vsec', bass: 'flat', gtr: 'stratwet', drums: 'studio' },
    mix: { lead: 0.579, keys: 1.439, pad: 0.705, bass: 0.383, gtr: 0.45, drums: 1.312 }, rev: { len: 2.8, damp: 4600 }, send: { lead: .28, keys: .2, gtr: .3, drums: .12, pad: .32, bass: 0 }, echo: { time: 4, fb: .22, lead: .1, gtr: .1 }
  },
  acoustic: {
    name: '창가의 기타', genre: '어쿠스틱', style: 'acoustic', art: 'acoustic', feel: '통기타와 콘트라베이스, 카혼으로 가볍게 가요', bpm: [76, 116], gain: .86, out: 1.09, tone: 'rnb', duck: .03,
    parts: { lead: '멜로디', gtr: '통기타', bass: '콘트라베이스', drums: '카혼과 셰이커', keys: '피아노', pad: '현악 합주' }, voices: { lead: 'vibesL', gtr: 'arch', bass: 'upright', drums: 'cajon', keys: 'grand', pad: 'vsec' },
    mix: { lead: 0.361, gtr: 0.689, bass: 0.56, drums: 1.282, keys: 0.566, pad: 0.897 }, rev: { len: 1.4, damp: 5200 }, send: { lead: .2, keys: .16, gtr: .1, drums: .08, pad: .26, bass: 0 }, echo: { time: 3, fb: .2, lead: .06 }
  },
  synth: {
    name: '우주 오락실', genre: '신스팝', style: 'synth', art: 'synth', feel: '쿵쿵 가는 네 박자와 반짝이는 신시사이저예요', bpm: [104, 128], gain: .86, out: 1, duck: .4,
    parts: { lead: '멜로디', keys: '신스 화음', bass: '신스 베이스', gtr: '아르페지오', drums: '드럼 머신', pad: '패드', brass: '신스 브라스' }, voices: { lead: 'glide', keys: 'poly', bass: 'moog', gtr: 'seq', drums: 'linn', pad: 'analog', brass: 'wide' },
    mix: { lead: 1.117, keys: 1.239, bass: 0.476, gtr: 1.941, drums: 1.39, pad: 0.773, brass: 0.929 }, rev: { len: 2, damp: 7000 }, send: { lead: .2, keys: .16, gtr: .16, drums: .06, brass: .22, pad: .28, bass: 0 }, echo: { time: 3, fb: .36, lead: .18, keys: .05, gtr: .14 }
  },
  lofi: {
    name: '낡은 카세트', genre: '로파이', style: 'lofi', art: 'lofi', feel: '조금 먹먹한 테이프 피아노와 먼지 낀 드럼이에요', bpm: [66, 90], gain: .86, out: 1, tone: 'rnb', duck: .3,
    parts: { lead: '멜로디', keys: '테이프 피아노', bass: '베이스', drums: '로파이 드럼', gtr: '비브라폰', pad: '패드' }, voices: { lead: 'vibesL', keys: 'tape', bass: 'flat', drums: 'dusty', gtr: 'pluckv', pad: 'analog' },
    mix: { lead: 0.333, keys: 0.466, bass: 0.535, drums: 0.791, gtr: 0.488, pad: 0.522 }, rev: { len: 1.5, damp: 2800 }, send: { lead: .2, keys: .1, gtr: .24, drums: .05, pad: .24, bass: 0 }, echo: { time: 3, fb: .3, lead: .1, gtr: .16 }
  },
  /* ── 락, 팝, 댄스, 밴드 발라드 ── ducks: 킥에 맞춰 숨 쉬는 파트, alt: 같은 장르 안의 다른 연주 */
  garage: {
    name: '지하 합주실', genre: '락', style: 'rock', art: 'rock', tone: 'city', feel: '왼쪽 오른쪽에서 디스토션 기타가 밀어붙이는 밴드예요', bpm: [84, 172], gain: .86, out: 0.93, duck: 0,
    parts: { lead: '멜로디', gtr: '기타', solo: '리드 기타', bass: '베이스', drums: '드럼', keys: '오르간' }, voices: { lead: 'glide', gtr: 'rwall', solo: 'rlead', bass: 'pick', drums: 'rockkit', keys: 'organ' },
    mix: { lead: 1.202, gtr: 0.380, solo: 0.367, bass: 0.457, drums: 0.881, keys: 0.180 }, rev: { len: 1.3, damp: 5200 }, send: { lead: .16, gtr: .05, solo: .2, drums: .09, keys: .12, bass: 0 }, echo: { time: 3, fb: .24, lead: .1, solo: .16 }
  },
  rooftop: {
    name: '옥상 공연', genre: '락', style: 'rock', art: 'rock', alt: 1, tone: 'city', feel: '살짝 찌그러진 기타와 오르간이 시원하게 울려요', bpm: [84, 160], gain: .86, out: 0.95, duck: 0,
    parts: { lead: '멜로디', gtr: '기타', solo: '리드 기타', bass: '베이스', drums: '드럼', keys: '오르간' }, voices: { lead: 'fluteL', gtr: 'rcrunch', solo: 'octg', bass: 'pick', drums: 'studio', keys: 'organ' },
    mix: { lead: 0.603, gtr: 0.313, solo: 0.251, bass: 0.484, drums: 1.202, keys: 0.257 }, rev: { len: 1.8, damp: 5600 }, send: { lead: .2, gtr: .08, solo: .22, drums: .1, keys: .16, bass: 0 }, echo: { time: 3, fb: .26, lead: .1, solo: .14 }
  },
  sunday: {
    name: '일요일 오후', genre: '팝', style: 'pop', art: 'pop', tone: 'city', feel: '밝은 피아노와 박수, 맑은 기타가 산뜻해요', bpm: [92, 128], gain: .86, out: 1, duck: .18,
    parts: { lead: '멜로디', keys: '피아노', bass: '베이스', gtr: '기타', drums: '드럼', pad: '현악 합주', solo: '훅', fx: '효과음' }, voices: { lead: 'glide', keys: 'bright', bass: 'flat', gtr: 'pickclean', drums: 'popkit', pad: 'vsec', solo: 'vibel', fx: 'air' },
    mix: { lead: 1.122, keys: 0.855, bass: 0.271, gtr: 0.925, drums: 0.889, pad: 0.945, solo: 0.583, fx: 0.412 }, rev: { len: 1.5, damp: 6200 }, send: { lead: .18, keys: .1, gtr: .14, drums: .05, pad: .22, solo: .24, fx: .3, bass: 0 }, echo: { time: 3, fb: .26, lead: .12, solo: .14, gtr: .06 }
  },
  neonpop: {
    name: '형광 조명', genre: '팝', style: 'pop', art: 'pop', alt: 1, tone: 'city', feel: '신스 베이스와 목소리 닮은 훅이 반짝여요', bpm: [96, 128], gain: .86, out: 0.94, duck: .32, ducks: 'pad keys gtr',
    parts: { lead: '멜로디', keys: '신스', bass: '신스 베이스', gtr: '짧은 신스', drums: '드럼', pad: '패드', solo: '훅', fx: '효과음' }, voices: { lead: 'glide', keys: 'poly', bass: 'moog', gtr: 'plucks', drums: 'popkit', pad: 'analog', solo: 'hookv', fx: 'air' },
    mix: { lead: 1.122, keys: 1.263, bass: 0.259, gtr: 1.111, drums: 0.889, pad: 1.032, solo: 0.526, fx: 0.462 }, rev: { len: 1.7, damp: 6800 }, send: { lead: .2, keys: .14, gtr: .16, drums: .05, pad: .26, solo: .22, fx: .3, bass: 0 }, echo: { time: 3, fb: .3, lead: .14, solo: .18, gtr: .1 }
  },
  club: {
    name: '클럽 조명', genre: '댄스', style: 'dance', art: 'dance', tone: 'city', feel: '슈퍼소우 신스가 킥에 맞춰 숨 쉬며 터져요', bpm: [112, 134], gain: .86, out: 0.84, duck: .62, ducks: 'pad keys gtr bass solo',
    parts: { lead: '멜로디', keys: '슈퍼소우', bass: '신스 베이스', gtr: '짧은 신스', drums: '드럼', pad: '패드', solo: '훅', fx: '효과음' }, voices: { lead: 'glide', keys: 'supersaw', bass: 'pump', gtr: 'plucks', drums: 'club', pad: 'analog', solo: 'sawl', fx: 'air' },
    mix: { lead: 1.262, keys: 0.925, bass: 0.410, gtr: 1.151, drums: 0.597, pad: 0.872, solo: 0.775, fx: 0.288 }, rev: { len: 1.8, damp: 7000 }, send: { lead: .2, keys: .14, gtr: .18, drums: .04, pad: .24, solo: .22, fx: .3, bass: 0 }, echo: { time: 3, fb: .32, lead: .16, solo: .16, gtr: .14 }
  },
  beach: {
    name: '한여름 해변', genre: '댄스', style: 'dance', art: 'dance', alt: 1, tone: 'city', feel: '하우스 피아노와 목소리 닮은 훅이 밝게 달려요', bpm: [112, 130], gain: .86, out: 0.83, duck: .5, ducks: 'pad keys gtr bass solo',
    parts: { lead: '멜로디', keys: '피아노', bass: '신스 베이스', gtr: '기타', drums: '드럼', pad: '현악 합주', solo: '훅', fx: '효과음' }, voices: { lead: 'glide', keys: 'housep', bass: 'pump', gtr: 'pickclean', drums: 'club', pad: 'vsec', solo: 'hookv', fx: 'air' },
    mix: { lead: 1.262, keys: 1.200, bass: 0.396, gtr: 1.034, drums: 0.597, pad: 1.050, solo: 0.540, fx: 0.288 }, rev: { len: 1.6, damp: 6800 }, send: { lead: .2, keys: .12, gtr: .16, drums: .04, pad: .24, solo: .22, fx: .3, bass: 0 }, echo: { time: 3, fb: .3, lead: .14, solo: .16, gtr: .1 }
  },
  lasttrain: {
    name: '막차가 떠난 뒤', genre: '발라드', style: 'ballad', art: 'ballad', feel: '로즈 피아노와 밴드가 담담하게 받쳐 주는 발라드예요', bpm: [60, 88], gain: .86, out: 1.14, tone: 'rnb', duck: .06,
    parts: { lead: '멜로디', keys: '로즈 피아노', pad: '현악 합주', bass: '베이스', gtr: '기타', drums: '드럼' }, voices: { lead: 'vibesL', keys: 'rhodes', pad: 'mixpad', bass: 'jazz', gtr: 'stratwet', drums: 'room' },
    mix: { lead: 0.389, keys: 0.668, pad: 0.468, bass: 0.785, gtr: 0.450, drums: 0.923 }, rev: { len: 2.5, damp: 4200 }, send: { lead: .26, keys: .18, gtr: .3, drums: .12, pad: .32, bass: 0 }, echo: { time: 4, fb: .22, lead: .1, gtr: .12 }
  }
};
