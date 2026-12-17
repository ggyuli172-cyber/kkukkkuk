import { createRoot } from 'react-dom/client';
import './styles.css';
import './screens.css';
import { App } from './App';

// 앱(APK·PC) 빌드는 글꼴을 함께 넣어 오프라인에서도 같은 모양으로 보이게 함
if (import.meta.env.MODE !== 'artifact') {
  import('@fontsource/noto-sans-kr/400.css');
  import('@fontsource/noto-sans-kr/500.css');
  import('@fontsource/noto-sans-kr/700.css');
}

createRoot(document.getElementById('root')!).render(<App />);
