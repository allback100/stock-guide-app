# 이어받기 (2026-12-30, 주식 길잡이 2.0.1)

브랜치 `claude/gpt-qa-2.0.1` (이 PC에만 있음). 커밋은 이 저장소의 기존 이름(`Claude <noreply@anthropic.com>`)을 `git -c`로 그때만 넣는다. **main 합치기는 곧 배포라서 사용자 승인 없이는 하지 않는다** (전체 규칙이 CLAUDE.md의 "묻지 말고 합친다"보다 먼저).

## 끝난 것
- GPT 1차 점검 17건, 폭 320 화면 겹침, GPT 2차 재검토 8건 수정 (`index.html`)
- `qa/gptfix.js` 80개 통과, `CHANGELOG.md`·새로워진 점(2.0.1)·`app/page.js` 맞춤
- GPT 점검은 작업당 최대 2회를 다 씀

## 남은 것
1. **전체 회귀 검사**: 2차 수정 뒤에는 `syntax`와 `gptfix`만 돌렸다. `qa/run.js feat`, 그리고 `matrix.js`를 `SCREENS=home,hometodo,mine,note,cal,alert,settings,icavg,icret,ictax,hold2,addopen,more,find`로 돌린다. 1차 수정 뒤에는 five2, coach, feat, feat2, calc, dchart, condalert, heroart, why, wrapchk까지 통과하고 중단했다
2. 합치기 전 `samescreen.js`로 안 바꾼 화면 비교
3. `app/app.json`의 version·versionCode는 그대로(2.0.0 / 17). 새 APK를 낼 때 올린다
4. 사용자 승인 → main 합치기 → CLAUDE.md의 "합친 뒤" 순서

## 이 PC에서 검사할 때
- 프로젝트에 playwright가 없다. 다른 폴더에 설치해 `NODE_PATH`로 쓰고, 설치된 크롬을 `channel:'chrome'`으로 연다
- 이 크롬은 닫을 때 약 40초 걸린다. `launchServer`로 하나를 켜 두고 `connect`로 나눠 쓰면 빠르다. `--disable-gpu`를 넣는다
- **검사를 중간에 끊으면 크롬이 쌓인다**(616개까지 쌓여 메모리가 바닥남). 2개씩만 나란히, 여유 메모리 4GB가 넘을 때만 돌린다. 끊었으면 자기가 띄운 크롬만 끈다(다른 세션도 같은 방식으로 크롬을 쓴다)
- 인터넷을 막으면 brief·cal·flow·why2가 접속 오류로 실패한다. `cal27`의 "복사한 내용이 같음"은 윈도우 줄바꿈 때문에 실패한다(앱 문제 아님)
