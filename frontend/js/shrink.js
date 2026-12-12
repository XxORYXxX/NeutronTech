// Shrink - Add or remove the shrink class on the header based on scroll position
// The header is sticky, so shrinking it (220px -> 110px) shortens the page and the
// browser shifts scrollY by about the same amount. A single threshold made it bounce
// between both states, so we use two thresholds separated by more than that height
// difference (hysteresis) and only evaluate once per frame.
const header = document.getElementById('header');

const EXPAND_AT = 20; // Expands only when back near the top

let ticking = false;
let expandTimer = null;

function endExpanding() {
    clearTimeout(expandTimer);
    header.classList.remove('expanding');
}

header.addEventListener('transitionend', (e) => {
    if (e.target === header && e.propertyName === 'height' && !header.classList.contains('shrink')) {
        endExpanding();
    }
});

function updateHeader() {
    const y = window.scrollY;
    const isShrunk = header.classList.contains('shrink');
    // Shrink threshold = full header height (220px desktop, 300px mobile) + margin,
    // so the scroll shift caused by shrinking can never drop us below EXPAND_AT
    // Read from the --header-full CSS variable instead of offsetHeight, because the
    // height is animated and would report an intermediate value mid-transition
    const fullHeight = parseFloat(getComputedStyle(header).getPropertyValue('--header-full')) || 300;
    const shrinkAt = fullHeight + EXPAND_AT;

    if (!isShrunk && y > shrinkAt) {
        endExpanding();
        header.classList.add('shrink');
    } else if (isShrunk && y < EXPAND_AT) {
        // Grid positions change instantly but the height animates, so the links and
        // subtitle would show up in their final place before the bar has grown.
        // Keep them hidden (.expanding) until the height transition ends.
        header.classList.add('expanding');
        header.classList.remove('shrink');
        clearTimeout(expandTimer);
        expandTimer = setTimeout(endExpanding, 400); // Fallback if transitionend doesn't fire
    }
    ticking = false;
}

window.addEventListener('scroll', () => {
    if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateHeader);
    }
}, { passive: true });

updateHeader(); // Correct state when the page loads already scrolled (e.g. reload)
