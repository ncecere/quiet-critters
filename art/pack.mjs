import sharp from "sharp";
import cast from "../cast.json" with { type: "json" };
for (let i = 0; i < cast.length; i++) {
  const size = 288;
  const frames = await Promise.all(
    Array.from({ length: 9 }, async (_, f) => ({
      left: f * size,
      top: 0,
      input: await sharp(".renders/" + i + "-" + f + ".png")
        .resize(size)
        .png()
        .toBuffer(),
    })),
  );
  await sharp({
    create: { width: size * 9, height: size, channels: 4, background: "#0000" },
  })
    .composite(frames)
    .webp({ quality: 87, effort: 5 })
    .toFile("public/friends/" + i + ".webp");
}
