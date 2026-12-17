import type {
  BogoFetchResponse,
  BogoItem,
  GenerateMenuResponse,
  HealthResponse,
  MealPlanPreferences
} from "../../shared/types";

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string" ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch("/api/health");
  return handleJson<HealthResponse>(res);
}

export async function fetchBogosByZip(
  zipCode: string,
  refresh = false
): Promise<BogoFetchResponse> {
  const params = new URLSearchParams({ zip: zipCode.trim() });
  if (refresh) params.set("refresh", "true");
  const res = await fetch(`/api/bogos?${params.toString()}`);
  return handleJson<BogoFetchResponse>(res);
}

export async function fetchSampleBogos(): Promise<BogoFetchResponse> {
  const res = await fetch("/api/bogos/sample");
  return handleJson<BogoFetchResponse>(res);
}

export async function parsePastedBogos(rawText: string): Promise<BogoFetchResponse> {
  const res = await fetch("/api/bogos/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawText })
  });
  return handleJson<BogoFetchResponse>(res);
}

export async function generateMenu(payload: {
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  zipCode?: string;
  validRange?: string;
  mode?: "auto" | "gemini" | "local";
}): Promise<GenerateMenuResponse> {
  const res = await fetch("/api/menu/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return handleJson<GenerateMenuResponse>(res);
}
