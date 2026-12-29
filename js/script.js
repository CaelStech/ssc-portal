const button = document.querySelector('.nav-toggle');
const nav = document.querySelector('.main-nav');

if (button && nav) {
    button.addEventListener('click', function () {
        const isOpen = nav.classList.toggle('is-open');
        button.setAttribute('aria-expanded', String(isOpen));
        button.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });
}

/* ---------- SITE-WIDE SCROLL PROGRESS & REVEAL ANIMATIONS ---------- */
(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Scroll progress bar at the top of every page
    const progressWrap = document.createElement('div');
    progressWrap.className = 'scroll-progress';
    progressWrap.setAttribute('aria-hidden', 'true');
    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress__bar';
    progressWrap.appendChild(progressBar);
    document.body.appendChild(progressWrap);

    const updateScrollProgress = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
        progressBar.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress, { passive: true });
    updateScrollProgress();

    if (prefersReduced || !('IntersectionObserver' in window)) return;

    // 2. Staggered scroll-reveal observer
    const REVEAL_SELECTOR = [
        '.card',
        '.officer',
        '.event',
        '.suggest-box',
        '.stat',
        '.closing-line',
        '.section-head',
        '.adviser',
        '.access-note',
        '.closing-note',
        '.suggestion-card'
    ].join(', ');

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        },
        { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    );

    const registerElements = (root = document) => {
        const nodes = root.querySelectorAll
            ? [...root.querySelectorAll(REVEAL_SELECTOR)]
            : [];
        nodes.forEach((el, index) => {
            if (el.dataset.sscRevealInit) return;
            el.dataset.sscRevealInit = 'true';
            el.classList.add('ssc-reveal');
            el.style.setProperty('--reveal-delay', `${Math.min((index % 6) * 70, 350)}ms`);
            observer.observe(el);
        });
    };

    registerElements(document);

    // 3. Observe dynamically inserted cards (from Supabase)
    const mutationObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType !== 1) return;
                if (node.matches && node.matches(REVEAL_SELECTOR) && !node.dataset.sscRevealInit) {
                    node.dataset.sscRevealInit = 'true';
                    node.classList.add('ssc-reveal');
                    observer.observe(node);
                }
                registerElements(node);
            });
        });
    });

    mutationObserver.observe(document.body, { childList: true, subtree: true });
})();


