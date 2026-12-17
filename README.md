# 꾹꾹 KKUK KKUK

여행의 시작부터 끝까지, 캐리어 속 짐을 시각적으로 계획하고 기록하는 스마트 패킹 앱.
Figma 디자인(`P-실무` 파일의 ‘디자인’ 페이지)을 기준으로 만든 React 앱을 Android(APK)와 PC(Windows·macOS) 앱으로 감쌌습니다.

> 개인 배포용입니다. 스토어에 올리지 않고, 설치 파일을 직접 나눠 주는 방식으로 씁니다.

## 설치 파일 받기

GitHub 저장소의 **Releases**에서 최신 버전을 받습니다.

| 기기 | 파일 | 설치 방법 |
|---|---|---|
| Android | `kkukkkuk-v1.0.0.apk` | 파일을 열고 ‘출처를 알 수 없는 앱 설치’를 허용 → 설치. Play 프로텍트 경고가 뜨면 ‘그래도 설치’ |
| Windows | `꾹꾹_1.0.0_x64-setup.exe` | 실행 → ‘Windows의 PC 보호’ 창이 뜨면 ‘추가 정보 → 실행’ |
| macOS | `꾹꾹_1.0.0_universal.dmg` | 앱을 응용 프로그램 폴더로 옮김 → 처음 열 때 막히면 시스템 설정 › 개인정보 보호 및 보안에서 ‘그래도 열기’ |
| iPhone | 설치 파일 없음 | 웹 버전을 사파리에서 열고 ‘홈 화면에 추가’ |
| 브라우저 | 설치 없음 | https://ggyuli172-cyber.github.io/kkukkkuk/ |

경고가 뜨는 이유: 유료 코드 서명 인증서를 쓰지 않기 때문이에요. 개인 배포에서는 정상입니다.

웹 버전은 `main`에 올릴 때마다 자동으로 갱신됩니다. 데이터는 각 브라우저 안에만 저장돼요.

## 새 버전 만들기 (자동 빌드)

```bash
git tag v1.0.1
git push origin v1.0.1
```

태그를 올리면 GitHub Actions가 APK와 PC 설치 파일을 만들어 Releases에 올립니다.
Actions 탭에서 `Run workflow`로 직접 돌려도 됩니다(이때는 Releases 대신 Artifacts에 올라감).

### APK 서명 키 (중요)

같은 키로 서명해야 새 APK를 기존 앱 위에 덮어 설치할 수 있고, 덮어 설치해야 앱 안의 데이터가 남습니다.
저장소 Settings › Secrets and variables › Actions에 다음 4개를 넣어 두세요.

| 이름 | 값 |
|---|---|
| `KEYSTORE_BASE64` | `base64 -w0 kkukkkuk-release.keystore` 결과 |
| `KEYSTORE_PASSWORD` | 키스토어 비밀번호 |
| `KEY_ALIAS` | `kkukkkuk` |
| `KEY_PASSWORD` | 키 비밀번호 (키스토어 비밀번호와 같음) |

키스토어 파일과 비밀번호는 저장소에 올리지 말고 따로 안전하게 보관하세요. 잃어버리면 이후 버전은 기존 앱을 지우고 새로 설치해야 합니다.
Secrets가 없으면 디버그 서명 APK가 만들어지고, 빌드마다 서명이 달라질 수 있습니다.

## 직접 실행·빌드

필요한 것: Node.js 24 이상.

```bash
npm install
npm run dev            # 브라우저에서 개발 (http://localhost:5173)
npx vite build         # 앱용 웹 빌드 → dist/
```

Android (Android Studio + JDK 21 필요)

```bash
npx vite build && npx cap sync android
npx cap open android   # Android Studio에서 Build › Build APK(s)
```

PC (Rust + 각 OS의 빌드 도구 필요 — Windows는 Visual Studio Build Tools, macOS는 Xcode Command Line Tools)

```bash
npx tauri dev          # PC 창으로 실행
npx tauri build        # 설치 파일 생성 (src-tauri/target/release/bundle)
```

## 구조

```
src/
  App.tsx            화면 스택·뒤로가기(브라우저·Android 하드웨어 키)·알림
  ui.tsx             공통 컴포넌트 (버튼·칩·태그·입력·드롭다운·토글·체크·시트·대화상자)
  styles.css         디자인 토큰 (Figma 스타일 가이드 색상·글꼴 크기)
  screens/           화면 (홈, 새 여행 4단계, 캐리어 설정, 패킹, 물건 등록, 비교, 조회, 무게 예측, 추천, 스토리, 알림, 설정)
  data.ts            물건 데이터베이스(추정값)·추천 규칙·규정 예시 데이터
  packing.ts         칸 구조·부피/무게 계산·자동 배치·날짜 비교
  store.tsx          IndexedDB 저장
  platform.ts        카메라·외부 링크·백업·기기 알림 (웹/Android/PC 분기)
  assets/            Figma에서 추출한 이미지 (캐리어 18종, 3D 아이콘, 고양이 일러스트)
android/             Capacitor Android 프로젝트
src-tauri/           Tauri PC 앱 프로젝트
.github/workflows/   자동 빌드 (android.yml, desktop.yml, web.yml)
```

## 데이터

- 모든 데이터는 기기 안(IndexedDB)에만 저장됩니다. 서버로 보내지 않습니다.
- 설정 › 백업 내보내기/가져오기로 다른 기기에 옮길 수 있습니다.
- 무게·크기·부피는 물건 데이터베이스의 일반적인 제품 기준 **추정값**입니다.
- 기내 반입 규정은 **예시 데이터**이며 실제 규정 데이터와 연결되어 있지 않습니다.
