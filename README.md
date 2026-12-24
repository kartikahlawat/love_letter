# Love Letter — Interactive Multilingual Portrait

An interactive WebGL2 + GLSL typographic portrait composed of **8,600+ instances of "I love you" in 52 languages**.

## Features
- **Cinematic 22.8s seamless loop**:
  1. `40.4× → 1.0×` exponential zoom-out from glowing multilingual phrases (`WORD`)
  2. Crisp silver-gelatin B&W typographic portrait reveal (`PORTRAIT`)
  3. Interactive cursor tour across `EYE`, `LIPS`, `RING`, and `HAIR` with rose/coral/gold bloom, subtle specular shine, floating phrases, and live frosted language tooltip pills
  4. Seamless `1.0× → 40.4×` zoom-in loop back into `"I love you"`
- **Live interactivity**: Move your mouse or touch anywhere to explore with the spotlight, scroll to zoom (`1× – 40.4×`), click timeline markers to jump, press `Space` to play/pause, `R` to replay, or `F` for fullscreen portrait mode.

## Local Development
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Push this `love-letter` folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects Vite (`npm run build` → `dist`) using the included `vercel.json`. Click **Deploy**.
