import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";

await mkdir("public/images", { recursive: true });

for (const file of await readdir("originals")) {
  if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;
  const name = file.replace(/\.[^.]+$/, "");
  const info = await sharp(`originals/${file}`)
    .rotate() // respects camera orientation
    .resize({ width: 4096, height: 4096, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(`public/images/${name}.webp`);
  console.log(name, info.width, info.height);
}