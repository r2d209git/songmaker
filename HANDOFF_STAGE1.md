# 이어 만드는 사람에게 (2026-12-27 1단계 마침)
사용자 판정: 새 악기 세트 뒤 "맘에 드는 세트 있어요". 처음 두 세트는 그대로 두라는 것이 사용자 요청이다. 돈은 안 들게, 답은 쉬운 한국어로.

## 시험 도구 준비 (새 컨테이너에는 없음)
1. 시험 스크립트는 /tmp/song-app 경로를 쓴다. 앱 폴더를 /tmp/song-app으로 복사해 고치고, 끝나면 바뀐 파일만 되옮긴다.
2. 크로미움: 플레이라이트 내려받기는 막혀 있다. npm의 `@sparticuz/chromium`을 받아 `import c from '@sparticuz/chromium'; await c.executablePath()`를 한 번 실행하면 `/tmp/chromium`이 풀린다(실행 인자 `--no-sandbox --headless=shell`). playwright-core는 `/opt/node-tools`에 있다. ffmpeg, python의 numpy와 soundfile도 쓴다.
3. `mkdir -p /tmp/out/s /tmp/out/t /tmp/out/shot`. test/ 안에서 실행:
   - `node e2e.mjs sample|pick|mic|nomic [폭 390|360] [light|dark]`: 화면 시험. mic과 nomic은 `MICWAV=파일`이 필요하고 `mkmic.py`로 만든다.
   - `node sandbox.mjs`: 클로드 페이지와 비슷한 틀 안에서 재생
   - `node regress.js`: 결과가 regress.txt와 같아야 처음 두 세트의 연주가 그대로다
   - `node nan.js`, `node compose_test.js`: 음표 값과 화음 부딪힘
   - `node render.mjs <폴더> 이름=곡:세트:bpm:화음:연주[:파트]` 뒤 `python3 mix.py 파일.wav`: 크기와 대역. 이름에 full이 있으면 구간별로 나온다. `SEC=c1`이면 후렴만. 목표는 전체 -14~-16 LUFS, 최고 -2 dB 이하
   - `node cal.mjs voices`: js/loud.js 다시 만들기(소리를 더하거나 고친 뒤 꼭). `node cal.mjs sets`: 세트별 파트 크기
   - `node evs2.js 곡:세트:bpm` 뒤 `python3 tune.py <파트만 렌더한 wav> <ev 파일>`: 음정
   - `node set_size.js` 세트마다 받는 크기, `node trim_range.js` 바꿔 끼울 때 크기 맞춤 폭
   - `python3 mkhum.py && node pitch_test.js`: 음 읽기. mkhum.py와 mkmic.py는 `trials/hum.py`를 쓰므로 trials를 지우면 안 된다
4. CPU는 네 개다. 느린 시험은 네 개까지 나란히 돌린다.

## 소리를 다시 만들 때
`tools/src-lists/repos.txt`에 저장소와 커밋이 있다. 익명 git clone은 되고 GitHub API와 jsdelivr 내려받기는 막혔다. `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --filter=blob:none --no-checkout <주소> /tmp/src/<폴더 이름>` 뒤 `*.list`와 `*.l2`의 파일만 checkout한다(`co2.sh` 참고). 그다음 `tools/bank2.py`. 처음 두 세트용 `tools/bank.py`는 Ubuntu 패키지 musescore-general-soundfont-lossless와 fluid-soundfont-gm을 `/tmp/sf`에 푼 것을 쓴다.
출처와 조건은 sounds/LICENSE.txt. jRhodes3d(CC BY 4.0)와 Greg Sullivan 월리처(CC BY 3.0)의 화면 표시는 지우면 안 된다.

## 페이지 올리는 방법
- slug b51e1d32-834c-4d80-91d3-11585a7dbe06, 1단계 마지막 버전 1798331535-d567, 보기 권한은 사용자 혼자. publish_files로 바뀐 파일만 올린다(나머지는 유지됨). base_version은 get_artifact로 먼저 확인한다.
- /tmp 아래 파일은 올릴 수 없다. /home/user/song-app 같은 곳에 복사해서 올린다.
- README, 인계 문서, test, tools, trials, sounds/bank2.json은 올리지 않는다.
- 페이지에 올렸거나 이 공유 폴더에 둔 MP3는 약 5.8KB 커져 해시가 달라진다. 견줘 본 처음 소리 15개는 풀어 낸 소리가 같았다.
- HTML을 고치면 `<meta name="claude:search">` 설명도 맞춘다. 저장 자료(IndexedDB `song-app`, localStorage `song-app.*`)는 새 판에서도 열려야 한다.

## 만난 제한
- 클로드 앱 안에서는 마이크가 막힌다. 크롬에서 열어야 하고, 화면에 주소 복사 버튼이 있다.
- 외부 요청은 막힌다(구글 글꼴과 cdnjs, jsdelivr, unpkg의 스크립트만 됨). 소리는 상대 경로로 둔다. M4A는 못 올린다(MP3, WAV).
- 세트마다 받는 소리는 0.3~7MB. 풀어 둔 소리가 260MB를 넘으면 오래 안 쓴 것부터 비운다(engine.tidy).

## 약한 곳
- 음 읽기: 만든 흥얼거림에서 조용함 100%, 보통 82%, 시끄러움 80%, 흔들림 58%, 음 높이가 밀려 갈 때 77%. 실제 목소리로는 재지 못했다. 사용자가 '녹음도 올리기'를 누르면 db의 hums와 humparts에 들어온다.
- 실제 폰의 재생 끊김, 이어폰 지연, 메모리는 확인하지 못했다. 귀로 들은 사람은 사용자뿐이다.
- 실제 녹음 소리의 음정: 멜로디와 베이스를 재 보니 중앙값 7센트 이내. 콘트라베이스 낮은 미(28번 음) 근처는 30센트쯤 낮게 재지는 음이 있다. 우주 오락실의 베이스는 음이 짧아 재지 못했다.
- 첫눈, 창가의 기타, 우주 오락실, 낡은 카세트는 전용 그림이 없었다(art.js가 빌려 씀).
- 1단계 끝에는 목소리, 가사, 내보내기가 없었다. 소리 파일은 `SM.engine.render()`로 만들 수 있다.
