// Slider 1
var slider1 = initSlider(".slider1");
var timer1;

function initSlider(selector) {
  let options = {
    rootMargin: "0px",
    threshold: 0.1
  };

  let callback = (entries, observer) => {
    console.log("hi");
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        var slider = $(selector).slick({
          accessibility: true,
          slide: "div",
          dots: true,
          centerMode: false,
          infinite: true,
          arrows: true,
          touchMove: true,
          speed: 500,
          variableWidth: true,
          slidesToShow: 1,
          focusOnSelect: true,
          pauseOnFocus: false,
          pauseOnHover: false,
          changeDir: true,
          prevArrow: $(selector + "-prev"),
          nextArrow: $(selector + "-next")
        });

        slider.on("beforeChange", function () {
          clearInterval(timer1);
          timer1 = createSliderTimer(slider, selector);
        });

        timer1 = createSliderTimer(slider, selector);

        return slider;
      }
    });
  };

  let observer = new IntersectionObserver(callback, options);

  let target = document.querySelector(selector);
  observer.observe(target);
}

function createSliderTimer(slider, selector) {
  var totalSlides = slider.slick("getSlick").slideCount;

  var timer = setInterval(function () {
    if (slider.slick("slickCurrentSlide") == totalSlides - 1) {
      slider.slick("slickSetOption", "speed", 1200);
      $(selector).slick("slickGoTo", 0);
      slider.slick("slickSetOption", "speed", 500);
    } else {
      slider.slick("slickSetOption", "speed", 500);
      slider.slick("slickNext");
    }
  }, 8000);

  return timer;
}

//************************************************************************
//progress bar
function progressBar(selector) {
  var slickSlide = document.querySelectorAll(selector + " .slick-dots li");
  var slickSlideButton = document.querySelectorAll(
    selector + " .slick-dots li button"
  );

  for (let i = 0; i < slickSlide.length; i++) {
    if (slickSlide[i].classList.contains("slick-active")) {
      break;
    }
    if (slickSlideButton[i].style.width !== "100%") {
      slickSlideButton[i].style.width = "100%";
    }
  }

  for (let i = slickSlide.length - 1; i > 0; i--) {
    if (slickSlide[i].classList.contains("slick-active")) {
      break;
    }
    if (
      slickSlideButton[i].style.width !== "0px" ||
      slickSlideButton[i].style.width !== "0"
    ) {
      slickSlideButton[i].style.width = "0";
    }
  }
}

window.setInterval(function () {
  progressBar(".slider1");
}, 10);
