# 주식 길잡이 앱 (Expo)

**폰에 설치하기: https://allback100.github.io/stock-guide-app/install.html** — 폰에서 열어 "앱 받기"를 누르거나, 컴퓨터에서 열어 QR을 찍어요. 늘 가장 최근에 만든 APK를 받아요.

`../index.html` 화면을 WebView로 감싼 안드로이드 앱이에요. 화면은 앱 안에 들어 있어서 인터넷이 없어도 열려요(글꼴만 인터넷에서 받아요).

## 진행 방식 (냉장고 털기 앱과 같아요)

- 화면(`../index.html`)은 **GitHub Pages 주소**에서 불러와요: https://allback100.github.io/stock-guide-app/
- 그래서 **화면을 고칠 때는 `index.html`을 GitHub에 올리기만** 하면 돼요. 앱을 다시 빌드하지 않아요.
  - 올리는 곳: https://github.com/allback100/stock-guide-app/upload/main (`index.html` 하나만 올려요)
  - 앱을 닫았다가 다시 열면 반영돼요. GitHub 쪽 반영에 몇 분 걸릴 수 있어요.
- 주소가 아직 안 열렸거나 인터넷이 없으면, 앱 안에 들어 있는 같은 화면(`page.js`)을 대신 보여 줘요(주소 응답 없음·오류·5초 넘게 걸릴 때).
- **새 APK를 빌드하는 경우**는 `App.js`, `app.json`, 플러그인, 아이콘을 바꿀 때만이에요.

## 컴퓨터 없이 APK 만들기 (GitHub Actions)

1. GitHub 저장소 → **Actions** 탭 → 왼쪽 **APK 만들기** → **Run workflow** → 초록 **Run workflow** 버튼
2. 8~15분 뒤 체크 표시가 뜨면, 폰에서 [설치 주소](https://allback100.github.io/stock-guide-app/install.html)를 열어 **앱 받기**를 눌러요.
3. 실패(빨간 X)하면 해당 실행을 눌러 오류 메시지를 알려 주세요.

Expo 계정이나 비밀번호가 필요 없어요. 빌드할 때 최신 `index.html`이 앱 안(내장 화면)에도 들어가요.

## 폰에 설치하기 (APK) (컴퓨터에서 EAS로)

처음 한 번만 준비해요: Node.js LTS(https://nodejs.org), Expo 계정(https://expo.dev/signup), 그리고 `npm install -g eas-cli`.
저장소는 GitHub에서 **Code → Download ZIP**으로 받아 바탕화면에 풀어요.

PowerShell에서 실행해요(비밀번호는 입력창에 직접 입력해요).

```
cd C:\Users\allba\Desktop\stock-guide-app-main\app
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
$env:EAS_NO_VCS=1
npm install
eas login
eas build -p android --profile preview
```

- 폴더 이름이 다르면 압축을 푼 폴더 안의 `app` 폴더로 이동해요.
- 처음 빌드할 때 `Create a new EAS project?`와 `Generate a new Android Keystore?`에는 **Y**를 눌러요.
- 10~20분 뒤 **APK 주소와 QR**이 나와요. 폰으로 QR을 찍어 APK를 내려받고 설치해요(출처 알 수 없는 앱 허용이 필요해요).
- QR을 놓쳤으면: https://expo.dev → Projects → jusik-gilljabi → Builds → 맨 위 빌드 → Install
- `preview`는 폰에 바로 설치하는 APK, `production`은 Play 스토어용 AAB예요.

> 키(keystore)는 EAS가 보관해요. 다음 빌드도 같은 Expo 계정으로 하면 앱 위에 덮어써져요.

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
- `page.js`: `index.html`을 넣은 자동 생성 파일. `npm run sync`로 만들어요(빌드 전에 한 번 실행해서 최신 화면을 넣어요).
- `scripts/sync-html.js`: `page.js`를 만드는 스크립트
- `app.json`: 앱 이름, 패키지 이름(`com.allback.jusikgilljabi`), 아이콘, 시작 화면
- `eas.json`: `preview`는 APK(폰에 바로 설치), `production`은 Play 스토어용 AAB
- `assets/`: 아이콘과 시작 화면 그림
