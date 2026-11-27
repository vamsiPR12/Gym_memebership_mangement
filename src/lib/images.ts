// Images are served from public/images so the app runs anywhere (local Vite, any host).
export const images = {
  hero: "/images/hero.jpg", strength: "/images/strength.jpg", cardio: "/images/cardio.jpg", weights: "/images/weights.jpg",
  functional: "/images/functional.jpg", trainer: "/images/trainer.jpg", lockers: "/images/lockers.jpg",
};

export const facilities = [
  { key: "strength", title: "Strength Training", img: images.strength, text: "Power racks, benches and plate-loaded machines for serious lifting." },
  { key: "cardio", title: "Cardio Zone", img: images.cardio, text: "Treadmills, bikes and cross-trainers to build endurance." },
  { key: "weights", title: "Free Weights", img: images.weights, text: "Dumbbells from 2.5 kg to 50 kg, barbells and plates." },
  { key: "functional", title: "Functional Training", img: images.functional, text: "Turf zone with kettlebells, battle ropes and sleds." },
  { key: "pt", title: "Personal Training", img: images.trainer, text: "One-on-one coaching with certified trainers." },
  { key: "lockers", title: "Lockers & Showers", img: images.lockers, text: "Clean, secure lockers and hot showers." },
] as const;

export const gallery = [images.strength, images.weights, images.cardio, images.functional, images.trainer, images.lockers, images.hero];
