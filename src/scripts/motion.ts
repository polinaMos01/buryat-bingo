import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initSmoothMotion(): void {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  // 1. Silky inertial smooth scroll synced directly with GSAP ScrollTrigger
  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.5,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Smooth anchor scrolling via Lenis
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target as HTMLElement, { offset: -64, duration: 1.1 });
      }
    });
  });

  // Programmatic smooth scroll hook (used by 3D unboxing stage controls)
  window.addEventListener('buryat:scrollTo', (e: Event) => {
    const top = (e as CustomEvent<{ top?: number }>).detail?.top;
    if (typeof top === 'number') {
      lenis.scrollTo(top, { duration: 1.05 });
    }
  });

  // 2. Gentle organic floating micro-animations on Hero cards & Soyombo coins (guarded)
  if (document.querySelector('.hero-card--left')) {
    gsap.to('.hero-card--left', {
      y: -7,
      rotation: -15,
      duration: 3.0,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    });
  }

  if (document.querySelector('.hero-card--right')) {
    gsap.to('.hero-card--right', {
      y: -9,
      rotation: 14,
      duration: 3.4,
      delay: 0.4,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    });
  }

  if (document.querySelector('.hero-coin--1')) {
    gsap.to('.hero-coin--1', {
      y: -5,
      rotation: 16,
      duration: 2.6,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    });
  }

  if (document.querySelector('.hero-coin--2')) {
    gsap.to('.hero-coin--2', {
      y: -4,
      rotation: -18,
      duration: 3.1,
      delay: 0.3,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    });
  }

  // 3. Subtle, editorial GSAP ScrollTrigger reveals (y: 24, opacity: 0, power3.out, once: true)
  const revealEls = gsap.utils.toArray<HTMLElement>('.reveal');
  revealEls.forEach((el) => {
    gsap.from(el, {
      y: 24,
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: el,
        start: 'top 84%',
        once: true,
      },
    });
  });

  const editorialPhotos = gsap.utils.toArray<HTMLElement>('.editorial-photo');
  editorialPhotos.forEach((photo) => {
    if (photo.classList.contains('reveal')) return;
    gsap.from(photo, {
      y: 24,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: photo,
        start: 'top 84%',
        once: true,
      },
    });
  });

  // Soft staggered reveal on "A whole world. In one box."
  const clusters = gsap.utils.toArray<HTMLElement>('.world-clusters .cluster');
  if (clusters.length) {
    gsap.from(clusters, {
      y: 24,
      opacity: 0,
      duration: 0.85,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.world-section',
        start: 'top 80%',
        once: true,
      },
    });
  }

  // Editorial reveal for How To Play section
  const htpSection = document.querySelector<HTMLElement>('.htp-section');
  if (htpSection && !htpSection.classList.contains('reveal')) {
    const htpTargets = gsap.utils
      .toArray<HTMLElement>('.htp-section .container > *')
      .filter((el) => !el.classList.contains('reveal'));
    gsap.from(htpTargets.length ? htpTargets : htpSection, {
      y: 24,
      opacity: 0,
      duration: 0.85,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: htpSection,
        start: 'top 82%',
        once: true,
      },
    });
  }

  // Editorial reveal for Game Modes section & cards
  const modesSection = document.querySelector<HTMLElement>('.modes-section');
  if (modesSection) {
    const modeCards = gsap.utils.toArray<HTMLElement>('.modes-grid .mode-card');
    if (modeCards.length) {
      gsap.from(modeCards, {
        y: 24,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.modes-grid',
          start: 'top 82%',
          once: true,
        },
      });
    } else if (!modesSection.classList.contains('reveal')) {
      gsap.from(modesSection, {
        y: 24,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: modesSection,
          start: 'top 82%',
          once: true,
        },
      });
    }
  }

  // Editorial reveal for Purchase section
  const purchaseSection = document.querySelector<HTMLElement>('.purchase-section');
  if (purchaseSection && !purchaseSection.classList.contains('reveal')) {
    const purchaseTargets = gsap.utils
      .toArray<HTMLElement>('.purchase-section .container > *')
      .filter((el) => !el.classList.contains('reveal'));
    gsap.from(purchaseTargets.length ? purchaseTargets : purchaseSection, {
      y: 24,
      opacity: 0,
      duration: 0.85,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: purchaseSection,
        start: 'top 82%',
        once: true,
      },
    });
  }

  // 4. Gentle scroll-parallax on Purchase tilted box & Closing CTA accents (guarded)
  if (document.querySelector('.product-still__box') && purchaseSection) {
    gsap.to('.product-still__box', {
      y: -14,
      rotation: -4,
      ease: 'none',
      scrollTrigger: {
        trigger: purchaseSection,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1,
      },
    });
  }

  const closingCta = document.querySelector<HTMLElement>('.closing-cta');
  if (closingCta && document.querySelector('.closing-card')) {
    gsap.to('.closing-card', {
      y: -24,
      rotation: -10,
      ease: 'none',
      scrollTrigger: {
        trigger: closingCta,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1,
      },
    });
  }

  if (closingCta && document.querySelector('.closing-coin')) {
    gsap.to('.closing-coin', {
      y: -18,
      rotation: 24,
      ease: 'none',
      scrollTrigger: {
        trigger: closingCta,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1,
      },
    });
  }
}
