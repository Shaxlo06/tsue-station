/** The softly blurred university photograph behind the hero. Blurred here, once, so the browser never has to. */
import sharp from "sharp";

await sharp("public/images/tsue-building.webp").resize(1800).blur(4.2).webp({ quality: 62 }).toFile("public/images/tsue-building-soft.webp");
