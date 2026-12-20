import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug wajib diisi")
  .max(60, "Slug terlalu panjang")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug hanya boleh huruf kecil, angka, dan tanda hubung.",
  );

export const listQuerySchema = z.object({
  access: z
    .enum(["free", "premium", "soon"], {
      error: "access harus free, premium, atau soon.",
    })
    .optional(),
});
