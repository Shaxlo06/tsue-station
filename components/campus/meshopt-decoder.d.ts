import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
/** The plain JavaScript decoder of meshoptimizer (MIT): the usual one is WebAssembly, which our security policy does not allow. */
export const MeshoptDecoder: Parameters<GLTFLoader["setMeshoptDecoder"]>[0];
