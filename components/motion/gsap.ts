import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

// Always loaded with import() after the page is up, so it never delays the first paint.
gsap.registerPlugin(SplitText);
export { gsap, SplitText };
