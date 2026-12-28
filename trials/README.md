# 노래만들기 시험 코드와 소리 자료

2026-12-27 기획·설계 때 한 시험. 모두 컴퓨터로 만든 소리로 했고, 실제 목소리와 폰에서는 해 보지 못했다. 귀로 들은 평가도 없다.

## 파일
- `hum.py`: 시험용 흥얼거림 합성(음정 오차, 박자 오차, 소음 조절).
- `trial.py`: 흥얼거림에서 음 읽기. YIN 음높이 분석(22,050Hz, 10ms 간격) → 소리 크기와 음높이 변화로 음 나누기 → 조율 어긋남 보정 → 조성 추정. `python3 trial.py`
- `s2s.py`: 읽은 음절을 멜로디 음으로 옮기기(WORLD). `python3 s2s.py` 는 espeak-ng 한국어 음성이 있어야 한다.
- 필요한 것: numpy, scipy, soundfile, pyworld(pip), espeak-ng(apt). 앱에는 파이썬이 아니라 JS로 옮겨야 한다.

## 결과 (멜로디 4개 x 5번씩, 조건 4개 = 80개)
| 조건 | 음높이와 시작 모두 맞음 | 시작 맞음 | 조성 맞음 | 16분음표 칸 맞음 |
|---|---|---|---|---|
| 조용하고 안정됨 | 96% | 98% | 75% | 98% |
| 보통 | 76% | 95% | 65% | 83% |
| 시끄러움 | 70% | 92% | 70% | 77% |
| 음정이 많이 흔들림 | 61% | 93% | 45% | 77% |

- 추정한 조성에 음을 억지로 맞추는 방법은 나아지지 않았다(94 / 76 / 73 / 55%). 조성을 자주 틀리기 때문. 조성은 사용자가 귀로 고르고, 그 뒤에 맞춘다.
- 처리 시간은 녹음 길이의 약 1%(이 컴퓨터, 파이썬). 폰 속도는 모른다.
- 읽어서 부르기: 12음절 모두 목표 음에서 1센트 안. 자연스러운지는 모른다.

## 소리 출처 (sfzinstruments 목록 등에서 읽은 조건, 넣기 전에 각 배포처의 라이선스 파일을 다시 확인)
- 베이스 CC0: Black And Blue Basses, Fashionbass, Growlybass, Pastabass, Swagbass
- 드럼 CC0: Big Rusty Drums, Swirly Drums, Unruly Drums, Frankensnare, Gogodze Phu Vol II. 퍼블릭 도메인: SM Drums. CC-BY 4.0: Naked Drums, Muldjord Kit, DRS Kit
- 피아노: Splendid Grand Piano(퍼블릭 도메인), VCSL Keys(CC0), Salamander(CC-BY 3.0, 이름 표시 필요)
- 타악기 등: VCSL(CC0)
- 쓰지 않음: jRhodes3c/3d(비상업), Rickenbacker 4001(비상업)
- 비어 있는 것: 전자 피아노(직접 합성 예정), 통기타(출처 미정)
- 라이브러리: smplr(MIT), spessasynth_lib(Apache-2.0), @spotify/basic-pitch(Apache-2.0), pitchy(MIT), signalsmith-stretch(MIT), @breezystack/lamejs(LGPL-3.0). essentia.js는 AGPL이라 피한다.

## 클로드 페이지에서 확인한 조건 (2026-12-27, 제작 때 describe_capabilities로 다시 확인)
- microphone, sample(클로드에게 부탁), db, downloads 기능이 있다. 클로드 모바일 앱 안에서는 마이크가 안 된다.
- 다른 사이트로 fetch 불가, 서비스 워커 불가. 악기 소리는 페이지 자체 파일로 넣는다.
- 소리 파일은 WAV/MP3로 둔다. assets 업로드 종류에 소리 파일이 없어서 녹음은 db에 나눠 담아야 한다(나혼자만점프업 녹음실이 이 방식을 씀).
- 재사용할 다듬기 코드: 나혼자만점프업 채널의 game/recorder/index.html (잡음, 음색, 압축, 울림, 크기). 음정 보정은 없다.
