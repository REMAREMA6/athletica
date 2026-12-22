"use client";
import { input } from "./ui";

// Phone photos are too big to send as they are, so they are made smaller in the browser first.
async function smaller(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ? new File([blob], "picture.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function PictureInput() {
  return (
    <label className="block text-sm">Upload pictures
      <input name="files" type="file" accept="image/jpeg,image/png,image/webp" multiple className={input}
        onChange={async (e) => {
          const el = e.currentTarget;
          const form = el.form!;
          const buttons = form.querySelectorAll("button");
          buttons.forEach((b) => (b.disabled = true));
          const list = new DataTransfer();
          for (const f of Array.from(el.files ?? [])) list.items.add(await smaller(f));
          el.files = list.files;
          buttons.forEach((b) => (b.disabled = false));
        }} />
    </label>
  );
}
