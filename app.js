import { games } from './games.js?v=daredraw2';

const grid = document.querySelector('#game-grid');
const filters = document.querySelector('#filters');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
let selected = 'All';
const categories = ['All', ...new Set(games.map(game => game.category))];
const peopleIcon = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="7" cy="6" r="2.5"/><path d="M2 16v-2a5 5 0 0 1 10 0v2M13 4a2.5 2.5 0 0 1 0 5m1 3a4 4 0 0 1 4 4"/></svg>';
const art = {
  scores: '<div class="scores-scene" aria-hidden="true"><span class="score-dot">●</span><div class="mini-score-sheet"><span>THE SCORE SHEET</span><div><i>01</i><small>PLAYER ONE</small><b>36</b></div><div><i>02</i><small>PLAYER TWO</small><b>24</b></div><span>EVERY POINT COUNTS.</span></div><span class="score-letter">S<small>1</small></span><span class="art-side-note">REAL TILES. GOOD COMPANY.</span></div>',
  xo: '<div class="xo-scene" aria-hidden="true"><span class="scene-circle circle-one"></span><span class="scene-circle circle-two"></span><div class="xo-board"><span class="x">×</span><span class="o">○</span><span></span><span class="o">○</span><span class="x">×</span><span></span><span></span><span class="o">○</span><span class="x">×</span></div><span class="art-side-note">YOUR MOVE.</span></div>',
  dare: '<div class="cards-scene" aria-hidden="true"><div class="felt-outline"></div><span class="felt-suit">♣</span><div class="playing-card face-ace"><span>7<small>7</small></span><b>7</b><span>7<small>7</small></span></div><div class="playing-card face-king"><span>!<small>✦</small></span><b>!</b><span>!<small>✦</small></span></div><div class="playing-card face-queen"><span>3<small>3</small></span><b>3</b><span>3<small>3</small></span></div><span class="art-side-note">DARE OR DRAW TWO.</span></div>',
  cards: '<div class="cards-scene" aria-hidden="true"><div class="felt-outline"></div><span class="felt-suit">♣</span><div class="playing-card face-ace"><span>A<small>♠</small></span><b>♠</b><span>A<small>♠</small></span></div><div class="playing-card face-king"><span>K<small>♦</small></span><b>K</b><span>K<small>♦</small></span></div><div class="playing-card face-queen"><span>Q<small>♥</small></span><b>Q</b><span>Q<small>♥</small></span></div><span class="art-side-note">ACE TO QUEEN.</span></div>',
};

function render() {
  filters.innerHTML = categories.map(category => `<button type="button" data-category="${escape(category)}" aria-pressed="${selected === category}">${escape(category)}<span>${category === 'All' ? games.length : games.filter(game => game.category === category).length}</span></button>`).join('');
  filters.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    selected = button.dataset.category;
    render();
    [...filters.querySelectorAll('button')].find(item => item.dataset.category === selected)?.focus({ preventScroll: true });
  }));
  const visible = games.filter(game => selected === 'All' || selected === game.category);
  grid.classList.toggle('three-items', visible.length >= 3);
  grid.innerHTML = visible.map(game => {
    const url = new URL(game.url);
    if (url.protocol !== 'https:') throw new Error('Game links must use HTTPS.');
    return `<article class="game-card ${['cards','dare'].includes(game.artwork) ? 'card-game' : 'board-game'}" data-game="${escape(game.id)}"><a href="${escape(url.href)}" class="game-art-link" aria-label="${escape(game.action || `Play ${game.name}`)}" target="_blank" rel="noopener noreferrer"><div class="game-art">${art[game.artwork] || `<div class="generic-art" aria-hidden="true">${escape(game.name)}</div>`}<span class="play-badge"><span></span> ${escape(game.badge || 'PLAY ONLINE')}</span></div></a><div class="game-body"><span class="game-label">${escape(game.label)}</span><div class="game-title"><h3>${escape(game.name)}</h3><span class="game-type">${escape(game.category)}</span></div><p class="game-tagline">${escape(game.tagline)}</p><p class="game-description">${escape(game.description)}</p><div class="game-meta"><span>${peopleIcon}${escape(game.players)}</span><span>${escape(game.detail)}</span></div><a class="play-button" href="${escape(url.href)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(game.action || `Play ${game.name}`)} in a new tab">${escape(game.action || `Play ${game.name}`)}<span aria-hidden="true">↗</span></a></div></article>`;
  }).join('');
}

document.querySelector('#game-count').textContent = games.length;
document.querySelector('#shelf-number').textContent = games.length ? `01—${String(games.length).padStart(2, '0')}` : '00';
render();
