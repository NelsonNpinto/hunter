import {Dimensions, PixelRatio, Platform} from 'react-native';

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get('screen');

export const isTablet: boolean = (Platform as any).isPad === true || SCREEN_WIDTH >= 768;

const BASE_WIDTH = isTablet ? 834 : 390;
const BASE_HEIGHT = isTablet ? 1194 : 844;

export const wp = (percent: number): number => (SCREEN_WIDTH * percent) / 100;
export const hp = (percent: number): number => (SCREEN_HEIGHT * percent) / 100;

const widthScale = SCREEN_WIDTH / BASE_WIDTH;
const heightScale = SCREEN_HEIGHT / BASE_HEIGHT;
const scale = Math.min(widthScale, heightScale);

export const rs = (size: number): number =>
  Math.round(PixelRatio.roundToNearestPixel(size * widthScale));

export const rf = (size: number): number => {
  const ratio = isTablet ? 1.18 : 1;
  return Math.round(PixelRatio.roundToNearestPixel(size * ratio));
};

export const rp = (size: number): number => (isTablet ? size * 1.3 : size);

export const SCREEN_W = SCREEN_WIDTH;
export const SCREEN_H = SCREEN_HEIGHT;

export const CONTENT_MAX_WIDTH = isTablet ? 800 : SCREEN_WIDTH;
export const HORIZONTAL_PADDING = isTablet ? 32 : 24;
export const ICON_BTN_SIZE = isTablet ? 50 : 40;
export const NAV_BTN_SIZE = isTablet ? 68 : 57;
export const CARD_RADIUS = isTablet ? 28 : 24;
