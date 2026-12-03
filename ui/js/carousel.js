// ===============================
// HOME HERO SLIDESHOW
// ===============================
let currentSlide = 0;
let carouselTimer = null;
const SLIDE_TIME = 6000;
const heroImages = Array.from({ length: 13 }, (_, i) => `assets/hero-${i + 1}.jpeg`);

function initCarousel() {
  const container = document.getElementById("carousel-images");
  const dots = document.getElementById("carousel-dots");
  const hero = document.getElementById("hero");
  if (!container || !dots || !hero) return;

  // Each slide is a blurred copy filling the space, with the full photo on top
  container.innerHTML = heroImages
    .map(
      (src) => `
      <div class="hero-slide">
        <img src="${src}" class="hero-blur" alt="" />
        <img src="${src}" class="hero-photo" alt="" />
      </div>`
    )
    .join("");
  dots.innerHTML = heroImages
    .map((_, i) => `<button onclick="showSlide(${i})" aria-label="Photo ${i + 1}"></button>`)
    .join("");

  document.getElementById("hero-date").innerText = new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  hero.onmouseenter = stopCarousel;
  hero.onmouseleave = startCarousel;
  showSlide(0);
}

function stopCarousel() {
  clearInterval(carouselTimer);
  carouselTimer = null;
}

function startCarousel() {
  stopCarousel();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  carouselTimer = setInterval(() => showSlide(currentSlide + 1, true), SLIDE_TIME);
}

// Moves to a slide, wrapping around at both ends
window.showSlide = function (index, automatic = false) {
  currentSlide = (index + heroImages.length) % heroImages.length;
  document.querySelectorAll(".hero-slide").forEach((el, i) => el.classList.toggle("active", i === currentSlide));
  document.querySelectorAll("#carousel-dots button").forEach((el, i) => el.classList.toggle("active", i === currentSlide));
  // Give a photo picked by hand its full time, unless the mouse is pausing it
  if (!automatic && !document.getElementById("hero").matches(":hover")) startCarousel();
};

window.nextSlide = () => showSlide(currentSlide + 1);
window.prevSlide = () => showSlide(currentSlide - 1);
