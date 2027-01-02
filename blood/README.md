# Motion for the course map and lessons

The browser renders the controls and SVG. A small optional WebAssembly module interpolates between states. Probability calculations, simulated outcomes and final geometry are independent of the animation. Dragging a slider is immediate. If the module is unavailable or the student prefers reduced motion, the same controls go straight to the result.

- The course map uses `tile`, `turn` and `flight` for the dice and ordered pairs.
- The binomial experiment uses `reveal` and `collect` to show how one completed sequence contributes one count.
- `glide` moves interval endpoints, histogram heights and test cutoffs. The old and new histogram share a partition during each transition so the total area stays one.
- `pivot` keeps a regression line and its residuals attached to the sample centroid as the slope changes.

The prebuilt file in `public/lab-motion.wasm` lets ordinary Next.js builds run without the Blood toolchain. To rebuild from this folder, use [Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30) with a wasm32-capable Clang and `wasm-ld` on the path.

```sh
cd tiles
blood build labmotion --release --target wasm32-unknown-unknown --emit cdylib --wasm-stack-size 65536 -o ../../public/lab-motion.wasm
cd ../..
npm test -- tests/platform/course-map-models.test.js tests/platform/course-map-keyboard.test.jsx tests/platform/lesson-motion.test.jsx tests/math/lesson-experiments.test.js
```

The local build used Clang 20.1.8 and the linker in WASI SDK 35 on macOS arm64. Set `BLOOD_CC` to the Clang executable when several versions are installed. The tests instantiate the binary, check every tile’s two endpoints against the static layout and verify the geometry and probability calculations. `npm run check:production` also verifies that the running server delivers the tracked bytes as `application/wasm`.
