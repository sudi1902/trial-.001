/* ============================================
   WELLNEST AESTHETICS - Interactions & Animations
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

    // --- Preloader ---
    const preloader = document.getElementById('preloader');
    window.addEventListener('load', () => {
        setTimeout(() => {
            preloader.classList.add('hidden');
        }, 800);
    });

    // Fallback: hide preloader after 3s regardless
    setTimeout(() => {
        preloader.classList.add('hidden');
    }, 3000);

    // --- Navbar scroll behavior ---
    const navbar = document.getElementById('navbar');
    let lastScroll = 0;

    function handleNavScroll() {
        const scrollY = window.scrollY;
        if (scrollY > 80) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        lastScroll = scrollY;
    }

    window.addEventListener('scroll', handleNavScroll, { passive: true });
    handleNavScroll();

    // --- Mobile Menu ---
    const navToggle = document.getElementById('nav-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link, .mobile-cta');

    navToggle.addEventListener('click', () => {
        navToggle.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
    });

    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            navToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    // --- Smooth scroll for anchor links ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (targetId === '#') return;
            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                const offsetTop = target.getBoundingClientRect().top + window.scrollY - 80;
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });

    // --- Scroll Reveal (IntersectionObserver) ---
    const revealElements = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -60px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // --- Parallax effect on image break ---
    const parallaxImage = document.querySelector('.parallax-image');
    const imageBreak = document.querySelector('.image-break');

    if (parallaxImage && imageBreak) {
        function updateParallax() {
            const rect = imageBreak.getBoundingClientRect();
            const windowHeight = window.innerHeight;

            if (rect.top < windowHeight && rect.bottom > 0) {
                const progress = (windowHeight - rect.top) / (windowHeight + rect.height);
                const translateY = (progress - 0.5) * 80;
                parallaxImage.style.transform = `translateY(${translateY}px)`;
            }
        }

        window.addEventListener('scroll', updateParallax, { passive: true });
        updateParallax();
    }

    // --- Staggered reveal for service cards ---
    const serviceCards = document.querySelectorAll('.service-card.reveal-up');

    const serviceObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                // Add delay based on position within the grid
                const allCards = Array.from(serviceCards);
                const index = allCards.indexOf(entry.target);
                const row = Math.floor(index / 3);
                const col = index % 3;
                const delay = (row * 100) + (col * 150);

                setTimeout(() => {
                    entry.target.classList.add('revealed');
                }, delay);

                serviceObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
    });

    serviceCards.forEach(card => serviceObserver.observe(card));

    // --- Staggered reveal for testimonial cards ---
    const testimonialCards = document.querySelectorAll('.testimonial-card.reveal-up');

    const testimonialObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const allCards = Array.from(testimonialCards);
                const index = allCards.indexOf(entry.target);
                setTimeout(() => {
                    entry.target.classList.add('revealed');
                }, index * 150);
                testimonialObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
    });

    testimonialCards.forEach(card => testimonialObserver.observe(card));

    // --- Contact Form Handling ---
    const contactForm = document.getElementById('contact-form');

    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const btn = contactForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;

            btn.textContent = 'Sending...';
            btn.disabled = true;
            btn.style.opacity = '0.7';

            // Simulate form submission
            setTimeout(() => {
                btn.textContent = 'Thank You!';
                btn.style.background = '#6B8F71';

                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.disabled = false;
                    btn.style.opacity = '1';
                    btn.style.background = '';
                    contactForm.reset();
                }, 2500);
            }, 1200);
        });
    }

    // --- Gallery Duplication for Infinite Scroll ---
    const galleryTrack = document.querySelector('.gallery-track');
    if (galleryTrack) {
        const items = galleryTrack.innerHTML;
        galleryTrack.innerHTML = items + items;
    }

    // --- Cursor glow effect on hero (desktop only) ---
    const hero = document.querySelector('.hero');
    if (hero && window.matchMedia('(min-width: 769px)').matches) {
        const glowEl = document.createElement('div');
        glowEl.style.cssText = `
            position: absolute;
            width: 400px;
            height: 400px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(200,168,124,0.08) 0%, transparent 70%);
            pointer-events: none;
            z-index: 1;
            transform: translate(-50%, -50%);
            transition: opacity 0.3s;
            opacity: 0;
        `;
        hero.appendChild(glowEl);

        hero.addEventListener('mousemove', (e) => {
            const rect = hero.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            glowEl.style.left = x + 'px';
            glowEl.style.top = y + 'px';
            glowEl.style.opacity = '1';
        });

        hero.addEventListener('mouseleave', () => {
            glowEl.style.opacity = '0';
        });
    }

});
