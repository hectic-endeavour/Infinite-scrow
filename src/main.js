import { Application, Assets, Sprite } from "pixi.js";
import { Camera } from "./camera.js";
import { scene } from "./scene.js";
import { AudioManager } from "./audio-manager.js";
import { audioLayers } from "./audio-config.js";

async function main() {
  const app = new Application();
  await app.init({
    resizeTo: window,
    background: "#000",
    antialias: true,
    autoDensity: true,
    resolution: window.devicePixelRatio || 1,
  });
  document.body.appendChild(app.canvas);

  const status = document.querySelector("#status");
  const progress = document.querySelector("#progress");
  const start = document.querySelector("#start");

  const url = (layer) => `${import.meta.env.BASE_URL}images/${layer.name}.webp`;
  const list = (layer) => [layer, ...(layer.children ?? []).flatMap(list)];

  const audio = new AudioManager(audioLayers);
  const imageUrls = [...new Set(list(scene).map(url))];
  const total =
    imageUrls.length + new Set(audioLayers.map((l) => l.track)).size;
  let done = 0;

  function advance() {
    done++;
    progress.value = done / total;
    status.textContent = `Loading… ${Math.round((100 * done) / total)}%`;
  }

  try {
    await Promise.all([
      ...imageUrls.map(async (u) => {
        await Assets.load(u);
        advance();
      }),
      audio.preload(advance),
    ]);
  } catch (error) {
    status.textContent = "An image failed to load. Check the console.";
    throw error;
  }

  function build(layer, parent = null) {
    const texture = Assets.get(url(layer));
    const node = {
      ...layer,
      parent,
      sprite: new Sprite(texture),
      h: (1000 * texture.height) / texture.width,
    };
    app.stage.addChild(node.sprite);
    node.children = (layer.children ?? []).map((child) => build(child, node));
    return node;
  }

  const camera = new Camera(app, build(scene));
  document
    .querySelector("#reset")
    .addEventListener("click", () => camera.reset());
  app.ticker.add(() => audio.setDepth(camera.path().length));

  status.textContent = "Ready";
  progress.hidden = true;
  start.hidden = false;
  start.addEventListener("click", () => {
    audio.start();
    document.querySelector("#loading").remove();
  });
}
main();
