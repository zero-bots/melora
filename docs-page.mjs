import { docsPage, wireDocs } from './docs-kit.mjs';
import pages from './docs-text.mjs';
import { rings } from './logo.mjs';
const main = document.querySelector('#docs'), show = () => { const id = location.hash.split('/')[2]; main.innerHTML = docsPage(pages, id, {}); document.title = `${main.querySelector('h1').textContent}: Melora docs`; scrollTo(0, 0); };
rings(); wireDocs(pages); addEventListener('hashchange', () => { if (location.hash.startsWith('#/docs')) show(); }); show();
