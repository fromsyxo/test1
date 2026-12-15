const track = document.querySelector('#monokini-track');
const section = track.closest('.section1');
const viewport = track.parentElement;
const controls = section.querySelector('.sc1-controls');
const autoplay = controls.querySelector('[data-monokini="autoplay"]');
const progress = controls.querySelector('.sc1-progress');
const status = section.querySelector('[role="status"]');
const cards = Array.from(track.children);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let playing = !reducedMotion.matches;
let inView = false;
let hovered = false;
let moving = false;
let timer;
let gesture;

function schedule() {
    clearTimeout(timer);
    if (playing && inView && !hovered && !moving && !gesture && !document.hidden) {
        timer = setTimeout(() => move(1), 5000);
    }
}

function setPlaying(value) {
    playing = value;
    autoplay.setAttribute('aria-pressed', String(value));
    schedule();
}

async function move(direction, announce = false) {
    if (moving) return;
    moving = true;
    schedule();

    const first = track.firstElementChild;
    const last = track.lastElementChild;
    const incoming = direction > 0 ? first : last;
    const step = track.children[1].offsetLeft - first.offsetLeft;

    if (!reducedMotion.matches) {
        const copy = incoming.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        if (direction > 0) track.append(copy);
        else track.prepend(copy);

        const shift = `translateX(${-step}px)`;
        const origin = 'translateX(0)';
        const animation = track.animate(
            direction > 0 ? [origin, shift].map(transform => ({ transform }))
                : [shift, origin].map(transform => ({ transform })),
            { duration: 320, easing: 'ease', fill: 'both' },
        );
        try {
            await animation.finished;
        } finally {
            animation.cancel();
            copy.remove();
        }
    }

    if (direction > 0) track.append(first);
    else track.prepend(last);

    const index = cards.indexOf(track.firstElementChild);
    const position = `${cards.length}개 중 ${index + 1}번째`;
    progress.style.setProperty('--sc1-progress', `${index * 50 / (cards.length - 1)}%`);
    progress.setAttribute('aria-valuenow', String(index + 1));
    progress.setAttribute('aria-valuetext', position);
    if (announce) status.textContent = `${position}: ${track.firstElementChild.querySelector('.item-name').textContent.trim()}`;
    moving = false;
    schedule();
}

controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.monokini;
    if (action === 'autoplay') setPlaying(!playing);
    if (action === 'previous' || action === 'next') move(action === 'previous' ? -1 : 1, true);
});

controls.addEventListener('focusin', event => {
    if (event.target !== autoplay) setPlaying(false);
});
controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setPlaying(false);
    move(event.key === 'ArrowLeft' ? -1 : 1, true);
});

viewport.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') hovered = true;
    schedule();
});
viewport.addEventListener('pointerleave', () => {
    hovered = false;
    schedule();
});
viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    viewport.setPointerCapture(event.pointerId);
    schedule();
});
viewport.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(x) > 35 && Math.abs(x) > Math.abs(y)) {
        move(x < 0 ? 1 : -1, true);
    }
    schedule();
});
viewport.addEventListener('lostpointercapture', event => {
    if (gesture?.id !== event.pointerId) return;
    gesture = null;
    schedule();
});

for (const image of track.querySelectorAll('.item > .img-box img')) {
    const fallback = () => {
        const box = image.parentElement;
        box.classList.add('sc1-image-unavailable');
        box.textContent = '이미지를 불러올 수 없습니다.';
    };
    if (image.complete && !image.naturalWidth) fallback();
    else image.addEventListener('error', fallback, { once: true });
}

setPlaying(playing);
reducedMotion.addEventListener('change', event => {
    if (event.matches) setPlaying(false);
});
document.addEventListener('visibilitychange', schedule);
new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
}).observe(viewport);
