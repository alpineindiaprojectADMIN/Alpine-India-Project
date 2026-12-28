// Retain the poster when the visitor prefers reduced motion or playback is blocked.
const heroVideo = document.querySelector(".hero-video");
if (heroVideo && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  heroVideo.play().catch(() => {});
}

const siteHeader = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.getElementById("main-nav");

if (siteHeader && menuToggle && mainNav) {
  const closeMenu = () => {
    siteHeader.classList.remove("nav-open");
    menuToggle.setAttribute("aria-expanded", "false");
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = siteHeader.classList.toggle("nav-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 780) {
      closeMenu();
    }
  });
}
