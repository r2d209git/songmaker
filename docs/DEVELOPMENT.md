# 흥얼거림 작곡실 개발 노트

> 앱을 고치는 사람을 위한 자세한 기록입니다. 처음이라면 [README](../README.md)부터 읽어 주세요.
> 소스를 다시 맞출 때: 작업 폴더의 README.md는 이 파일로, HANDOFF_STAGE1.md는 이 폴더로 옵니다. 레포 맨 위의 README.md는 방문자용이니 덮어쓰지 않습니다.

이어 만들 때는 HANDOFF_STAGE1.md(시험 도구, 소리 만들기, 올리는 방법)도 읽는다.
흥얼거림 → 음 읽기 → 음·조성 고치기 → '살린 버전'에 반주(세트 열 개, 악기별 소리 고르기). 빌드 없이 도는 정적 페이지다.

| 파일 | 맡는 일 | 2단계/PWA에서 |
|---|---|---|
| js/pitch.js, reader.js | 소리 → 음표(YIN 계열+Viterbi), 조성 후보, 칸 맞춤. 워커에서 돈다 | 그대로 |
| js/compose.js | 화음 고르기, 곡 뼈대, 악기별 연주(칸=16분음표) | AI 발전 버전은 notes만 바꿔 arrange()에 넣는다 |
| js/sets.js | 악기 세트 열 개(parts, voices, mix, 울림). 처음 두 세트(city, rnb)의 소리는 그대로 둔다 | 새 세트 추가 |
| js/voices.js | 악기 소리 49개. 파트(keys, bass, gtr, drums, pad, brass, lead)마다 번호로 고른다. 순서가 화면의 번호다 | 새 소리는 여기에 추가 |
| js/loud.js | 소리마다 잰 크기(test/cal.mjs voices가 만든다). 바꿔 끼워도 크기가 같게 | 소리를 더하면 다시 만든다 |
| js/engine.js | WebAudio 연주. 실시간 player와 파일용 render가 같은 코드 | 곡 내보내기는 render() |
| js/mic.js, capture.js | 박자와 함께 녹음, 스피커 박자 소리로 지연 재기 | 그대로 |
| js/store.js | 보관함(IndexedDB) | 이 파일만 교체 |
| js/app.js | 화면 뼈대. `SM.app.screen(이름, 정의)`로 화면을 끼운다. 새 곡 기본 세트 FAV='drive' | |
| js/genres.js | 장르 아홉 개: 빠르기, 기본 세트, 곡 뼈대(FORMS), 락·팝·댄스 연주(PLAY), 멜로디 규칙(rules는 클로드용, beats는 폰 안 규칙용). 장르는 고른 세트의 genre로 정해진다 | 새 장르는 여기에 추가 |
| js/ui.js, studio.css, img/ | 조정실 모습의 부품과 그림. 원본은 song-app-design/v2 | |
| js/dev.js, s_ver.js | 발전 멜로디 부탁글, 검사, 폰 안 규칙, 가린 비교. 결과는 song.dev, 고른 쪽은 song.mel | |
| js/words.js, s_words.js | 줄 나누기, 글자 수, 가사 부탁글. own:true인 줄은 절대 덮어쓰지 않는다 | |
| js/ask.js | 부탁의 입구. 클로드 페이지에서는 클로드(sample), 그 밖에서는 ask_out.js로 넘긴다. `SM.ask.out`이 밖인지, `SM.ask.name`이 화면의 이름(클로드/AI), `SM.ask.by`가 기록의 이름(claude/ai) | 그대로 |
| js/ai.js, ask_out.js | 클로드 페이지 밖에서 부탁하기: 답 읽기, 회사별 호출, 키 두는 곳(ai.js, 화면 모름)과 붙여넣기 창, 키 창, 방법 고르기(ask_out.js) | 아래 절 |
| js/s_sing.js, stems.js | 한 줄씩 녹음, 줄마다 여러 녹음(song.takes[줄].pick/list). take.src가 mic이면 직접 부른 것. AI 노래는 다른 src로 넣으면 된다 | 4단계 |
| js/tune.js, tuner.js | 목소리 다듬기(음 짝짓기, 음정·박자 보정, 잡음·치찰음). 워커 | |
| js/vox.js, master.js | 목소리 소리 길과 크기 기준 BASE, 전체 크기 맞춤(-14 LUFS, 최고 -1.2 dBTP) | |
| js/s_mix.js, pack.js, mp3er.js, lame.js | 섞기, MP3, WAV(zip 안), 작업 파일(zip) | lame.js는 LGPL-3.0, 고치지 않고 따로 둔다 |
| js/album.js | 앨범 목록, 곡을 MP3로 미리 섞어 기억하기(mixes), 이어 듣기(audio 요소 하나, 잠금 화면 조작) | 그대로 |
| js/album_pack.js | 표지 그림(JPEG), MP3 곡 정보(ID3), 가사·앨범 정보·제작 기록 글, 앨범 작업 파일 | 그대로 |
| js/s_album.js, album.css | 앨범 화면 셋(s-apick 곡 고르기, s-acover 제목과 표지, s-album 열린 앨범)과 내 음반의 앨범/곡 전환, 곡 화면의 '앨범' 줄 | |
| sounds/ | 악기 소리 묶음(MP3)과 위치표 bank.js(처음 두 세트), bank2.js(새 소리), 사용 조건 LICENSE.txt | 서비스 워커로 미리 담기 |

- 소리 출처: Ubuntu 패키지 musescore-general-soundfont-lossless(MIT, 일부 PD/CC0). `tools/bank.py`로 다시 만든다. 신스 브라스와 핑거 스냅은 직접 합성.
- 새 소리 출처와 조건은 sounds/LICENSE.txt. jRhodes3d(CC BY 4.0)와 Greg Sullivan 월리처(CC BY 3.0)는 화면 아래 표시를 지우면 안 된다. `tools/bank2.py`가 공개 저장소 복사본(/tmp/src)에서 만든다.
- 화면 옷 입히기: 목록 줄은 `.pick`(`.nm .tag .sub .no`), 묶음은 `.sets`와 `.voices`, 악기 줄은 `.part`(`.on .sound .open .solo`). 고른 줄은 `aria-pressed=true`. app.js는 색이나 크기를 정하지 않는다. 색 톤은 `body[data-tone]`, 세트는 `body[data-set]`. 그림은 ui.js의 pic과 cover.
- 저장: 곡마다 `pick[세트][파트]=소리 id`(원래와 다른 것만).
- 메모리: 풀어 둔 소리가 260MB를 넘으면 오래 안 쓴 것부터 비운다(engine.tidy).
- 장르: 새 곡은 song.v=2(장르마다 다른 뼈대). v가 없는 예전 곡은 처음 장르에서는 옛 뼈대 그대로이고, 다른 장르로 바꾸면 새 뼈대(song.og). test/regress_all.js가 옛 연주 여섯 방식이 그대로인지 본다(기준 regress_all.txt).
- 락 기타: 깨끗한 전기 기타 녹음(egtr, pmute)을 engine.js의 amp()로 실시간으로 찌그러뜨리고 좌우 두 번 친다(voices의 dual). 새 소리는 tools/bank3.py → sounds/bank3.js.
- 화음과 연주 비교(js/s_change.js): SM.change.diff가 두 편곡을 악기·구간별로 견준다(화면 없이 돎). A.build({harm, seed, only})는 곡을 바꾸지 않고 다르게 편곡해 본다(only: 화음만). 화면의 화음 번호는 서로 다르게 들리는 것만 센 순서이고 song.harm과 다르다. song.harm 0~5는 예전 그대로, 6부터는 앞의 여섯이 서로 같을 때 쓰는 더 먼 화음(compose.js의 wide). song.seeds는 들어 본 연주, wasHarm·wasSeed는 바로 전 것. 시험은 test/change.mjs, test/change_test.js.
- 곡 제목: 이름은 song.name 하나다. 화면의 큰 제목에는 `A.title('요소 id')`를 부르면 눌러서 고치는 단추가 되고, 바꾸기는 언제나 `A.rename(이름)`으로 한다(바로 저장, 빈 이름은 무시, 40자). 바뀐 뒤 할 일은 `A.onrename`에 함수를 넣는다. 가사 화면의 wp-title은 가사를 부탁할 때 쓰는 제목이라 따로이고, '이 제목을 곡 제목으로 쓰기'를 눌러야만 같아진다. 시험은 test/title.mjs.
- 화면의 약속(Dec 27, 새 화면도 이대로): 큰 제목은 곡이든 앨범이든 `U.title(요소, '곡 제목', 이름, 저장 함수)`로 그 자리에서 고친다. 파일을 받을 때는 먼저 `U.askName()` 창으로 이름을 확인하고, 고치면 제목부터 바꾼 뒤 그 이름으로 받는다(클로드의 downloads.save는 저장 창에서 바꾼 이름을 돌려주지 않는다). 파일 이름은 '제목.mp3', '제목 WAV.zip', '제목 작업파일.zip'. 지우기는 `U.twice(단추, 글 자리, 무엇이 사라지는지, 지우기)`. 듣기 단추의 말은 `A.hearing()`(듣기, 이어서 듣기, 멈추기). 아래 나무 판은 왼쪽이 듣기나 뒤로, 오른쪽이 다음 단계나 그 화면의 큰 일. 새로 써서 덮는 것(가사, 멜로디, 화음, 연주, 세트)에는 '돌아가기'를 둔다. 알림 글은 누른 단추 가까이에 둔다. 말: 앨범은 곡 묶음, 음반은 곡과 앨범을 모은 곳(내 음반), 표지(겉면이라고 쓰지 않음), 파일은 '받기', 곡을 앨범에 '넣기'와 '빼기', 셈은 '16줄 중 3줄'.
- 곡 하나의 MP3에도 제목, 가사, 표지가 들어간다(s_mix의 pack). 제목만 바꾸면 소리는 다시 만들지 않는다. 곡에 더해진 값: song.devWas(새로 만들기 전 멜로디), lyrics.was(다시 쓰기 전 가사), lyrics.old(이전 방향 셋). 없어도 된다.
- 만드는 화면 맨 위의 곡 제목 한 줄(#now, 34px, app.js의 nowPlaying): 곡이 필요한 화면(SCREENS의 song)에 저절로 나오고, 큰 제목이 있는 열린 음반과 완성에는 안 나온다. 노래 화면은 녹음 중에 이 단추도 잠근다. 시험은 test/now.mjs.
- 이름과 일관성 시험: test/names.mjs <폭> <a|b>, 모든 화면 그림: test/tour.mjs <폭> <앞글자>. 한글 파일 이름을 보려면 LC_ALL=C.UTF-8.
- 새 락 기타(rwall 12번, rheavy 13번, rcrunch 14번, 리드 rlead 7번): tools/bank4.py + nam.py → sounds/bank4.js. 줄마다 DI로 녹음한 음을 화음으로 쌓아 앰프 모델에 통째로 넣어 미리 만든 화음 녹음이고, engine.js의 power()가 화음 하나에 한 번 친다(왼쪽과 오른쪽이 따로 친 연주). 위의 실시간 amp() 기타(wall 8번, crunch 9번)는 전에 만든 락 곡용으로 남긴다: app.js의 keepAmp가 song.amp 없는 락 곡에 옛 소리를 붙들어 두고, #newamp 단추로 바꾼다. 시험은 test/rockgtr.mjs.
- 유행 장르(js/trend.js): 하우스, UK 개러지, 테크노, 드럼앤베이스, 아마피아노, 브라질 펑크, 레이지 힙합. 장르 표, 화음 진행, 뼈대, 연주, 소리 29개, 세트 11개를 처음 아홉 장르 파일에 더하는 방식이라 예전 곡은 그대로다. 새 장르는 이 파일에 여섯 군데(L, C.prog, C.STYLES, G.forms, G.play, S와 MIX)를 채우면 된다. `new: 1`이면 화면의 '요즘 유행' 묶음에 들어간다. 드럼앤베이스와 레이지는 노래 빠르기(86, 76)로 적고 북만 반 칸까지 쪼갠다. 베이스의 slide는 음을 미끄러뜨린다(engine.js의 samp). 소리는 tools/bank5.py → sounds/bank5.js(실제 녹음은 VCSL의 마림바, 칼림바, 색소폰, 콩가 등 CC0, 나머지는 계산으로 만든 소리). 새 소리는 번호가 밀리지 않게 목록 맨 뒤에만 더한다. 시험은 test/trend.mjs, 크기는 cal.mjs(voices 뒤에 정규식).
- 유행 근거(2026년 12월 27일에 읽음): 하우스·테크노 - 이투데이 2026-12-21 연말 결산, 매일신문 2026-07 멜론 상반기 결산, Digital Music News 2026-10-14. UK 개러지 - 이투데이(404), idology 2026년 7월, IMS·Splice(EDM.com 2027 전망). 드럼앤베이스 - Dazed 2026 결산(TWS), 같은 Splice 전망. 아마피아노·아프로 하우스 - EDM Sauce 2026-03, IMS 2025/26. 브라질 펑크 - Complex 2026 결산(KATSEYE, ATEEZ), Beatport 독립 장르. 레이지 - Chartmetric 2026, Dazed. 뺀 것: 아프로 하우스와 멜로딕 하우스(하우스·아마피아노와 비슷하게 들림), 하이퍼팝(목소리 가공이 핵심이라 반주로는 차이가 작음), 저지 클럽(2026년 근거를 못 찾음), 하드스타일(테크노와 겹침).
- 장르 시험: genre_test.js(무늬, 뼈대, 잘못된 값), devgenre.js(폰 안 멜로디), genre.mjs(화면).
- 2단계 시험(폭은 인자, /tmp/out/shot에 그림): base.mjs 기존 화면, flow.mjs 비교·가사, sing.mjs 가짜 마이크, mixdown.mjs 세트별 크기와 파일(FILE=1), align.mjs 섞인 뒤 음정·박자, old.mjs 1단계 곡 열기(SLOW=4), sandbox.mjs 틀 안. 시험용 목소리는 lines.mjs → mksong.py.
- 앨범 저장: 곡 자리(IndexedDB `song-app` 1판)는 그대로 두고 따로 `song-app-albums`에 albums와 mixes를 둔다. 예전 판으로 돌아가도 곡이 열린다. 앨범 = {id, at, name, artist, songs:[곡 id], cover:{pic, c, photo}}. 곡을 복사하지 않으므로 곡을 고치거나 부르면 앨범에도 바뀐다. 곡을 지우면 A.ondelete로 앨범에서도 빠지고, 지우기 전에 A.delnote가 알린다.
- mixes는 언제든 다시 만드는 것이다. album.js의 sig가 소리에 영향을 주는 값만 모아 견준다. 곡에 소리를 바꾸는 새 값을 더하면 sig에도 넣고, 섞는 방법(vox, master, engine)을 바꾸면 MIXV를 올린다.
- `A.peek(곡, f)`: 열지 않은 곡을 f 안에서만 지금 곡으로 본다(f는 기다리는 일이 없어야 한다). s_mix의 render(곡)는 이것으로 어느 곡이든 섞는다. `U.hush(f)`는 뒤에서 일하는 동안 진행 글을 숨긴다.
- 출처를 적어야 하는 소리를 더하면 album_pack.js의 CREDIT에도 넣는다(앨범 정보.txt에 쓴 것만 적힌다).
- WAV 앨범은 안드로이드 앱의 한도(200MB) 안쪽으로 나눈다(parts). 앨범 작업 파일은 album.json과 곡마다의 작업 파일 zip이고, 안의 zip은 따로도 열린다.
- 앨범 시험: album.mjs [폭](묶기부터 되살리기까지), album_wav.mjs, album_old.mjs <예전 판 폴더> [mix](예전 곡이 그대로인지, 소리가 같은지), sandbox.mjs(틀 안). 앨범을 넣은 뒤 재면 곡마다 -14.0~-14.1 LUFS, 느린 폰 흉내(4배)에서 1분 40초 곡 하나에 23초.
- 시험: test/ (regress.js 처음 두 세트의 연주가 그대로인지, cal.mjs 크기 재기, mkhum.py→pitch_test.js 음 읽기, render.mjs→mix.py 소리 크기·대역, tune.py 음정, vary.js 반복 정도, lat.js 지연, e2e.mjs 화면). 경로는 /tmp/song-app 기준.
- 클로드 페이지: microphone, db, sample, downloads 선언. downloads는 wav를 막아서 zip에 담는다. 새 권한은 먼저 선언하고 코드를 올린다. db는 '내 흥얼거림 녹음도 올리기'를 누른 때만 쓴다: hums/<id>(음표 정보), humparts/<id>_<n>.b(16 kHz 16비트 PCM base64 조각).
- 2단계 측정(Dec 27, 시험용 목소리): 자연스럽게에서 음정 오차 중앙값 25→12센트(보통), 65→20(많이 틀림). 세트 열 개에서 노래가 반주보다 1.7~4.8 dB 앞섬.
- 확인 못 한 것: 앨범에서 화면을 껐을 때 이어지는지, 폰 음악 앱에서 표지가 보이는지, 실제 클로드의 답, 실제 목소리, 실제 폰의 마이크·지연·재생 끊김, 귀로 듣는 느낌.

## 4단계: 대신 불러 주는 목소리 (Dec 27)
- 노래 화면 맨 위에서 곡마다 고른다: 직접 부르기(mic, 예전 화면 그대로), 내 목소리 샘플(me), 샘플 가수(f1~f3, m1~m3). `song.singer`에 저장하고 없으면 mic. 만든 줄은 `song.ai[목소리][줄 이름]`에 따로 두고 `song.takes`(직접 부른 녹음)는 건드리지 않는다. 소리는 같은 DB.audio에 있어서 섞기, 앨범, 작업 파일이 똑같이 다룬다. stems.js의 slot이 고른 목소리 것을 돌려준다. singer가 없는 예전 곡은 앨범 표식(sig)도 그대로다.
- 만드는 길(모두 브라우저 안, 밖으로 보내는 것 없음): 글자를 소리로(say.js) → 읽어 둔 문장을 소리마다 나누고(voice.js enroll, 처음 값은 voice_prior.js) → 부를 줄에 맞는 조각을 골라 이어 늘리고 음 높이와 떨림을 정해(voice.js line) → 보코더(voice/vocoder.bin)가 소리로 바꾼다. 무거운 계산은 singer_w.js(모듈 워커) + ONNX Runtime(js/ort.js, voice/run.bin). 워커 파일에 붙은 보안 규칙이 wasm을 막으면 blob 워커로 한 번 더 한다.
- 받는 크기: 처음 한 번 43MB(IndexedDB `song-app-voice`에 보관), 샘플 가수마다 1.2~1.4MB. 메모리는 부르는 동안 약 430MB 더 쓴다. 이 컴퓨터에서 노래 1초에 1.4~1.75초. 폰 속도는 안 재 봤다.
- 샘플 읽기: 문장 14개(더 읽으면 28개), 말이 끝나고 0.85초 조용하면 저절로 다음 문장. 읽다 멈춰도 담은 문장은 남는다. 점수가 가운데 값보다 6.5 넘게 낮은 문장만 다시 읽으라고 한다(잘린 문장은 잡지만 다른 문장을 읽은 것은 못 잡을 수 있다).
- 잰 값(시험용 가상 목소리, 귀로는 확인 못 함): 자연스러움 예측 점수(SingMOS, 5점)는 남자 3.7~4.0, 여자 원래 키 2.6~3.2, 3~5칸 낮추면 3.2~3.7. 받아쓰기 글자 오류는 14문장 35~57%, 28문장 20~24%(f2만 49%). 가사 전체를 곡마다 읽으면 5~16%지만 자연스러움은 3.0~3.6이라 한 번만 읽는 쪽으로 정했다. 목소리 닮은 정도는 두 방법이 같았다. 그래서 높은 곡에는 키 낮추기를 권한다(singer.js key).
- 샘플 가수는 실제 사람이 아니라 Supertonic 3로 만든 가상 목소리다. 실제 가수 이름이나 흉내는 넣지 않는다. 조건은 voice/LICENSE.txt. 보코더는 Apache-2.0(NOTICE를 함께 둔다).
- 공개할 때 주의: 클로드 페이지는 .bin 파일을 공개 링크 손님에게 주지 않는다. 남에게 열 때는 다른 곳에 올리거나 방법을 바꿔야 한다.
- 화면 요소 이름은 모두 sv로 시작한다(s_ver.js가 v로 시작하는 이름을 쓴다).
- 만드는 도구: tools/singer/(tts.py 문장 읽히기, prior.py 처음 값, bake.js 가수 굽기, pre.js+pre.py 미리 듣기, fp16.py 보코더 줄이기, js_ev.py·mos.py·asrw.py 재기, mem.mjs 메모리). 시험: test/singer.mjs(FEW=1이면 두 줄만), sample.mjs(가짜 마이크로 읽기), sample_quick.mjs, singer_save.mjs(섞기, 앨범 표식, 작업 파일), sandbox_voice.mjs [worker].

## GitHub 주소에서 AI에게 부탁하기 (Dec 28)
- 밖인지 보는 법: `window.claude`가 없고 주소나 바깥 틀이 클로드의 것이 아닐 때(ask.js의 out). 이때 state는 'out'이고, 클로드 페이지에서는 ask_out.js가 아무 요소도 만들지 않으며 부탁하는 길, 말, 기록이 예전과 같다.
- 방법은 가사 화면과 두 버전 화면의 `.askway`에서 고른다(pref `ai.way`: paste 기본, key). 둘 다 `SM.ask.json(prompt, {fits, keys, what, again, note})`로 부른다. fits는 쓸 수 있는 답인지, keys는 가사의 줄 이름, what은 안내글의 이름, again은 화면이 다시 열렸을 때 다시 할 일.
- 붙여넣기: 답에 코드 칸, 설명, 함께 붙은 부탁글, 둥근 따옴표, 끝 쉼표가 있어도 읽는다. 여러 개면 마지막 것. 가사는 JSON이 깨졌어도 `줄 이름: 가사` 꼴이면 줄마다 건진다. 가사는 맞는 줄부터 넣고 '글자 수가 안 맞는 N줄만 다시 부탁하기'로 이어 간다. 멜로디는 검사에 걸리면 고칠 곳을 적은 글로 창을 다시 띄우고, 다 될 때까지 곡에 넣지 않는다. 다른 앱에 다녀오는 사이 화면이 비워지면 sessionStorage `song-app.asking`(1시간)을 보고 같은 창을 띄운다.
- 내 키: 한 번에 되고, 검사에 걸리면 저절로 한 번 더 부탁한다. 답은 흘려 받는다(SSE). 150초 동안 아무것도 안 오면 멈춘다.
- 키 두는 곳: 기본은 이 화면의 기억(새로 고치면 사라짐). '이 브라우저에 기억하기'를 고른 때만 localStorage `song-app-keys`. github.io의 한 계정 아래 페이지들은 origin이 같아서 서로의 localStorage를 읽을 수 있다. 암호로 감싸도 푸는 열쇠가 같은 곳에 있어 막지 못하므로 하지 않고, 화면에서 알린다. 키는 고른 회사로 보내는 요청 머리글에만 들어간다. 회사가 보낸 오류 글에는 키 일부가 들어 있을 수 있어 화면과 콘솔에 옮기지 않는다(번호와 종류만 봄). 다른 회사 키는 앞 글자로 막고, 요청이 다른 주소로 넘겨지면 멈춘다(redirect: error).
- 회사별 근거(Dec 28에 읽음). 셋 다 키를 웹페이지 코드에 넣는 것을 권하지 않는다. 여기서는 쓰는 사람이 자기 키를 자기 브라우저에 넣는다.
  - 클로드: platform.claude.com/docs/en/manage-claude/authentication 의 Browser-based applications. `anthropic-dangerous-direct-browser-access: true` 머리글이 있어야 하고, 회사 설정(Legacy ZDR, HIPAA)에 따라 401로 막힌다. 모델 claude-opus-5-6(기본), claude-sonnet-5-6, claude-haiku-5-5. 거절 때 다른 모델로 넘기는 베타 fallbacks는 넣지 않았다.
  - 제미나이: ai.google.dev/gemini-api/docs/generate-content/text-generation, /api-key, /pricing, /generate-content/api-errors(문서 사본은 11월 초 것). 키는 `x-goog-api-key` 머리글로. 문서에 브라우저 이야기는 없지만 미리 묻기(OPTIONS)가 허용으로 답했다. 모델 gemini-3.8-flash(기본), gemini-3.5-flash-lite. 무료 한도가 있고, 무료로 보낸 글은 구글이 제품 개선에 쓴다.
  - OpenAI: 공식 라이브러리 openai-node의 README와 docs/authentication.md(dangerouslyAllowBrowser), developers.openai.com의 models, error-codes. Responses API에 `store: false`. 모델 gpt-6.2-sol(기본), gpt-6-luna.
  - 가짜 키로 클로드와 제미나이에 보내 보니 브라우저가 읽을 수 있는 오류(401, 400 API_KEY_INVALID)가 왔다.
- 모델이 없어지면 404가 오고 다른 모델을 고르라고 안내한다. ai.js의 models만 고치면 된다.
- 주소 복사: 밖에서는 지금 연 주소, 클로드 페이지에서는 적어 둔 페이지 주소(app.js의 HOME, 이 레포에는 빈 글).
- 시험: test/ask_out.mjs(브라우저 없이 jsdom으로 앱 전체를 열어 가짜 답과 붙인 글로 흐름을 본다. 준비: `npm i jsdom`을 한 폴더에서 하고 `JSDOM_AT=그 폴더`). dom.mjs가 공통 도구다. 모양과 소리는 못 본다.
