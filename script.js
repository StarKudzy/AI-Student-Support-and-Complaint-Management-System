//slideshow
const slides = document.querySelectorAll(".hero-slide");
const heroTexts = document.querySelectorAll(".hero-text");
const dots = document.querySelectorAll(".hero-dot");
console.log("Dots found:", dots.length);
console.log("Images found:", slides.length);
console.log("Hero texts found: ", heroTexts.length);
console.log("Numbers of slides found:",slides.length);


let  currentSlide = 0;

function changeSlide() {
    slides[currentSlide].classList.remove("active");
    heroTexts[currentSlide].classList.remove("active");
    dots[currentSlide].classList.remove("active");
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].classList.add("active");
    heroTexts[currentSlide].classList.add("active");
    dots[currentSlide].classList.add("active");
    console.log("Current slide:",currentSlide);

}
setInterval(changeSlide, 5000);
