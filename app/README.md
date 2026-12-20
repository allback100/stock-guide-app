# 주식 길잡이 앱 (Expo)

`../index.html` 화면을 WebView로 감싼 안드로이드 앱이에요. 화면은 앱 안에 들어 있어서 인터넷이 없어도 열려요(글꼴만 인터넷에서 받아요).

## 폰에 설치하기 (APK)

처음 한 번만 준비해요.

1. PC에 **Node.js LTS**를 설치해요: https://nodejs.org
2. **Expo 계정**을 만들어요(무료): https://expo.dev/signup
3. 저장소를 PC로 받아요. 아래 둘 중 하나를 골라요.
   - Git이 있으면: `git clone https://github.com/allback100/stock-guide-app.git`
   - Git이 없으면: GitHub 저장소 화면에서 **Code → Download ZIP**을 누르고 압축을 풀어요.

빌드는 이렇게 해요. Windows라면 **명령 프롬프트**나 **PowerShell**에서 입력해요.

```
cd stock-guide-app\app
npm install
npx eas-cli@latest login
npm run build:apk
```

- `login`에서는 Expo 계정 이메일과 비밀번호를 **직접** 입력해요.
- 처음 빌드할 때 몇 가지를 물어봐요.
  - "Create a new project?" → **Y**
  - "Generate a new Android Keystore?" → **Y**
- ZIP으로 받아서 Git이 없으면, 빌드 전에 한 번 입력해요.
  - 명령 프롬프트: `set EAS_NO_VCS=1`
  - PowerShell: `$env:EAS_NO_VCS=1`
- 빌드는 Expo 서버에서 10~20분쯤 걸려요. 끝나면 **APK 주소와 QR 코드**가 나와요.

폰에는 이렇게 설치해요.

1. 폰 카메라로 QR을 찍거나, 폰 브라우저에서 APK 주소를 열어 내려받아요.
2. 내려받은 파일을 눌러 설치해요. "출처를 알 수 없는 앱" 경고가 나오면 그 브라우저에 **설치 허용**을 켜요.
3. 홈 화면에 생긴 **주식 길잡이** 아이콘을 눌러요.

## index.html을 고친 뒤

```
cd app
npm run build:apk
```

`build:apk` 안에서 `npm run sync`가 먼저 돌아서, 고친 `index.html`이 `page.js`로 들어가요. 새 APK를 설치하면 이전 앱 위에 덮어써지고 저장한 설정과 알림은 그대로 남아요.

> 업데이트 설치가 되려면 같은 Expo 계정, 같은 키로 빌드해야 해요(처음에 만든 키를 EAS가 보관해요).

## 앱이 하는 일

| 화면 → 앱 메시지 | 앱이 하는 일 |
|---|---|
| `ready` | 휴대폰 글자 크기(`os:fontScale`)를 화면으로 보내요 |
| `ui:sync` | 상태바 색과 글자색(밝게·어둡게)을 화면에 맞춰요 |
| `alert:fired`, `condalert:fired` | 바로 휴대폰 알림을 띄워요 |
| `reminders:sync` | 경제 일정 30분 전 알림을 예약하거나 지워요 |
| `brief:sync` | 아침 07:30(매일), 마감 16:00(평일) 브리핑 알림을 예약해요 |
| `alerts:sync`, `condalerts:sync`, `watch:sync` | 아직 쓰지 않아요. 서버를 붙일 때 써요. |

- **뒤로 가기 버튼**: 열린 창 닫기 → 이전 화면 → 첫 화면 → 앱 닫기 순서로 동작해요.
- **글자 크기**: `textZoom={100}`이라서 휴대폰 글꼴 설정이 화면을 깨뜨리지 않아요. 앱 안 설정에서 바꾸기 전까지는 휴대폰 글자 크기를 따라가요.
- **아직 안 되는 것**: 가격 알림과 조건 알림은 앱이 켜져 있을 때만 확인해요. 앱이 꺼져 있을 때 알리려면 하루 한 번 확인하는 서버와 푸시 알림이 필요해요.

## 파일

- `App.js`: WebView, 알림, 뒤로 가기, 상태바
- `page.js`: `index.html`을 넣은 자동 생성 파일. `npm run sync`로 만들어요.
- `scripts/sync-html.js`: `page.js`를 만드는 스크립트
- `app.json`: 앱 이름, 패키지 이름(`com.allback.jusikgilljabi`), 아이콘, 시작 화면
- `eas.json`: `preview`는 APK(폰에 바로 설치), `production`은 Play 스토어용 AAB
- `assets/`: 아이콘과 시작 화면 그림
