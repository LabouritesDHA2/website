// Add background to navbar on scroll
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Pricing Toggle Logic
const pricingSwitch = document.getElementById('pricing-switch');
const individualLabel = document.getElementById('monthly-label');
const officeLabel = document.getElementById('annually-label');
const individualView = document.getElementById('individual-view');
const officeView = document.getElementById('office-view');

if (pricingSwitch) {
    pricingSwitch.addEventListener('change', () => {
        if (pricingSwitch.checked) {
            officeLabel.classList.add('active');
            individualLabel.classList.remove('active');
            officeView.classList.add('active');
            individualView.classList.remove('active');
        } else {
            individualLabel.classList.add('active');
            officeLabel.classList.remove('active');
            individualView.classList.add('active');
            officeView.classList.remove('active');
        }
    });
}

/*
 * Supabase client is provided by js/supabaseClient.js (loaded before this file).
 * That file defines the global `supabaseClient`. We reference it here so we
 * don't duplicate the config in two places.
 */
if (typeof supabaseClient === 'undefined' || !supabaseClient) {
    console.error('supabaseClient not found. Ensure js/supabaseClient.js is loaded before script.js');
}

// Form Submission Logic
document.addEventListener('DOMContentLoaded', () => {
    const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxeAiDOHK-9Uttsflyqgp89BcGFwkOSVsMpLmqqvZa4cWJ5bs2QOSi2ezllRdjQ1DcK/exec';

    const leadForm = document.getElementById('lead-form');
    const formMessage = document.getElementById('form-message');

    if (leadForm) {
        const submitBtn = leadForm.querySelector('button[type="submit"]');

        leadForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            submitBtn.disabled = true;
            const originalBtnText = submitBtn.innerText;
            submitBtn.innerText = 'Sending...';
            formMessage.innerText = '';
            formMessage.className = 'form-message';

            const formData = new FormData(leadForm);
            const data = {};
            formData.forEach((value, key) => { if (value) data[key] = value; });
            data._token = 'lb-frm-9xQp2026';

            try {
                const res = await fetch(APPS_SCRIPT_URL, {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                const result = await res.json();

                if (!result.success) throw new Error(result.error || 'Submission failed');

                formMessage.innerText = "Thank you for choosing Labourites. We'll get back to you shortly!";
                formMessage.className = 'form-message success';
                leadForm.reset();
            } catch (err) {
                formMessage.innerText = 'Oops! Something went wrong. Please try again or call us directly.';
                formMessage.className = 'form-message error';
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerText = originalBtnText;
            }
        });
    }
});

// FAQ Accordion Logic
document.addEventListener('DOMContentLoaded', () => {
    const faqQuestions = document.querySelectorAll('.faq-question');

    faqQuestions.forEach(question => {
        question.addEventListener('click', () => {
            const item = question.closest('.faq-item');
            const isOpen = item.classList.contains('active');
            const answer = question.nextElementSibling;

            // Close all other open items
            document.querySelectorAll('.faq-item').forEach(i => {
                i.classList.remove('active');
                i.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
                i.querySelector('.faq-answer').classList.remove('open');
            });

            // Toggle current item
            if (!isOpen) {
                item.classList.add('active');
                question.setAttribute('aria-expanded', 'true');
                answer.classList.add('open');
            }
        });
    });
});

// Mobile Navigation Drawer
document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (!toggle || !navLinks) return;

    // Insert backdrop element
    const backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);

    const openMenu = () => {
        toggle.classList.add('active');
        navLinks.classList.add('open');
        backdrop.classList.add('active');
        toggle.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
        toggle.classList.remove('active');
        navLinks.classList.remove('open');
        backdrop.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    };

    toggle.addEventListener('click', () => {
        if (navLinks.classList.contains('open')) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    backdrop.addEventListener('click', closeMenu);

    // Close when any nav link is tapped
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', closeMenu);
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('open')) {
            closeMenu();
        }
    });
});


// Accessible homepage gallery slideshow
document.addEventListener('DOMContentLoaded', () => {
    const stage = document.querySelector('[data-hero-slideshow]');
    if (!stage) return;

    const layers = Array.from(stage.querySelectorAll('.hero-slide'));
    const count = stage.querySelector('[data-slide-count]');
    const toggle = stage.querySelector('[data-slide-toggle]');
    const prev = stage.querySelector('[data-slide-prev]');
    const next = stage.querySelector('[data-slide-next]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let slides = [];
    let activeLayer = 0;
    let activeIndex = 0;
    let timer = null;
    let manuallyPaused = false;
    let pointerPaused = false;
    let focusPaused = false;

    const updateToggle = () => {
        const running = Boolean(timer);
        toggle.setAttribute('aria-pressed', String(!running));
        toggle.setAttribute('aria-label', running ? 'Pause automatic photo rotation' : 'Start automatic photo rotation');
        toggle.innerHTML = running
            ? '<i class="fas fa-pause" aria-hidden="true"></i>'
            : '<i class="fas fa-play" aria-hidden="true"></i>';
    };

    const stopRotation = () => {
        if (timer) window.clearInterval(timer);
        timer = null;
        updateToggle();
    };

    const startRotation = () => {
        stopRotation();
        if (slides.length < 2 || manuallyPaused || pointerPaused || focusPaused || document.hidden) return;
        if (reducedMotion.matches) return;
        timer = window.setInterval(() => showSlide(activeIndex + 1), 6500);
        updateToggle();
    };

    const showSlide = (requestedIndex) => {
        if (slides.length < 2) return;
        const newIndex = (requestedIndex + slides.length) % slides.length;
        if (newIndex === activeIndex) return;
        const incomingLayer = 1 - activeLayer;
        const incoming = layers[incomingLayer];
        const slide = slides[newIndex];
        incoming.onload = () => {
            incoming.classList.add('is-active');
            layers[activeLayer].classList.remove('is-active');
            activeLayer = incomingLayer;
            activeIndex = newIndex;
            count.textContent = `${activeIndex + 1} / ${slides.length}`;
            incoming.onload = null;
            const preload = new Image();
            preload.src = slides[(activeIndex + 1) % slides.length].src;
        };
        incoming.onerror = () => { incoming.onload = null; incoming.onerror = null; };
        incoming.src = slide.src;
        incoming.alt = '';
    };

    fetch('/assets/gallery-images.json')
        .then(response => { if (!response.ok) throw new Error('Gallery image list unavailable'); return response.json(); })
        .then(items => {
            slides = items.filter(item => item && typeof item.src === 'string');
            if (slides.length < 2) return;
            const firstSource = new URL(layers[0].getAttribute('src'), window.location.href).pathname;
            const firstIndex = slides.findIndex(item => new URL(item.src, window.location.href).pathname === firstSource);
            activeIndex = firstIndex >= 0 ? firstIndex : 0;
            count.textContent = `${activeIndex + 1} / ${slides.length}`;
            startRotation();
        })
        .catch(() => { stage.classList.add('slideshow-unavailable'); });

    prev.addEventListener('click', () => { showSlide(activeIndex - 1); startRotation(); });
    next.addEventListener('click', () => { showSlide(activeIndex + 1); startRotation(); });
    toggle.addEventListener('click', () => {
        manuallyPaused = !manuallyPaused;
        if (manuallyPaused) stopRotation();
        else startRotation();
    });
    stage.addEventListener('mouseenter', () => { pointerPaused = true; stopRotation(); });
    stage.addEventListener('mouseleave', () => { pointerPaused = false; startRotation(); });
    stage.addEventListener('focusin', () => { focusPaused = true; stopRotation(); });
    stage.addEventListener('focusout', event => {
        if (!stage.contains(event.relatedTarget)) { focusPaused = false; startRotation(); }
    });
    document.addEventListener('visibilitychange', () => document.hidden ? stopRotation() : startRotation());
    reducedMotion.addEventListener?.('change', () => startRotation());
});
