# 흥얼거림 작곡실

**앱 사용: https://r2d209git.github.io/songmaker/**

흥얼거린 멜로디 하나로 반주와 가사, 노래까지 붙여 곡을 완성하고 앨범으로 묶는 웹앱입니다. 설치나 가입 없이 브라우저에서 바로 씁니다. 악보를 몰라도 되고, 녹음이 부담스러우면 첫 화면의 연습곡으로 끝까지 해 볼 수 있습니다.

| 멜로디 확인 | 반주 고르기 | 가사 쓰기 |
|:---:|:---:|:---:|
| <img src="docs/images/notes.webp" width="240" alt="흥얼거린 소리를 읽은 음표 막대를 고치는 화면"> | <img src="docs/images/band.webp" width="240" alt="장르와 악기 세트를 고르는 화면"> | <img src="docs/images/words.webp" width="240" alt="줄마다 필요한 글자 수를 보며 가사를 적는 화면"> |
| **노래할 목소리** | **완성** | **앨범** |
| <img src="docs/images/singer.webp" width="240" alt="샘플 가수 여섯 명 가운데 고르는 화면"> | <img src="docs/images/mix.webp" width="240" alt="노래와 반주의 크기를 맞추는 화면"> | <img src="docs/images/album.webp" width="240" alt="곡 네 개를 묶은 앨범 화면"> |

화면 속 곡과 가사는 보여 드리려고 만든 예시입니다.

## 할 수 있는 것

- **흥얼거림을 음표로:** 5초에서 30초쯤 흥얼거리면 음을 읽어 막대로 보여 줍니다. 틀린 음은 끌어서 고칩니다. 다른 곳에서 녹음한 파일도 쓸 수 있습니다.
- **두 멜로디 비교:** 원래 멜로디와 발전시킨 멜로디를 번갈아 듣고 고릅니다.
- **반주:** 장르 16개(락, 발라드, 시티팝, R&B, 하우스, 드럼앤베이스 등)와 악기 세트 28개가 있고, 악기마다 소리를 따로 바꿀 수 있습니다.
- **가사:** 아이디어 한 줄을 AI에게 부탁해 가사로 만들거나 직접 적습니다. 줄마다 멜로디에 맞는 글자 수를 알려 줍니다.
- **노래:** 곡마다 직접 부르기, 내 목소리 샘플, 샘플 가수 가운데 고릅니다. 직접 부른 노래는 음정과 박자, 잡음을 다듬습니다.
- **완성과 앨범:** MP3나 WAV로 받고, 여러 곡을 순서와 표지를 정해 앨범으로 묶습니다.

## 쓰는 법

1. [앱](https://r2d209git.github.io/songmaker/)을 열고 **새 곡 만들기**를 누릅니다. 녹음 없이 해 보려면 **시티팝 연습곡**이나 **R&B 연습곡**을 누릅니다.
2. 장르와 빠르기를 고르고 **녹음 시작**을 누릅니다. 박자 소리 네 번 뒤에 흥얼거립니다. "다다다"처럼 끊어 부르면 더 잘 읽습니다.
3. **멜로디**에서 틀린 음을 고칩니다.
4. **악기**에서 장르와 세트를 바꿔 들어 봅니다.
5. **가사**에서 AI에게 부탁하거나 줄마다 직접 적습니다.
6. **노래**에서 목소리를 고릅니다. 직접 부른다면 이어폰을 끼는 편이 좋습니다.
7. **완성**에서 크기를 맞추고 파일로 받습니다. 곡이 모이면 **내 음반**에서 앨범을 만듭니다.

## AI에게 가사와 멜로디 부탁하기

가사 화면과 두 버전 비교 화면에서 방법을 고릅니다. AI 없이 가사를 직접 적거나, 멜로디를 앱 안의 간단한 규칙으로 만들 수도 있습니다.

**복사해서 붙여넣기** (키가 필요 없습니다)

1. 부탁하는 단추를 누르고 **글 복사**를 누릅니다.
2. ChatGPT, 클로드, 제미나이처럼 쓰시는 AI에 붙여 넣습니다.
3. 받은 답을 통째로 복사해 앱에 **붙여넣기** 합니다. 글자 수가 안 맞는 줄이 있으면 그 줄만 다시 부탁할 수 있습니다.

**내 API 키** (단추 한 번으로 됩니다)

1. 방법에서 **내 API 키**를 고르고 제미나이, 클로드, OpenAI 가운데 하나를 고릅니다.
2. 그 회사에서 만든 키를 넣고 **저장하기**를 누릅니다.
3. 부탁하는 단추를 누릅니다. 요금은 그 회사가 키 주인에게 청구합니다. 답이 맞지 않으면 앱이 저절로 한 번 더 부탁합니다.

키를 넣기 전에 알아 두세요.

- 키는 화면을 닫거나 새로 고치면 지워집니다. **이 브라우저에 기억하기**를 고르면 브라우저에 남고, **키 지우기**로 지웁니다.
- 기억한 키는 `r2d209git.github.io` 주소를 함께 쓰는 다른 페이지도 읽을 수 있습니다. 함께 쓰는 기기에서는 기억하기를 고르지 마세요.
- AI 회사들은 키를 웹페이지에 넣는 것을 권하지 않습니다. 이 앱에만 쓸 키를 따로 만들고 쓸 금액을 작게 정해 두세요.
- 앱은 키를 고른 회사에만 보내고 곡이나 작업 파일에 넣지 않습니다. 실제 키로 답을 받는 것까지는 아직 시험하지 못했습니다.

## 알아 둘 점

- **저장:** 곡과 녹음은 쓰는 사람의 브라우저에만 저장되고 서버로 보내지 않습니다. 내 API 키로 AI에게 부탁할 때만 아이디어, 가사, 음표가 고른 AI 회사로 갑니다. 브라우저 자료를 지우면 곡도 사라지니 **작업 파일 받기**로 가끔 보관해 주세요. 다른 기기에서는 **작업 파일 불러오기**로 이어 만듭니다.
- **목소리 합성:** 샘플 가수는 실제 사람이 아니라 컴퓨터로 만든 가상 목소리입니다. 합성한 노래는 발음이 또렷하지 않거나 높은 음이 거칠 수 있습니다. 처음 한 번 약 45MB를 받습니다.
- **확인한 범위:** 데스크톱 크로미움에서 폰 크기 화면으로 시험했습니다. 실제 폰에서의 속도와 마이크, 재생은 아직 확인하지 못했습니다.
- **글꼴:** 화면 글꼴은 Google Fonts에서 받아 옵니다.

## 내 컴퓨터에서 돌리기

빌드 없이 도는 정적 페이지입니다. 파일을 바로 열면 소리를 못 불러오니 간단한 서버로 엽니다.

```sh
git clone https://github.com/r2d209git/songmaker.git
cd songmaker
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 엽니다. 마이크는 `localhost`나 HTTPS 주소에서만 켜집니다.

`main`에 올리면 [GitHub Actions](.github/workflows/pages.yml)가 앱에 필요한 파일만 골라 GitHub Pages에 배포합니다.

## 코드 구성

| 위치 | 내용 |
|---|---|
| `index.html`, `*.css`, `img/` | 화면과 그림 |
| `js/app.js`, `js/ui.js`, `js/s_*.js` | 화면 뼈대와 단계별 화면 |
| `js/pitch.js`, `js/mic.js` | 녹음, 소리에서 음 읽기 |
| `js/compose.js`, `js/genres.js`, `js/trend.js`, `js/sets.js`, `js/voices.js` | 화음과 편곡, 장르, 악기 세트, 악기 소리 |
| `js/engine.js`, `js/master.js`, `js/pack.js` | 연주, 섞기, 파일 만들기 |
| `js/tune.js` | 직접 부른 노래 다듬기 |
| `js/say.js`, `js/voice.js`, `js/singer.js`, `voice/` | 가사 발음과 노래 합성 |
| `js/words.js`, `js/dev.js`, `js/ask.js`, `js/ask_out.js`, `js/ai.js` | 가사와 멜로디 부탁, 답 검사 |
| `js/store.js`, `js/album.js` | 브라우저 저장, 앨범 |
| `sounds/` | 악기 소리 |
| `test/`, `tools/`, `trials/` | 시험, 소리 만드는 도구, 초기 실험 |

더 자세한 기록은 [개발 노트](docs/DEVELOPMENT.md)와 [시험 도구 안내](docs/HANDOFF_STAGE1.md)에 있습니다.

## 가져다 쓴 것과 사용 조건

앱 코드의 라이선스는 아직 정하지 않았습니다. 아래는 가져다 쓴 소리와 라이브러리의 조건이고, 전체 목록과 바꾼 내용은 [sounds/LICENSE.txt](sounds/LICENSE.txt), [voice/LICENSE.txt](voice/LICENSE.txt), [js/lame-LICENSE.txt](js/lame-LICENSE.txt)에 있습니다.

| 쓴 것 | 만든 이 | 조건 |
|---|---|---|
| [jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d) (로즈 피아노) | Jeff Learman | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [GregSullivan.E-Pianos](https://github.com/sfzinstruments/GregSullivan.E-Pianos) (월리처) | Greg Sullivan | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Geoff's Guitar DI](https://github.com/gwaggott/geoffs-guitar-di) (락 기타) | Geoffrey Waggott | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| MuseScore General, FluidR3 사운드폰트 | S. Christian Collins, Frank Wen, Michael Cowgill 외 | MIT (일부 퍼블릭 도메인, CC0) |
| [VCSL](https://github.com/sgossner/VCSL), [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios (Sam Gossner 외) | CC0 |
| [Karoryfer Samples](https://github.com/sfzinstruments), [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), [FreePats 일렉트릭 기타](https://github.com/freepats) | 각 제작자 | CC0 |
| Splendid Grand Piano, SM Drums, [smpldsnds/drum-machines](https://github.com/smpldsnds/drum-machines) | 각 제작자 | 퍼블릭 도메인(배포처 표기 기준) |
| chiaki_vocoder 2026.12.2 (노래 합성) | Chiaki.C | Apache-2.0 |
| [ONNX Runtime Web](https://onnxruntime.ai) 1.31.1 | Microsoft | MIT |
| [Supertonic 3](https://github.com/supertone-inc/supertonic) (샘플 가수의 바탕 소리, 모델은 들어 있지 않음) | Supertone | 코드 MIT, 모델 OpenRAIL-M |
| lamejs ([LAME](https://lame.sourceforge.net)을 옮긴 MP3 변환기) | LAME 프로젝트 외 | LGPL-3.0 |

녹음은 모두 필요한 음만 골라 자르고 크기와 음정을 맞춰 MP3로 바꿨습니다. 나머지 소리는 이 앱을 위해 직접 합성했습니다.
