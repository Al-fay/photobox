import { z } from "zod";

export const redeemSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi.")
    .max(64, "Kode terlalu panjang."),
});
