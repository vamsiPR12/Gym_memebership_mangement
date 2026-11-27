import hero from "@/assets/hero.jpg.asset.json";
import strength from "@/assets/strength.jpg.asset.json";
import cardio from "@/assets/cardio.jpg.asset.json";
import weights from "@/assets/weights.jpg.asset.json";
import functional from "@/assets/functional.jpg.asset.json";
import trainer from "@/assets/trainer.jpg.asset.json";
import lockers from "@/assets/lockers.jpg.asset.json";

export const images = {
  hero: hero.url, strength: strength.url, cardio: cardio.url, weights: weights.url,
  functional: functional.url, trainer: trainer.url, lockers: lockers.url,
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
