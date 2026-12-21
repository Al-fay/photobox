import { PublicTemplate, TemplateAccess } from "@/types/template";

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly kind: "network" | "server" | "client",
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

type TemplatesEnvelope = { data?: { items?: PublicTemplate[] } };

export async function fetchTemplates(
  access: TemplateAccess | undefined,
  signal?: AbortSignal,
): Promise<PublicTemplate[]> {
  let res: Response;
  try {
    res = await fetch(`/api/templates${access ? `?access=${access}` : ""}`, {
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiClientError(
      "Tidak bisa terhubung. Periksa koneksi internetmu lalu coba lagi.",
      "network",
    );
  }

  let body: TemplatesEnvelope | null = null;
  try {
    body = (await res.json()) as TemplatesEnvelope;
  } catch {
    // respons bukan JSON; ditangani di bawah
  }

  const items = body?.data?.items;
  if (!res.ok || !Array.isArray(items)) {
    if (res.status >= 500 || res.ok) {
      throw new ApiClientError(
        "Server sedang bermasalah. Coba lagi sebentar lagi.",
        "server",
      );
    }
    throw new ApiClientError("Permintaan tidak bisa diproses.", "client");
  }
  return items;
}
