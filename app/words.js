// Menu words. Anything without a translation falls back to English.
import { store } from './lib.js';
export const LANGS = [['en', 'English'], ['ko', '한국어'], ['zh', '中文'], ['es', 'Español']];
const W = {
  en: { market: 'Market', garden: 'Garden', compare: 'Compare', lights: 'Lights', more: 'More', settings: 'Settings', check: 'Check', paste: 'Paste a token address', hero: 'Look before you buy', lead: 'Open any Elysium token and see what a sale would really bring, who holds it and what to watch.' },
  ko: { market: '시장', garden: '내 정원', compare: '비교', lights: '신호등', more: '더보기', settings: '설정', check: '확인', paste: '토큰 주소 붙여넣기', hero: '사기 전에 먼저 확인하세요', lead: 'Elysium 토큰을 열어 실제로 팔면 얼마를 받는지, 누가 보유하는지, 무엇을 조심해야 하는지 확인하세요.' },
  zh: { market: '市场', garden: '我的花园', compare: '对比', lights: '信号灯', more: '更多', settings: '设置', check: '检查', paste: '粘贴代币地址', hero: '买之前先看清楚', lead: '打开任意 Elysium 代币，看看真正卖出能拿到多少、谁在持有、需要注意什么。' },
  es: { market: 'Mercado', garden: 'Jardín', compare: 'Comparar', lights: 'Semáforo', more: 'Más', settings: 'Ajustes', check: 'Revisar', paste: 'Pega la dirección del token', hero: 'Mira antes de comprar', lead: 'Abre cualquier token de Elysium y descubre cuánto recibirías al vender, quién lo tiene y qué vigilar.' },
};
export const lang = () => { const s = store.get('lang', null) ?? navigator.language.slice(0, 2); return W[s] ? s : 'en'; };
export const setLang = (v) => store.set('lang', v);
export const t = (k) => W[lang()][k] ?? W.en[k] ?? k;
