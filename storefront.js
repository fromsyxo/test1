const header = document.querySelector('header');
const banner = document.querySelector('.top-banner');

function syncHeader() {
    header.style.setProperty('--header-top', `${Math.max(0, banner.getBoundingClientRect().bottom)}px`);
    header.classList.toggle('is-scrolled', window.scrollY > 0);
}

window.addEventListener('scroll', syncHeader, { passive: true });
window.addEventListener('resize', syncHeader);
window.addEventListener('pageshow', syncHeader);
syncHeader();

const categories = [
    ['스킨케어', [
        ['best-2.png', '제로 모공 케어 세트'],
        ['best-3.png', '콜라겐 탄력 케어 세트'],
        ['best-4.png', '에이지알 글로우 세럼'],
        ['best-6.png', '핑크 데일리 케어 세트'],
    ]],
    ['디바이스', [
        ['best-1.png', '[에이지알] 부스터 프로 X2', '329,000원'],
        ['best-2-1.png', '[에이지알] 부스터 프로', null, true],
        ['event-3.png', '[에이지알] 페이스 디바이스', null, true],
        ['new-1.png', '[에이지알] 부스터 디바이스', null, true],
    ]],
    ['메이크업', []],
];
const productSlideIndices = categories.flatMap(([, products], index) => products.length ? [index] : []);


const best = document.querySelector('.section1');
const tabList = best.querySelector('.best-tabs');
const track = best.querySelector('.best-track');
const viewport = best.querySelector('.best-viewport');
const rail = best.querySelector('.best-rail');
const playback = best.querySelector('.best-playback');
const status = best.querySelector('.best-status');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;
let playing = !motion.matches;
let hovering = false;
let visible = false;
let timer;
let swipe;

function button(text) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = text;
    return control;
}

function makeCard([file, name, price, inset]) {
    const card = document.createElement('article');
    card.className = 'item';
    card.innerHTML = '<div class="img-box"><span class="best-image-fallback" hidden>상품 이미지를 불러올 수 없습니다.</span></div><div class="text-box"><b></b></div>';
    card.querySelector('b').textContent = name;
    if (price) {
        const text = document.createElement('p');
        text.textContent = price;
        card.querySelector('.text-box').append(text);
    }
    const image = new Image();
    image.alt = '';
    if (inset) image.className = 'best-image-inset';
    image.addEventListener('error', () => {
        image.remove();
        card.querySelector('.best-image-fallback').hidden = false;
    }, { once: true });
    card.querySelector('.img-box').append(image);
    image.src = `img/${file}`;
    return card;
}

const slides = categories.map(([name, products], index) => {
    const tab = button(name);
    tab.id = `best-tab-${index}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `best-panel-${index}`);
    tab.addEventListener('click', () => showManually(index));
    tabList.append(tab);

    const panel = document.createElement('div');
    panel.className = 'best-panel';
    panel.id = `best-panel-${index}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    if (products.length) panel.tabIndex = 0;
    panel.append(...products.map(makeCard));
    track.append(panel);

    const marker = products.length ? button('') : null;
    if (marker) {
        marker.setAttribute('aria-label', `${name} 슬라이드 보기`);
        marker.setAttribute('aria-controls', panel.id);
        marker.addEventListener('click', () => showManually(index));
        rail.append(marker);
    }
    return { tab, panel, marker };
});

function show(index, announce = false) {
    active = (index + slides.length) % slides.length;
    track.style.setProperty('--best-shift', `${-100 * active}%`);
    const position = productSlideIndices.indexOf(active);
    best.dataset.empty = String(position === -1);
    if (position !== -1) {
        rail.style.setProperty('--best-progress', `${(100 - 300 / 696 * 100) * position / Math.max(1, productSlideIndices.length - 1)}%`);
    }
    slides.forEach(({ tab, panel, marker }, current) => {
        const selected = current === active;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panel.inert = !selected;
        panel.setAttribute('aria-hidden', String(!selected));
        marker?.setAttribute('aria-current', String(selected));
    });
    if (announce && position !== -1) {
        status.textContent = `${categories[active][0]} · ${position + 1} / ${productSlideIndices.length}`;
    }
}

function stepToProduct(direction) {
    const count = productSlideIndices.length;
    const position = productSlideIndices.indexOf(active);
    return productSlideIndices[(position + direction + count) % count];
}

function syncPlayback() {
    window.clearInterval(timer);
    playback.classList.toggle('is-paused', !playing);
    playback.setAttribute('aria-label', playing ? '자동 재생 일시정지' : '자동 재생 시작');
    if (playing && visible && !hovering && !document.hidden) {
        timer = window.setInterval(() => show(stepToProduct(1)), 6500);
    }
}

function showManually(index, announce = false) {
    playing = false;
    syncPlayback();
    show(index, announce);
}

tabList.addEventListener('keydown', (event) => {
    const target = {
        ArrowLeft: active - 1,
        ArrowRight: active + 1,
        Home: 0,
        End: slides.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    showManually(target);
    slides[active].tab.focus();
});

best.querySelectorAll('[data-slide-step]').forEach((control) => {
    control.addEventListener('click', () => showManually(stepToProduct(Number(control.dataset.slideStep)), true));
});
playback.addEventListener('click', () => {
    playing = !playing;
    syncPlayback();
});
viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
viewport.addEventListener('pointerup', (event) => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        showManually(stepToProduct(dx < 0 ? 1 : -1), true);
    }
});
viewport.addEventListener('pointercancel', () => { swipe = undefined; });
best.addEventListener('focusin', (event) => {
    if (event.target === playback) return;
    playing = false;
    syncPlayback();
});
best.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovering = true;
    syncPlayback();
});
best.addEventListener('pointerleave', () => {
    hovering = false;
    syncPlayback();
});
document.addEventListener('visibilitychange', syncPlayback);
motion.addEventListener('change', () => {
    if (motion.matches) {
        playing = false;
        syncPlayback();
    }
});

show(0);
syncPlayback();
new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
}).observe(viewport);
