// ============================================================================
// RAC DCP WEBSITE — CORE JAVASCRIPT LOGIC (script.js)
// ============================================================================
// 
// WHAT THIS FILE DOES:
// This is the primary JavaScript file for the Rotaract Club of Durgapur Central
// Presidency website. It manages core site interactions:
//   0. Cinematic Preloader & 0-100% Intro Counter (with fast-boot on mobile).
//   1. Responsive Navigation Bar, Hamburger Menu, & Accordion Dropdowns.
//   1.1 Hero Section Statement Carousel / Rotator.
//   2. Animated Number Counters (counting up project, member, and impact stats).
//   3. Staggered 3D Scroll Reveal for cards and section headings.
//   4. Dynamic Copyright Year in the footer.
//   5. Navigation Bar shadow activation upon scrolling.
//   6. Photo Gallery category filtering.
//   7. Full-screen Photo Gallery Lightbox viewer (with arrow keys and touch support).
//   8. Award & Achievement Lightbox viewer.
//   - People / Team tab switching with URL hash deep-linking (#members, #rotary).
//   - Quick notification panel toggle.
//   9. Circular Back-to-Top Dial & Scroll Progress Ring.
//   10. Interactive 3D Card Tilt & Mouse Glare (desktop fallback when motion.js is off).
//   11. Scroll Velocity Card Pitch Physics (desktop fallback).
//   12. Floating Section Minimap & Scroll Spy (highlights active section as you scroll).
// ============================================================================


// ============================================================================
// 0. CINEMATIC 0-100% PRELOADER & INTRO SCREEN
// ============================================================================
// Shows a branded 0-100% loading counter while assets load, then lifts the curtain.
// Includes intelligent speed-ups:
//   - Instantly dismissed if user prefers reduced motion.
//   - Remembers if visitor already saw the intro in this session (sessionStorage).
//   - Ultra-fast 150ms on low-end phones, 420ms on mobile, 1600ms on desktop.
// ============================================================================

(function initSitePreloader() {
    const preloader = document.getElementById("sitePreloader");
    const preloaderNumber = document.getElementById("preloaderNumber");
    const preloaderBar = document.getElementById("preloaderBar");
    const preloaderStatus = document.getElementById("preloaderStatus");

    // If preloader elements don't exist on this page, exit immediately
    if (!preloader || !preloaderNumber || !preloaderBar) {
        document.body.classList.remove("preloader-active");
        return;
    }

    // Fast-boot check 1: If user enabled reduced-motion or fast-boot class
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.classList.contains("racdcp-fast-boot")) {
        preloader.style.display = "none";
        document.body.classList.remove("preloader-active");
        return;
    }

    // Fast-boot check 2: Skip preloader if visitor already saw it during this browser session
    try {
        if (sessionStorage.getItem("racdcp-intro-seen")) {
            preloader.style.display = "none";
            document.body.classList.remove("preloader-active");
            return;
        }
    } catch (e) {}

    // Mark as seen so refreshing or opening internal links won't show it again
    try {
        sessionStorage.setItem("racdcp-intro-seen", "1");
    } catch (e) {}

    // Device tier detection for optimal user experience:
    const isMobile = window.innerWidth < 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isLowEndDevice = (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
                           (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                           (navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType)));

    // Choose animation duration based on device power
    const duration = isLowEndDevice ? 150 : (isMobile ? 420 : 1600);
    const holdDelay = isMobile ? 50 : 150;
    const cleanupDelay = isMobile ? 400 : 900;

    let isCompleted = false;
    const startTime = performance.now();

    /**
     * Finish Preloader Animation
     * Snaps counter to 100%, plays fade-out transition, and removes lock on <body>
     */
    function finishPreloader() {
        if (isCompleted) return;
        isCompleted = true;

        preloaderNumber.textContent = "100";
        preloaderBar.style.width = "100%";
        if (preloaderStatus) preloaderStatus.textContent = "WELCOME TO RAC DCP";

        setTimeout(function () {
            preloader.classList.add("loaded");
            document.body.classList.remove("preloader-active");

            setTimeout(function () {
                preloader.style.display = "none";
            }, cleanupDelay);
        }, holdDelay);
    }

    // When the whole page finishes loading, accelerate to 100%
    if (document.readyState === "complete") {
        setTimeout(finishPreloader, Math.min(duration, 350));
    } else {
        window.addEventListener("load", function () {
            setTimeout(finishPreloader, Math.min(duration, 350));
        }, { once: true });
    }

    /**
     * Animation Step Loop: Counts up smoothly from 0 to 100
     */
    function step(timestamp) {
        if (isCompleted) return;
        const elapsed = timestamp - startTime;
        const t = Math.min(elapsed / duration, 1);

        // Smooth cubic easing curve
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const currentCount = Math.min(Math.round(eased * 100), 100);

        preloaderNumber.textContent = currentCount;
        preloaderBar.style.width = currentCount + "%";
        preloader.setAttribute("aria-valuenow", currentCount);

        // Update motivational status text at different stages
        if (preloaderStatus) {
            if (currentCount < 30) {
                preloaderStatus.textContent = "INITIALIZING EXPERIENCE...";
            } else if (currentCount < 70) {
                preloaderStatus.textContent = "CONNECTING YOUTH & COMMUNITY...";
            } else if (currentCount < 95) {
                preloaderStatus.textContent = "TOGETHER WE SERVE...";
            } else {
                preloaderStatus.textContent = "WELCOME TO RAC DCP";
            }
        }

        if (t < 1) {
            requestAnimationFrame(step);
        } else {
            finishPreloader();
        }
    }

    requestAnimationFrame(step);

    // Safety timeout: Never keep the user waiting longer than 3 seconds
    setTimeout(finishPreloader, isMobile ? 1200 : 3000);
})();


// ============================================================================
// 1. MOBILE NAVIGATION & DROPDOWNS
// ============================================================================
// Controls:
//   - The mobile hamburger button (☰ to ✕).
//   - Sliding the mobile navigation drawer in and out.
//   - Expanding and collapsing multi-level dropdown menus on mobile and desktop.
//   - Closing menus automatically when clicking outside or pressing Escape.
// ============================================================================

const menuToggle = document.querySelector(".menu-toggle");
const navMenu = document.querySelector(".nav-menu");

const MENU_ICON_SVG = '<svg class="icon menu-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
const CLOSE_ICON_SVG = '<svg class="icon menu-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

function setMenuToggleState(isOpen) {
    if (!menuToggle) return;
    menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    menuToggle.innerHTML = isOpen ? CLOSE_ICON_SVG : MENU_ICON_SVG;
}

if (menuToggle && navMenu) {

    // Toggle mobile menu drawer open/closed
    menuToggle.addEventListener("click", function () {
        const isOpen = navMenu.classList.toggle("active");
        setMenuToggleState(isOpen);

        if (!isOpen) {
            // Close any open mobile dropdowns
            document.querySelectorAll(".nav-item.has-dropdown.is-open").forEach(function (item) {
                item.classList.remove("is-open");
                const toggle = item.querySelector(".nav-dropdown-toggle");
                if (toggle) toggle.setAttribute("aria-expanded", "false");
            });
        }
    });

    // Close mobile menu automatically whenever a visitor clicks any navigation link
    const navLeafLinks = navMenu.querySelectorAll("a:not(.nav-dropdown-toggle)");

    navLeafLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            navMenu.classList.remove("active");
            setMenuToggleState(false);

            document.querySelectorAll(".nav-item.has-dropdown.is-open").forEach(function (item) {
                item.classList.remove("is-open");
                const toggle = item.querySelector(".nav-dropdown-toggle");
                if (toggle) toggle.setAttribute("aria-expanded", "false");
            });
        });
    });

    // Close menu when clicking the "Join Us" button
    const navCtaBtn = document.querySelector(".nav-cta-btn");
    if (navCtaBtn) {
        navCtaBtn.addEventListener("click", function () {
            navMenu.classList.remove("active");
            menuToggle.textContent = "☰";
            document.querySelectorAll(".nav-item.has-dropdown.is-open").forEach(function (item) {
                item.classList.remove("is-open");
                const toggle = item.querySelector(".nav-dropdown-toggle");
                if (toggle) toggle.setAttribute("aria-expanded", "false");
            });
        });
    }
}

// Dropdown interactions (mobile accordion tap & desktop keyboard/click-away)
(function initNavDropdowns() {
    const navItems = document.querySelectorAll(".nav-item.has-dropdown");

    navItems.forEach(function (item) {
        const toggle = item.querySelector(".nav-dropdown-toggle");
        const dropdown = item.querySelector(".nav-dropdown");
        if (!toggle || !dropdown) return;

        // Toggle dropdown on click (mobile accordion tap & desktop click)
        toggle.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            const isOpen = item.classList.contains("is-open");

            // Close other open dropdowns first (accordion behavior)
            navItems.forEach(function (other) {
                if (other !== item) {
                    other.classList.remove("is-open");
                    const otherToggle = other.querySelector(".nav-dropdown-toggle");
                    if (otherToggle) otherToggle.setAttribute("aria-expanded", "false");
                }
            });

            if (isOpen) {
                item.classList.remove("is-open");
                toggle.setAttribute("aria-expanded", "false");
            } else {
                item.classList.add("is-open");
                toggle.setAttribute("aria-expanded", "true");
            }
        });

        // Close dropdown and handle navigation smoothly without redundant page reloads
        dropdown.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function (e) {
                const href = link.getAttribute("href") || "";
                const currentPath = window.location.pathname;
                const currentFile = currentPath.split("/").pop() || "index.html";

                item.classList.remove("is-open");
                toggle.setAttribute("aria-expanded", "false");

                // Parse destination file and hash anchor (e.g. "index.html#about")
                const hashIndex = href.indexOf("#");
                const destFile = (hashIndex >= 0 ? href.substring(0, hashIndex) : href).trim();
                const hash = hashIndex >= 0 ? href.substring(hashIndex + 1) : "";

                const isCurrentPage = (!destFile || destFile === currentFile || destFile === currentPath || (currentFile === "index.html" && destFile === ""));

                if (isCurrentPage) {
                    if (hash) {
                        const targetEl = document.getElementById(hash);
                        if (targetEl) {
                            e.preventDefault();
                            targetEl.scrollIntoView({ behavior: "smooth" });
                            try { history.pushState(null, "", "#" + hash); } catch (_) {}
                            return;
                        }
                    } else {
                        e.preventDefault();
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        return;
                    }
                }
            });
        });

        // Keyboard navigation for dropdowns (Enter or Space or Down Arrow opens, Escape closes)
        toggle.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                if (!item.classList.contains("is-open")) {
                    e.preventDefault();
                    item.classList.add("is-open");
                    toggle.setAttribute("aria-expanded", "true");
                    const firstItem = dropdown.querySelector("a");
                    if (firstItem) firstItem.focus();
                }
            } else if (e.key === "Escape") {
                item.classList.remove("is-open");
                toggle.setAttribute("aria-expanded", "false");
                toggle.focus();
            }
        });

        item.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                item.classList.remove("is-open");
                toggle.setAttribute("aria-expanded", "false");
                toggle.focus();
            }
        });
    });

    // Close any open dropdowns when clicking anywhere outside
    document.addEventListener("click", function (e) {
        if (!e.target.closest(".nav-item.has-dropdown")) {
            navItems.forEach(function (item) {
                item.classList.remove("is-open");
                const toggle = item.querySelector(".nav-dropdown-toggle");
                if (toggle) toggle.setAttribute("aria-expanded", "false");
            });
        }
    });
})();


// ============================================================================
// 1.1 HERO STATEMENT ROTATOR
// ============================================================================
// Cycles through the club's motto statements in the hero banner every 3.5s.
// Pauses automatically when the user hovers their mouse so it's easy to read!
// ============================================================================

(function initHeroStatementRotator() {
    const carousel = document.getElementById("heroCarousel");
    if (!carousel) return;

    const slides = carousel.querySelectorAll(".hero-slide");
    const dots = carousel.querySelectorAll(".carousel-dot");
    if (!slides.length || !dots.length) return;

    let currentSlide = 0;
    let slideTimer = null;
    let isUserPaused = false;

    /**
     * Switch to a specific slide index
     */
    function goToSlide(index) {
        if (index < 0 || index >= slides.length) return;

        slides.forEach(function (slide, i) {
            if (i === index) {
                slide.classList.add("active");
            } else {
                slide.classList.remove("active");
            }
        });

        dots.forEach(function (dot, i) {
            if (i === index) {
                dot.classList.add("active");
            } else {
                dot.classList.remove("active");
            }
        });

        currentSlide = index;
    }

    /**
     * Advance to the next slide in sequence
     */
    function nextSlide() {
        if (isUserPaused) return;
        const next = (currentSlide + 1) % slides.length;
        goToSlide(next);
    }

    function startTimer() {
        clearInterval(slideTimer);
        slideTimer = setInterval(nextSlide, 3500); // Rotate every 3.5 seconds
    }

    // Dot indicators: Clicking any dot jumps straight to that slide
    dots.forEach(function (dot) {
        dot.addEventListener("click", function (e) {
            e.stopPropagation();
            const index = parseInt(dot.getAttribute("data-index"), 10);
            goToSlide(index);
            startTimer(); // Reset the timer
        });
    });

    // Pause rotation on mouse hover so visitors can read comfortably
    carousel.addEventListener("mouseenter", function () {
        isUserPaused = true;
    });
    carousel.addEventListener("mouseleave", function () {
        isUserPaused = false;
    });

    startTimer();
})();


// ============================================================================
// 2. ANIMATED IMPACT NUMBER COUNTERS
// ============================================================================
// Counts numbers upward when scrolled into view (e.g. 1500+ Lives Impacted).
// Note: When motion.js is active on high-end desktops, it uses 3D rolling odometers.
// This block serves as the rock-solid fallback for all devices!
// ============================================================================

const counters = document.querySelectorAll(".impact-number");

const counterObserver = new IntersectionObserver(
    function (entries, observer) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                return;
            }

            const counter = entry.target;
            const target = parseInt(counter.getAttribute("data-target"));
            let current = 0;
            const duration = 1500; // 1.5 seconds animation
            const startTime = performance.now();

            function updateCounter(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);

                // Smooth cubic deceleration easing curve
                const easedProgress = 1 - Math.pow(1 - progress, 3);
                current = Math.floor(target * easedProgress);
                counter.textContent = current.toLocaleString();

                if (progress < 1) {
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.textContent = target.toLocaleString();
                }
            }

            requestAnimationFrame(updateCounter);
            observer.unobserve(counter); // Run counter animation only once
        });
    },
    {
        threshold: 0.5 // Trigger when 50% of the counter box is visible
    }
);

// Only activate fallback counter if motion.js is not handling odometers
if (!(window.MOTION3D && window.MOTION3D.enabled)) {
    counters.forEach(function (counter) {
        counterObserver.observe(counter);
    });
}


// ============================================================================
// 3. 3D SCROLL REVEAL ANIMATIONS (STAGGERED PERSPECTIVE)
// ============================================================================
// When elements scroll into view, they glide up into position with a subtle
// staggered delay (e.g. card 1 appears, then card 2 80ms later, etc.).
// ============================================================================

const revealElements = document.querySelectorAll(
    (window.MOTION3D && window.MOTION3D.enabled)
        ? ".motion-owns-reveals"
        : ".section-heading, .project-card, .board-card, .achievement-card, " +
          ".contact-card, .event-card, .publication-card, .impact-card, .website-creator-card"
);

revealElements.forEach(function (element) {
    element.classList.add("scroll-reveal-3d");
});

const revealObserver = new IntersectionObserver(
    function (entries, observer) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                return;
            }

            const el = entry.target;
            const parent = el.parentElement;
            if (parent) {
                const siblings = Array.from(parent.children);
                const index = siblings.indexOf(el);
                if (index > 0) {
                    // Stagger delay between sibling cards
                    const delay = Math.min((index % 4) * 80, 320);
                    el.style.transitionDelay = `${delay}ms`;
                }
            }

            el.classList.add("is-revealed");
            observer.unobserve(el);

            setTimeout(function () {
                el.style.transitionDelay = "";
            }, 850);
        });
    },
    {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
    }
);

revealElements.forEach(function (element) {
    revealObserver.observe(element);
});


// ============================================================================
// 4. CURRENT YEAR IN FOOTER
// ============================================================================
// Keeps the copyright year up to date automatically
// ============================================================================

const footerYear = document.querySelector(".footer-bottom p");

if (footerYear) {
    const currentYear = new Date().getFullYear();
    footerYear.innerHTML = footerYear.innerHTML.replace("2026", currentYear);
}


// ============================================================================
// 5. NAVBAR SHADOW ON SCROLL
// ============================================================================
// Adds a subtle drop shadow to the navigation bar as soon as the user scrolls
// down more than 20 pixels, separating it cleanly from page content.
// ============================================================================

const navbar = document.querySelector(".navbar");

let navScrollTicking = false;
window.addEventListener("scroll", function () {
    if (!navbar || navScrollTicking) {
        return;
    }
    navScrollTicking = true;
    requestAnimationFrame(function () {
        const isScrolled = window.scrollY > 20;
        if (window.MOTION3D && window.MOTION3D.enabled) {
            navbar.classList.toggle("is-scrolled", isScrolled);
        } else {
            navbar.classList.toggle("is-scrolled", isScrolled);
            if (!isScrolled) {
                navbar.style.boxShadow = "none";
            } else {
                navbar.style.boxShadow = "0 8px 25px rgba(0, 0, 0, 0.08)";
            }
        }
        navScrollTicking = false;
    });
}, { passive: true });


// ============================================================================
// 6. PHOTO GALLERY FILTERS
// ============================================================================
// Filters photo gallery items by tag (All, Events, Projects, Community, etc.)
// ============================================================================

const galleryFilters = document.querySelectorAll(".gallery-filter");
const galleryItems = document.querySelectorAll(".gallery-item");

if (galleryFilters.length && galleryItems.length) {
    galleryFilters.forEach(function (filterButton) {
        filterButton.addEventListener("click", function () {
            const filter = filterButton.getAttribute("data-filter");

            // Update active state on filter buttons
            galleryFilters.forEach(function (button) {
                button.classList.remove("active");
            });
            filterButton.classList.add("active");

            // Show or hide matching gallery photos
            galleryItems.forEach(function (item) {
                if (filter === "all" || item.classList.contains(filter)) {
                    item.classList.remove("hidden");
                } else {
                    item.classList.add("hidden");
                }
            });
        });
    });
}


// ============================================================================
// 7. FULLSCREEN GALLERY LIGHTBOX
// ============================================================================
// Generates the lightbox overlay dynamically in JavaScript.
// Supports Previous / Next buttons, keyboard navigation (Left/Right arrow keys,
// Escape to close), and outside backdrop clicks.
// ============================================================================

if (document.querySelector(".gallery-item")) {
    const lightbox = document.createElement("div");
    lightbox.className = "gallery-lightbox";
    lightbox.innerHTML = `
        <button class="lightbox-close" type="button" aria-label="Close">&times;</button>
        <button class="lightbox-prev" type="button" aria-label="Previous">&#10094;</button>
        <div class="lightbox-content"><img src="" alt=""></div>
        <button class="lightbox-next" type="button" aria-label="Next">&#10095;</button>
    `;
    document.body.appendChild(lightbox);

    const lightboxImage = lightbox.querySelector(".lightbox-content img");
    const lightboxClose = lightbox.querySelector(".lightbox-close");
    const lightboxPrev = lightbox.querySelector(".lightbox-prev");
    const lightboxNext = lightbox.querySelector(".lightbox-next");

    let currentGalleryIndex = 0;

    /**
     * Get array of all gallery photos that are currently visible (not hidden by filter)
     */
    function getVisibleGalleryItems() {
        return Array.from(document.querySelectorAll(".gallery-item:not(.hidden)"));
    }

    /**
     * Display a specific image in the lightbox
     */
    function showLightboxImage(index) {
        const visibleItems = getVisibleGalleryItems();
        if (!visibleItems.length) return;
        currentGalleryIndex = index;
        const image = visibleItems[currentGalleryIndex].querySelector("img");
        if (!image) return;
        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt;
    }

    /**
     * Open the lightbox
     */
    function openLightbox(index) {
        showLightboxImage(index);
        lightbox.classList.add("active");
        document.body.classList.add("lightbox-open");
    }

    /**
     * Close the lightbox
     */
    function closeLightbox() {
        lightbox.classList.remove("active");
        document.body.classList.remove("lightbox-open");
    }

    /**
     * View previous photo
     */
    function showPreviousImage() {
        const visibleItems = getVisibleGalleryItems();
        if (!visibleItems.length) return;
        currentGalleryIndex = (currentGalleryIndex - 1 + visibleItems.length) % visibleItems.length;
        showLightboxImage(currentGalleryIndex);
    }

    /**
     * View next photo
     */
    function showNextImage() {
        const visibleItems = getVisibleGalleryItems();
        if (!visibleItems.length) return;
        currentGalleryIndex = (currentGalleryIndex + 1) % visibleItems.length;
        showLightboxImage(currentGalleryIndex);
    }

    // Attach click events to all gallery items
    document.querySelectorAll(".gallery-item").forEach(function (item) {
        item.addEventListener("click", function () {
            const visibleItems = getVisibleGalleryItems();
            const visibleIndex = visibleItems.indexOf(item);
            if (visibleIndex !== -1) {
                openLightbox(visibleIndex);
            }
        });
    });

    // Control buttons
    lightboxClose.addEventListener("click", function (event) {
        event.stopPropagation();
        closeLightbox();
    });

    lightboxPrev.addEventListener("click", function (event) {
        event.stopPropagation();
        showPreviousImage();
    });

    lightboxNext.addEventListener("click", function (event) {
        event.stopPropagation();
        showNextImage();
    });

    // Click outside photo to close
    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });

    // Keyboard controls (Escape, Left Arrow, Right Arrow)
    document.addEventListener("keydown", function (event) {
        if (!lightbox.classList.contains("active")) return;
        if (event.key === "Escape") closeLightbox();
        if (event.key === "ArrowLeft") showPreviousImage();
        if (event.key === "ArrowRight") showNextImage();
    });
}


// ============================================================================
// 8. ACHIEVEMENT & AWARD LIGHTBOX
// ============================================================================
// Displays awards and certificates in a clean, full-screen view upon clicking.
// Uses lazy DOM creation so that an empty image placeholder is not inserted
// into the DOM on initial page load, and enforces accessible modal focus trapping.
// ============================================================================

const achievementImages = document.querySelectorAll(".achievement-image img");

if (achievementImages.length > 0) {
    let achievementLightbox = null;
    let achievementLightboxImage = null;
    let achievementLightboxClose = null;
    let lastFocusedElement = null;

    function buildAchievementLightbox() {
        if (achievementLightbox) return;

        achievementLightbox = document.createElement("div");
        achievementLightbox.className = "achievement-lightbox";
        achievementLightbox.setAttribute("role", "dialog");
        achievementLightbox.setAttribute("aria-modal", "true");
        achievementLightbox.setAttribute("aria-label", "Award certificate preview");
        achievementLightbox.setAttribute("tabindex", "-1");
        achievementLightbox.innerHTML = `
            <button class="achievement-lightbox-close" type="button" aria-label="Close award preview">&times;</button>
            <div class="achievement-lightbox-content"></div>
        `;
        document.body.appendChild(achievementLightbox);

        achievementLightboxClose = achievementLightbox.querySelector(".achievement-lightbox-close");

        achievementLightboxClose.addEventListener("click", function (event) {
            event.stopPropagation();
            closeAchievementLightbox();
        });

        achievementLightbox.addEventListener("click", function (event) {
            if (event.target === achievementLightbox) {
                closeAchievementLightbox();
            }
        });
    }

    function openAchievementLightbox(image) {
        if (achievementLightbox && achievementLightbox.classList.contains("active")) return;
        lastFocusedElement = image.closest(".achievement-image") || document.activeElement;
        buildAchievementLightbox();

        const content = achievementLightbox.querySelector(".achievement-lightbox-content");
        if (!achievementLightboxImage) {
            achievementLightboxImage = document.createElement("img");
            content.appendChild(achievementLightboxImage);
        }

        const fullSrc = image.getAttribute("data-full") || image.getAttribute("src") || image.src;
        achievementLightboxImage.src = fullSrc;
        achievementLightboxImage.alt = image.alt || "Award certificate";

        achievementLightbox.classList.add("active");
        document.body.classList.add("lightbox-open");

        if (achievementLightboxClose) {
            achievementLightboxClose.focus();
        }
    }

    function closeAchievementLightbox() {
        if (!achievementLightbox || !achievementLightbox.classList.contains("active")) return;
        achievementLightbox.classList.remove("active");
        document.body.classList.remove("lightbox-open");

        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
            lastFocusedElement.focus();
        }
    }

    achievementImages.forEach(function (image) {
        const parent = image.closest(".achievement-image");

        function triggerOpen(ev) {
            if (ev) {
                ev.preventDefault();
                ev.stopPropagation();
            }
            openAchievementLightbox(image);
        }

        image.addEventListener("click", triggerOpen);

        if (parent) {
            if (!parent.getAttribute("tabindex")) {
                parent.setAttribute("tabindex", "0");
                parent.setAttribute("role", "button");
                parent.setAttribute("aria-label", (image.alt ? "View certificate: " + image.alt : "View award certificate"));
            }
            parent.addEventListener("click", function (ev) {
                if (ev.target === parent) {
                    triggerOpen(ev);
                }
            });
            parent.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    triggerOpen(event);
                }
            });
        }
    });

    document.addEventListener("keydown", function (event) {
        if (!achievementLightbox || !achievementLightbox.classList.contains("active")) return;

        if (event.key === "Escape") {
            event.preventDefault();
            closeAchievementLightbox();
            return;
        }

        if (event.key === "Tab") {
            const focusables = achievementLightbox.querySelectorAll(
                'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );
            if (focusables.length === 0) {
                event.preventDefault();
                return;
            }

            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (event.shiftKey) {
                if (document.activeElement === first || !achievementLightbox.contains(document.activeElement)) {
                    event.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last || !achievementLightbox.contains(document.activeElement)) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }
    });
}


// ============================================================================
// PEOPLE & TEAM DISPLAY TABS
// ============================================================================
// Switches between "Board Members", "General Members", and "Rotary Leaders".
// Also automatically switches to the right tab if a visitor navigates to
// #members or #rotary directly in the browser address bar!
// ============================================================================

function showPeople(categoryId, button) {
    document.querySelectorAll('.people-display').forEach(function(display) {
        display.classList.remove('active');
    });

    document.querySelectorAll('.people-category').forEach(function(category) {
        category.classList.remove('active');
    });

    const selectedDisplay = document.getElementById(categoryId);
    if (selectedDisplay) {
        selectedDisplay.classList.add('active');
    }

    if (!button && categoryId) {
        button = document.querySelector('.people-category[onclick*="' + categoryId + '"]');
    }

    if (button) {
        button.classList.add('active');
    }
}

// Deep-link routing for People tabs (e.g. index.html#members)
(function initPeopleHashRouting() {
    function activateFromHash() {
        const hash = window.location.hash;
        if (hash === '#members' || hash === '#volunteers' || hash === '#rotary') {
            const cat = hash.replace('#', '');
            showPeople(cat);
            const peopleSec = document.getElementById('people');
            if (peopleSec) {
                setTimeout(function () {
                    peopleSec.scrollIntoView({ behavior: 'smooth' });
                }, 80);
            }
        }
    }

    document.querySelectorAll('[data-people]').forEach(function (link) {
        link.addEventListener('click', function (e) {
            const cat = link.getAttribute('data-people');
            const isIndex = window.location.pathname.endsWith('index.html') ||
                            window.location.pathname === '/' ||
                            window.location.pathname.endsWith('/');
            if (isIndex && cat) {
                showPeople(cat);
                const peopleSec = document.getElementById('people');
                if (peopleSec) {
                    peopleSec.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });

    window.addEventListener('DOMContentLoaded', activateFromHash);
    window.addEventListener('hashchange', activateFromHash);
})();

/**
 * Toggle the floating announcement notification panel
 */
function toggleNotifications() {
    const panel = document.getElementById("notificationPanel");
    if (!panel) return;
    panel.classList.toggle("active");
}


// ============================================================================
// 9. CIRCULAR SCROLL PROGRESS RING & BACK-TO-TOP DIAL
// ============================================================================
// - Measures current scroll percentage from 0% to 100%.
// - Shows the circular button once the user scrolls down more than 250px.
// - Draws an SVG stroke ring that wraps around the dial as you scroll!
// - Clicking smoothly returns you to the very top of the page.
// ============================================================================

const scrollProgressBar = document.getElementById("scrollProgress");
const orb1 = document.querySelector(".ambient-orb-1");
const orb2 = document.querySelector(".ambient-orb-2");
let scrollTopDial = document.getElementById("scrollTopDial");
let dialProgressCircle = document.getElementById("dialProgressCircle");

function updateScrollMetrics() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    // Update top progress line
    if (scrollProgressBar) {
        scrollProgressBar.style.width = Math.min(Math.max(scrollPercent, 0), 100) + "%";
    }

    // Circular scroll dial & Back to Top visibility
    if (!scrollTopDial) scrollTopDial = document.getElementById("scrollTopDial");
    if (!dialProgressCircle) dialProgressCircle = document.getElementById("dialProgressCircle");

    if (scrollTopDial && dialProgressCircle) {
        // Show button only after scrolling past 250px
        if (scrollTop > 250) {
            scrollTopDial.classList.add("visible");
        } else {
            scrollTopDial.classList.remove("visible");
        }

        // SVG circle radius = 20, circumference = 2 * π * 20 ≈ 125.66px
        const circumference = 125.66;
        const strokeOffset = circumference - (Math.min(Math.max(scrollPercent, 0), 100) / 100) * circumference;
        dialProgressCircle.style.strokeDashoffset = strokeOffset;
    }

    // Ambient floating orbs parallax (desktop fallback)
    if (window.innerWidth > 768 && !(window.MOTION3D && window.MOTION3D.enabled)) {
        if (orb1) {
            orb1.style.transform = `translate3d(0, ${(scrollTop * 0.1).toFixed(1)}px, 0)`;
        }
        if (orb2) {
            orb2.style.transform = `translate3d(0, ${(-scrollTop * 0.08).toFixed(1)}px, 0)`;
        }
    }
}

// Throttled scroll listener using requestAnimationFrame for 60fps performance
let scrollMetricsTicking = false;
window.addEventListener("scroll", function () {
    if (!scrollMetricsTicking) {
        scrollMetricsTicking = true;
        requestAnimationFrame(function () {
            updateScrollMetrics();
            scrollMetricsTicking = false;
        });
    }
}, { passive: true });

updateScrollMetrics();

// Bind smooth scroll-to-top action on click
function bindScrollTopDial() {
    const dial = document.getElementById("scrollTopDial");
    if (dial && !dial.dataset.dialBound) {
        dial.dataset.dialBound = "true";
        dial.addEventListener("click", function () {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }
}
bindScrollTopDial();
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindScrollTopDial);
}


// ============================================================================
// 10. INTERACTIVE 3D CARD TILT & SPECULAR GLARE (FALLBACK ENGINE)
// ============================================================================
// When motion.js is active, motion.js handles 3D tilts with spring physics.
// If motion.js is inactive (e.g. standard desktop), this provides smooth
// interactive mouse-tracking card tilts and light reflections!
// ============================================================================

function init3DCardTilt() {
    if (window.MOTION3D && window.MOTION3D.enabled) { return; } // motion.js owns card tilt
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowEnd = document.documentElement.classList.contains('low-spec') ||
                     (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
                     (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    if (isTouch || isLowEnd) {
        return; // Don't run mouse tilt on touch screens or low-spec devices
    }

    const cards = document.querySelectorAll(
        ".project-card, .board-card, .achievement-card, " +
        ".publication-card, .contact-card, .impact-card, .website-creator-card"
    );

    cards.forEach(function (card) {
        card.classList.add("tilt-3d");

        let glare = card.querySelector(".card-glare");
        if (!glare) {
            glare = document.createElement("div");
            glare.className = "card-glare";
            card.appendChild(glare);
        }

        let isHovered = false;
        let animationFrameId = null;

        card.addEventListener("mouseenter", function () {
            isHovered = true;
            card.dataset.hovered = "true";
            card.style.transition = "transform 0.1s ease-out, box-shadow 0.25s ease";
            glare.style.opacity = "1";
        });

        card.addEventListener("mousemove", function (e) {
            if (!isHovered) return;

            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }

            animationFrameId = requestAnimationFrame(function () {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                // Tilt angles based on mouse distance from center (-9 deg to +9 deg)
                const rotateX = ((y - centerY) / centerY) * -9;
                const rotateY = ((x - centerX) / centerX) * 9;

                // Position light reflection over mouse coordinates
                const glareX = (x / rect.width) * 100;
                const glareY = (y / rect.height) * 100;

                card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.025, 1.025, 1.025)`;
                glare.style.background = `radial-gradient(circle at ${glareX.toFixed(1)}% ${glareY.toFixed(1)}%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 65%)`;
            });
        });

        card.addEventListener("mouseleave", function () {
            isHovered = false;
            card.dataset.hovered = "false";
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
            // Smoothly restore card to flat upright state
            card.style.transition = "transform 0.5s cubic-bezier(0.2, 0, 0.2, 1), box-shadow 0.5s ease";
            card.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
            glare.style.opacity = "0";

            setTimeout(function () {
                if (!isHovered) {
                    card.style.transition = "";
                    card.style.transform = "";
                }
            }, 550);
        });
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init3DCardTilt);
} else {
    init3DCardTilt();
}


// ============================================================================
// 11. DYNAMIC 3D SCROLL VELOCITY PHYSICS (FALLBACK ENGINE)
// ============================================================================
// When scrolling quickly, cards tilt slightly backward or forward depending
// on scroll direction, giving a tangible physical feel.
// ============================================================================

(function initScrollVelocityPhysics() {
    if (window.MOTION3D && window.MOTION3D.enabled) { return; } // motion.js owns velocity physics
    const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowEnd = isReducedMotion ||
                     (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
                     (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                     window.innerWidth < 1024;
    if (isLowEnd) {
        return;
    }

    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let scrollVelocity = 0;
    let velocityDecayTimer = null;
    let isApplyingPhysics = false;

    const tiltableCards = document.querySelectorAll(
        ".project-card, .board-card, .achievement-card, .publication-card"
    );

    function applyVelocityPitch() {
        if (tiltableCards.length === 0) return;
        const pitchAngle = Math.max(Math.min(scrollVelocity * 0.22, 3), -3);

        tiltableCards.forEach(function (card) {
            if (card.dataset.hovered === "true") return; // Don't override hovered cards
            const rect = card.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                card.style.transform = `perspective(1000px) rotateX(${pitchAngle.toFixed(2)}deg)`;
            }
        });
    }

    function decayVelocity() {
        scrollVelocity *= 0.85; // Coast to a stop

        if (Math.abs(scrollVelocity) > 0.15) {
            applyVelocityPitch();
            requestAnimationFrame(decayVelocity);
        } else {
            scrollVelocity = 0;
            isApplyingPhysics = false;
            document.body.classList.remove("scroll-velocity-active");

            tiltableCards.forEach(function (card) {
                if (card.dataset.hovered !== "true") {
                    card.style.transform = "";
                }
            });
        }
    }

    window.addEventListener("scroll", function () {
        const now = performance.now();
        const currentScrollY = window.scrollY;
        const deltaY = currentScrollY - lastScrollY;
        const deltaTime = Math.max(now - lastTime, 10);

        const instantVelocity = (deltaY / deltaTime) * 12;
        scrollVelocity = scrollVelocity * 0.4 + instantVelocity * 0.6;

        lastScrollY = currentScrollY;
        lastTime = now;

        if (Math.abs(scrollVelocity) > 0.5 && !isApplyingPhysics) {
            isApplyingPhysics = true;
            document.body.classList.add("scroll-velocity-active");
            requestAnimationFrame(applyVelocityPitch);
        }

        clearTimeout(velocityDecayTimer);
        velocityDecayTimer = setTimeout(function () {
            requestAnimationFrame(decayVelocity);
        }, 60);
    }, { passive: true });
})();


// ============================================================================
// 12. FLOATING SECTION MINIMAP & REAL-TIME SCROLL SPY
// ============================================================================
// Highlights the current section on the right-hand minimap as you scroll down.
// Clicking any dot smoothly scrolls straight to that section.
// ============================================================================

function initSectionMinimap() {
    const minimap = document.getElementById("sectionMinimap");
    if (!minimap) return;

    const minimapDots = Array.from(minimap.querySelectorAll(".minimap-dot"));
    if (!minimapDots.length) return;

    // Collect all mapped target sections
    const trackedItems = [];
    minimapDots.forEach(function (dot) {
        const targetId = dot.getAttribute("data-section");
        const elem = document.getElementById(targetId);
        if (elem) {
            trackedItems.push({
                id: targetId,
                elem: elem,
                dot: dot,
                heading: elem.querySelector(".section-heading")
            });
        }

        // Smooth jump on click
        dot.addEventListener("click", function (e) {
            e.preventDefault();
            const targetElem = document.getElementById(targetId);
            if (targetElem) {
                targetElem.scrollIntoView({ behavior: "smooth" });
                minimapDots.forEach(function (d) { d.classList.remove("active"); });
                dot.classList.add("active");
            }
        });
    });

    /**
     * Determine which section is currently active based on scroll position
     */
    function updateActiveSection() {
        if (!trackedItems.length) return;
        // On mobile and tablets, section minimap is hidden with display:none.
        // Skip layout recalculations to guarantee 60fps scrolling on phones.
        if (window.innerWidth <= 1024) return;

        // Viewport trigger line (35% from the top of the viewport)
        const triggerY = window.scrollY + window.innerHeight * 0.35;
        const isNearBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 70);

        let activeItem = trackedItems[0];

        if (isNearBottom) {
            activeItem = trackedItems[trackedItems.length - 1]; // Bottom section when at page end
        } else {
            for (let i = 0; i < trackedItems.length; i++) {
                const item = trackedItems[i];
                const rect = item.elem.getBoundingClientRect();
                const sectionTop = rect.top + window.scrollY;

                if (triggerY >= sectionTop - 15) {
                    activeItem = item;
                } else {
                    break;
                }
            }
        }

        // Apply active class to the corresponding dot
        minimapDots.forEach(function (d) {
            d.classList.remove("active");
        });

        if (activeItem && activeItem.dot) {
            activeItem.dot.classList.add("active");
        }

        // Update horizon lighting on section headings
        trackedItems.forEach(function (item) {
            if (item.heading) {
                if (item === activeItem) {
                    item.heading.classList.add("horizon-active");
                } else {
                    item.heading.classList.remove("horizon-active");
                }
            }
        });
    }

    // Throttled real-time tracking on scroll
    let minimapTicking = false;
    window.addEventListener("scroll", function () {
        if (!minimapTicking) {
            minimapTicking = true;
            requestAnimationFrame(function () {
                updateActiveSection();
                minimapTicking = false;
            });
        }
    }, { passive: true });

    window.addEventListener("resize", function () {
        if (!minimapTicking) {
            minimapTicking = true;
            requestAnimationFrame(function () {
                updateActiveSection();
                minimapTicking = false;
            });
        }
    }, { passive: true });

    updateActiveSection();
}

function startSectionMinimap() {
    initSectionMinimap();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startSectionMinimap);
} else {
    startSectionMinimap();
}

/* =========================================================
   SAKSHAM EVENT LIVE COUNTDOWN TIMER
   Countdown target: 4th December 2026 at 12:00 PM IST (UTC+5:30)
   ========================================================= */
function initEventCountdown() {
    var cdContainer = document.getElementById("sakshamCountdown");
    if (!cdContainer) return;

    var daysEl = document.getElementById("cdDays");
    var hoursEl = document.getElementById("cdHours");
    var minsEl = document.getElementById("cdMins");
    var secsEl = document.getElementById("cdSecs");

    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    // Target: 4th December 2026 at 12:00 PM IST (UTC+5:30)
    var targetIso = cdContainer.getAttribute("data-target") || "2026-12-04T12:00:00+05:30";
    var targetTime = new Date(targetIso).getTime();

    function padZero(num) {
        return num < 10 ? "0" + num : String(num);
    }

    function updateCountdown() {
        var now = Date.now();
        var diff = targetTime - now;

        if (diff <= 0) {
            daysEl.textContent = "00";
            hoursEl.textContent = "00";
            minsEl.textContent = "00";
            secsEl.textContent = "00";
            var headerBadge = cdContainer.querySelector(".saksham-cd-badge span:last-child");
            if (headerBadge) {
                headerBadge.textContent = "EVENT IS LIVE NOW!";
            }
            return;
        }

        var totalSeconds = Math.floor(diff / 1000);
        var days = Math.floor(totalSeconds / 86400);
        var hours = Math.floor((totalSeconds % 86400) / 3600);
        var minutes = Math.floor((totalSeconds % 3600) / 60);
        var seconds = totalSeconds % 60;

        daysEl.textContent = padZero(days);
        hoursEl.textContent = padZero(hours);
        minsEl.textContent = padZero(minutes);
        secsEl.textContent = padZero(seconds);
    }

    // Run immediately so digits are rendered on first paint
    updateCountdown();

    // Tick every second
    var intervalId = setInterval(updateCountdown, 1000);

    // Stop interval if page is hidden/navigated away
    window.addEventListener("pagehide", function () {
        clearInterval(intervalId);
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEventCountdown);
} else {
    initEventCountdown();
}

/* ==========================================================================
   13. INTERACTIVE WEBSITE FEEDBACK & DEVELOPER NOTE CONTROLLER
   ========================================================================== */
/**
 * Multilingual Content Moderation & Spam Inspection Engine (Client-side)
 * Languages: English, Hindi (Devanagari & Hinglish), Bengali (Bengali script & Banglish)
 * Policy: Never delete comments; preserve and quarantine as "Flagged: Spam / Abusive"
 */
function inspectFeedbackModeration(content) {
    if (!content) return { isAbusive: false, isSpam: false, isFlagged: false, flags: [], score: 0 };
    var text = String(content).toLowerCase();
    var flags = [];
    var isAbusive = false;
    var isSpam = false;
    var score = 0;

    // 1. English Profanity & Abuse
    var enProfanities = [
        /\b(fuck|fucking|fucked|fucker|fck|f\*ck|f\*\*k)\b/i,
        /\b(bitch|bitches|b\*tch|b\!tch)\b/i,
        /\b(shit|bullshit|sh\*t)\b/i,
        /\b(asshole|arsehole|bastard|cunt|dick|dickhead|pussy|motherfucker|motherfucking)\b/i,
        /\b(cock|cocksucker|wanker|prick|whore|slut|faggot|fag|nigger|nigga|retard)\b/i,
        /\b(kill\s+yourself|go\s+die)\b/i
    ];
    for (var i = 0; i < enProfanities.length; i++) {
        if (enProfanities[i].test(text)) {
            isAbusive = true;
            if (flags.indexOf("ABUSIVE_LANG_EN") === -1) flags.push("ABUSIVE_LANG_EN");
            score = Math.max(score, 90);
        }
    }

    // 2. Hindi Profanity (Devanagari Script & Hinglish Transliteration)
    var hiDevWords = [
        "मादरचोद", "मादरचোদ", "भोसड़ी", "भोसडी", "भोसड़ीके", "भोसडीके", "गांडू", "गांडु",
        "चूतिया", "चूतिये", "चूत", "लौड़ा", "लौडे", "लौड़े", "लौडा", "रांड", "रंडी",
        "हरामी", "कमीने", "कमीना", "दल्ले", "दल्ला", "छिछोरे", "टट्टी", "झांट", "झाटू",
        "कुतिया", "बहनचोद", "बेटीचोद", "लंड", "बकचोद", "मादरजात"
    ];
    for (var j = 0; j < hiDevWords.length; j++) {
        if (text.indexOf(hiDevWords[j]) !== -1) {
            isAbusive = true;
            if (flags.indexOf("ABUSIVE_LANG_HI_DEV") === -1) flags.push("ABUSIVE_LANG_HI_DEV");
            score = Math.max(score, 95);
        }
    }
    if (/(?:^|[^\u0900-\u097F])(गांड|कुत्ता|साले|साला)(?:$|[^\u0900-\u097F])/i.test(text)) {
        isAbusive = true;
        if (flags.indexOf("ABUSIVE_LANG_HI_DEV") === -1) flags.push("ABUSIVE_LANG_HI_DEV");
        score = Math.max(score, 85);
    }

    var hiHinglishRegexes = [
        /\b(madarchod|madarchot|bhosdike|bhosadike|bhosdi|bhosada|bhenchod|behenchod|banchod)\b/i,
        /\b(gaand|gandu|gaandu|chutiya|chutiye|chutya|lauda|loda|lavda|chut|choot|randi|raand)\b/i,
        /\b(harami|kamine|kamina|dalle|dalla|tatti|jhaant|jhant|bakchod|madarjaat|bkl|mkc|bsdk|tmkc)\b/i,
        /\b(teri\s+maa\s+ki|tere\s+baap\s+ka|maa\s+ki\s+chut|chod\s+dunga)\b/i
    ];
    for (var k = 0; k < hiHinglishRegexes.length; k++) {
        if (hiHinglishRegexes[k].test(text)) {
            isAbusive = true;
            if (flags.indexOf("ABUSIVE_LANG_HI_ROMAN") === -1) flags.push("ABUSIVE_LANG_HI_ROMAN");
            score = Math.max(score, 95);
        }
    }

    // 3. Bengali Profanity (Bengali Script & Banglish Transliteration)
    var bnScriptWords = [
        "মাদারচোদ", "মাডারচোদ", "বোকাচোদা", "চোদা", "চোদনা", "চুদি", "চুদা",
        "খানকি", "খানকির", "মাগী", "মাগির", "ভোদাই", "বালছাল", "গাঁড়ু", "গাঁড়",
        "গাড়মারানি", "হারামজাদা", "হারামখোর", "শুয়োরের বাচ্চা", "বেশ্যা", "নটী",
        "লেবড়া", "কুত্তার বাচ্চা", "পোদমারানি", "বেজন্মা", "চোদানির"
    ];
    for (var m = 0; m < bnScriptWords.length; m++) {
        if (text.indexOf(bnScriptWords[m]) !== -1) {
            isAbusive = true;
            if (flags.indexOf("ABUSIVE_LANG_BN_SCRIPT") === -1) flags.push("ABUSIVE_LANG_BN_SCRIPT");
            score = Math.max(score, 95);
        }
    }
    if (/(?:^|[^\u0980-\u09FF])(বাল|কুত্তা|কুত্তি|শালা|শালি|পোদ|খচ্চর)(?:$|[^\u0980-\u09FF])/i.test(text)) {
        isAbusive = true;
        if (flags.indexOf("ABUSIVE_LANG_BN_SCRIPT") === -1) flags.push("ABUSIVE_LANG_BN_SCRIPT");
        score = Math.max(score, 85);
    }

    var bnBanglishRegexes = [
        /\b(madarchod|bokachoda|boka\s+choda|choda|chudi|chodna|khanki|khankir\s+pola|khankir\s+chele)\b/i,
        /\b(magir\s+pola|bhodai|balchal|bal\s+chhal|gaadmarani|haramzada|haramkhor)\b/i,
        /\b(shukorer\s+bachha|suorer\s+baccha|kuttar\s+bachha|podmarani|bejonma|chodanir)\b/i
    ];
    for (var n = 0; n < bnBanglishRegexes.length; n++) {
        if (bnBanglishRegexes[n].test(text)) {
            isAbusive = true;
            if (flags.indexOf("ABUSIVE_LANG_BN_ROMAN") === -1) flags.push("ABUSIVE_LANG_BN_ROMAN");
            score = Math.max(score, 95);
        }
    }

    // 4. Commercial Spam, Casino & Scams
    var spamPatterns = [
        /\b(casino|viagra|crypto|free\s+bitcoin|forex\s+trading|escort\s+service|call\s+girls|porn|xxx)\b/i,
        /\b(backlink|seo\s+ranking|guest\s+post|buy\s+followers|guaranteed\s+profit|earn\s+money\s+fast)\b/i,
        /\b(loan\s+without\s+cibil|telegram\s+@|whatsapp\s+\+)/i
    ];
    for (var p = 0; p < spamPatterns.length; p++) {
        if (spamPatterns[p].test(text)) {
            isSpam = true;
            if (flags.indexOf("SPAM_SOLICITATION_KEYWORDS") === -1) flags.push("SPAM_SOLICITATION_KEYWORDS");
            score = Math.max(score, 75);
        }
    }

    // 5. Repetitive Gibberish
    if (/(.)\1{6,}/.test(text)) {
        isSpam = true;
        if (flags.indexOf("REPETITIVE_CHAR_SEQUENCE") === -1) flags.push("REPETITIVE_CHAR_SEQUENCE");
        score = Math.max(score, 60);
    }

    return {
        isAbusive: isAbusive,
        isSpam: isSpam,
        isFlagged: (isAbusive || isSpam),
        flags: flags,
        score: score
    };
}

function initWebsiteFeedback() {
    var form = document.getElementById("websiteFeedbackForm");
    if (!form) return;

    var ratingInput = document.getElementById("ratingInput");
    var ratingLabel = document.getElementById("ratingFeedbackLabel");
    var starBtns = Array.from(form.querySelectorAll(".star-btn"));
    var starsWrap = form.querySelector(".rating-stars-wrap");
    var chipBtns = Array.from(form.querySelectorAll(".feedback-chip"));
    var selectedTagsInput = document.getElementById("selectedTagsInput");
    var nameInput = document.getElementById("feedbackName");
    var roleSelect = document.getElementById("feedbackRole");
    var emailInput = document.getElementById("feedbackEmail");
    var messageTextarea = document.getElementById("feedbackMessage");
    var charCounter = document.getElementById("charCounter");
    var quickPromptBtns = Array.from(form.querySelectorAll(".quick-prompt-btn"));
    var submitBtn = document.getElementById("feedbackSubmitBtn");
    var successCard = document.getElementById("feedbackSuccessCard");
    var summaryRating = document.getElementById("summaryRating");
    var summaryTags = document.getElementById("summaryTags");
    var btnReset = document.getElementById("btnResetFeedback");
    var honeypot = document.getElementById("feedback_hp");

    var BACKEND_URL = "https://script.google.com/macros/s/AKfycbws2UTYy2IoMNSsWF-0BkC37E93SZF6yqwVGUfz1P5gbvp0N0Me9UnykHZ3VzF0AzUyGg/exec";

    var sentiments = {
        1: "★☆☆☆☆ (1/5) — Needs Improvement 🛠️",
        2: "★★☆☆☆ (2/5) — Fair, Room to Grow 📈",
        3: "★★★☆☆ (3/5) — Good Experience 👍",
        4: "★★★★☆ (4/5) — Great & Smooth! 🌟",
        5: "★★★★★ (5/5) — Exceptional & Inspiring! 🚀"
    };

    var currentRating = 5;

    // A. Star Rating Interactions
    function renderStars(rating, isHover) {
        starBtns.forEach(function (btn) {
            var val = parseInt(btn.dataset.value, 10);
            if (isHover) {
                if (val <= rating) {
                    btn.classList.add("is-hover");
                } else {
                    btn.classList.remove("is-hover");
                }
            } else {
                btn.classList.remove("is-hover");
                if (val <= rating) {
                    btn.classList.add("is-active");
                    btn.setAttribute("aria-checked", "true");
                } else {
                    btn.classList.remove("is-active");
                    btn.setAttribute("aria-checked", "false");
                }
            }
        });
    }

    starBtns.forEach(function (btn) {
        var val = parseInt(btn.dataset.value, 10);

        btn.addEventListener("pointerenter", function () {
            renderStars(val, true);
            if (ratingLabel) {
                ratingLabel.textContent = sentiments[val] || (val + " Stars");
            }
        });

        btn.addEventListener("click", function () {
            currentRating = val;
            if (ratingInput) ratingInput.value = currentRating;
            renderStars(currentRating, false);
            if (ratingLabel) {
                ratingLabel.textContent = sentiments[currentRating] || (currentRating + " Stars");
            }
        });
    });

    if (starsWrap) {
        starsWrap.addEventListener("pointerleave", function () {
            renderStars(currentRating, false);
            if (ratingLabel) {
                ratingLabel.textContent = sentiments[currentRating] || (currentRating + " Stars");
            }
        });
    }

    // B. Interactive Topic Chips
    function updateSelectedTags() {
        var selected = chipBtns.filter(function (btn) {
            return btn.classList.contains("is-selected");
        }).map(function (btn) {
            return btn.dataset.tag;
        });

        if (selectedTagsInput) {
            selectedTagsInput.value = selected.length > 0 ? selected.join(", ") : "General Feedback";
        }
    }

    chipBtns.forEach(function (chip) {
        chip.addEventListener("click", function () {
            var isSel = chip.classList.toggle("is-selected");
            chip.setAttribute("aria-pressed", isSel ? "true" : "false");
            updateSelectedTags();
        });
    });

    // C. Quick Inspiration Prompts
    quickPromptBtns.forEach(function (promptBtn) {
        promptBtn.addEventListener("click", function () {
            var insertText = promptBtn.dataset.insert;
            if (!insertText || !messageTextarea) return;

            if (messageTextarea.value.trim() === "") {
                messageTextarea.value = insertText;
            } else {
                messageTextarea.value = messageTextarea.value.trim() + " " + insertText;
            }

            messageTextarea.focus();
            updateCharCounter();
        });
    });

    // D. Character Counter
    function updateCharCounter() {
        if (!messageTextarea || !charCounter) return;
        var len = messageTextarea.value.length;
        charCounter.textContent = len + " / 1000";

        if (len >= 950) {
            charCounter.style.color = "#ef4444";
        } else if (len >= 800) {
            charCounter.style.color = "#f59e0b";
        } else {
            charCounter.style.color = "";
        }
    }

    if (messageTextarea) {
        messageTextarea.addEventListener("input", updateCharCounter);
    }

    // E. Device / Browser Info Detection (clean and lightweight)
    function detectPlatform() {
        var isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        var platform = isMobile ? "Mobile" : "Desktop";
        var width = window.innerWidth || document.documentElement.clientWidth;
        return platform + " (" + width + "px)";
    }

    // F. Form Submission Handling
    form.addEventListener("submit", function (e) {
        e.preventDefault();

        // Anti-spam check (Preserves bot submissions flagged as spam for manual review)
        var isHoneypotTriggered = (honeypot && honeypot.value.trim() !== "");

        var messageVal = messageTextarea ? messageTextarea.value.trim() : "";
        if (!messageVal) {
            if (messageTextarea) {
                messageTextarea.focus();
                messageTextarea.style.borderColor = "#ef4444";
                setTimeout(function () {
                    messageTextarea.style.borderColor = "";
                }, 3000);
            }
            return;
        }

        var nameVal = nameInput ? nameInput.value.trim() : "";
        var roleVal = roleSelect ? roleSelect.value : "Community Guest";
        var emailVal = emailInput ? emailInput.value.trim() : "";
        var tagsVal = selectedTagsInput ? selectedTagsInput.value : "General Feedback";

        // Enhanced Multilingual Spam & Abuse Inspection (English, Hindi, Bengali)
        var scanText = [nameVal, emailVal, messageVal].join(" ");
        var mod = inspectFeedbackModeration(scanText);

        var isFlaggedFeedback = isHoneypotTriggered || mod.isFlagged;
        var detectedFlags = [];
        if (isHoneypotTriggered) detectedFlags.push("HONEYPOT_BOT_TRAP");
        mod.flags.forEach(function (f) {
            if (detectedFlags.indexOf(f) === -1) detectedFlags.push(f);
        });

        var riskFlags = isFlaggedFeedback ? (detectedFlags.join(", ") || "SUSPECTED_ABUSE") : "CLEAN_FEEDBACK";
        var riskScore = isFlaggedFeedback ? Math.max(mod.score, 90) : 0;
        var reviewStatus = isFlaggedFeedback ? "Flagged: Spam / Abusive" : "New Feedback";
        var displayTags = isFlaggedFeedback ? ("[FLAGGED: " + riskFlags + "] " + tagsVal) : tagsVal;

        var payload = {
            reference_id: "WFB-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000),
            formatted_date: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
            intent: "website_feedback",
            target_sheet: "Website Feedback",
            sheet_name: "Website Feedback",
            rating: String(currentRating),
            sentiment: sentiments[currentRating] || (currentRating + " Stars"),
            category: displayTags,
            tags: displayTags,
            name: nameVal || "Anonymous Visitor",
            org_name: roleVal,
            role: roleVal,
            phone: "-",
            email: emailVal || "N/A",
            message: messageVal,
            description: messageVal,
            location: detectPlatform(),
            device_info: detectPlatform(),
            applicant_type: "Rating: " + currentRating + " Stars",
            beneficiaries: currentRating + " Stars",
            timeline: "Website Feedback",
            resources_offered: "Focus: " + tagsVal,
            risk_score: riskScore,
            risk_flags: riskFlags,
            review_status: reviewStatus
        };

        // Cache submission locally in browser
        try {
            var cached = JSON.parse(localStorage.getItem("racdcp_website_feedback") || "[]");
            cached.unshift(payload);
            localStorage.setItem("racdcp_website_feedback", JSON.stringify(cached.slice(0, 15)));
        } catch (err) {}

        // UI Loading state
        if (submitBtn) {
            submitBtn.disabled = true;
            var originalBtnHtml = submitBtn.innerHTML;
            submitBtn.innerHTML = '<span class="btn-text">Recording Feedback...</span>';
        }

        // Asynchronously post to Google Apps Script Web App
        fetch(BACKEND_URL, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify(payload)
        }).catch(function (fetchErr) {
            console.log("Feedback dispatched offline/locally:", fetchErr);
        }).finally(function () {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHtml;
            }
            showSuccessState(currentRating, tagsVal);
        });
    });

    function showSuccessState(rating, tags) {
        if (summaryRating) {
            summaryRating.textContent = sentiments[rating] || (rating + " Stars");
        }
        if (summaryTags) {
            summaryTags.textContent = tags || "General Feedback";
        }
        form.style.display = "none";
        if (successCard) {
            successCard.style.display = "flex";
        }
    }

    if (btnReset) {
        btnReset.addEventListener("click", function () {
            form.reset();
            currentRating = 5;
            if (ratingInput) ratingInput.value = 5;
            renderStars(5, false);
            if (ratingLabel) ratingLabel.textContent = sentiments[5];
            chipBtns.forEach(function (c, idx) {
                if (idx === 0) {
                    c.classList.add("is-selected");
                    c.setAttribute("aria-pressed", "true");
                } else {
                    c.classList.remove("is-selected");
                    c.setAttribute("aria-pressed", "false");
                }
            });
            updateSelectedTags();
            updateCharCounter();
            if (successCard) successCard.style.display = "none";
            form.style.display = "block";
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWebsiteFeedback);
} else {
    initWebsiteFeedback();
}

