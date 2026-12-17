// Figma에서 추출한 이미지 에셋
import type { CaseColor, SuitcaseType, Theme } from './types';
const caseImgs = import.meta.glob('./assets/case/*.png', { eager: true, import: 'default' }) as Record<string, string>;
const threeD = import.meta.glob('./assets/3d/*.png', { eager: true, import: 'default' }) as Record<string, string>;
import heroCat from './assets/img/hero-cat.png';
import caseOpen from './assets/img/case-open.png';
import caseOpenShell from './assets/img/case-open-shell.png';
import loadingBg from './assets/img/loading-bg.png';
import spinner from './assets/img/spinner.png';
import catSleep from './assets/img/cat-sleep.png';
import stampBlack from './assets/img/stamp-black.png';
import stampLime from './assets/img/stamp-lime.png';
import heroVideo from './assets/video/hero-cat.mp4';
import heroPoster from './assets/video/hero-cat-poster.jpg';
import loadingVideo from './assets/video/loading-cat.mp4';
import loadingPoster from './assets/video/loading-cat-poster.jpg';

export const IMG = { heroCat, caseOpen, caseOpenShell, loadingBg, spinner, catSleep, stampBlack, stampLime, heroVideo, heroPoster, loadingVideo, loadingPoster };

export const closedCase = (type: SuitcaseType, color: CaseColor) => caseImgs[`./assets/case/${type === 'front' ? 'front' : 'clam'}-${color}.png`];
export const openCase = (type: SuitcaseType) => (type === 'front' ? caseOpenShell : caseOpen);
export const icon3d = (name: 'cat' | 'paw' | 'plane' | 'shopping' | 'work' | 'hospital' | 'activity' | 'mount' | 'camera' | 'long' | 'rest' | 'camping' | 'tour') => threeD[`./assets/3d/${name}.png`];

const THEME_ICON: Record<Theme, Parameters<typeof icon3d>[0]> = {
  rest: 'rest', tour: 'tour', shopping: 'shopping', business: 'work', activity: 'activity', camping: 'camping', hiking: 'mount', long: 'long', medical: 'hospital', etc: 'paw',
};
export const themeIcon = (t: Theme) => icon3d(THEME_ICON[t]);
