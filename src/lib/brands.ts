// Empresa (marca) de un modelo y su color. Funciones puras.

export type Company = {
  /** Clave estable para agrupar ("Claude", "local:Ollama"…) */
  key: string
  /** Nombre a mostrar */
  name: string
  /** Color de marca; undefined si no se reconoce */
  color?: string
  local: boolean
}

/** Pistas de texto que se usan para reconocer la empresa. Nunca se miran claves ni cabeceras. */
export type CompanyHints = {
  providerID: string
  modelID?: string
  modelName?: string
  modelFamily?: string
  providerName?: string
  providerPackage?: string
  /** URL base del proveedor, si tiene */
  baseURL?: string
}

export const BRANDS: { match: RegExp; name: string; color: string }[] = [
  { match: /claude|anthropic/i, name: "Claude", color: "#D97757" },
  { match: /openai|gpt|\bo[1-9]\b|codex/i, name: "OpenAI", color: "#10A37F" },
  { match: /google|gemini|gemma|vertex/i, name: "Google", color: "#4285F4" },
  { match: /mistral|codestral|devstral/i, name: "Mistral", color: "#FA520F" },
  { match: /deepseek/i, name: "DeepSeek", color: "#4D6BFE" },
  { match: /\bxai\b|grok/i, name: "xAI", color: "#E5E5E5" },
  { match: /\bmeta\b|llama/i, name: "Meta", color: "#0866FF" },
  { match: /qwen|alibaba|dashscope/i, name: "Qwen", color: "#7C6CF2" },
  { match: /moonshot|kimi/i, name: "Moonshot", color: "#A8A8F0" },
  { match: /zhipu|\bglm|z\.ai/i, name: "Z.ai", color: "#3B82F6" },
  { match: /copilot|github/i, name: "Copilot", color: "#8957E5" },
  { match: /opencode/i, name: "OpenCode", color: "#FAB283" },
]

export const LOCAL_COLOR = "#6B7280"

const LOCAL_RUNTIMES: [RegExp, string][] = [
  [/ollama/i, "Ollama"],
  [/lm-?studio/i, "LM Studio"],
  [/llama[.-]?cpp|llamafile/i, "llama.cpp"],
  [/vllm/i, "vLLM"],
  [/\bmlx\b/i, "MLX"],
  [/localai/i, "LocalAI"],
  [/koboldcpp/i, "KoboldCpp"],
  [/\bjan\b/i, "Jan"],
]

const LOCAL_HOST = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[?::1\]?|host\.docker\.internal)$/i

const hostOf = (url?: string) => {
  if (!url) return undefined
  try {
    return new URL(url).hostname
  } catch {
    return undefined
  }
}

export function companyOf(h: CompanyHints): Company {
  // Local: el proveedor es un motor local conocido, o su URL apunta a esta máquina
  // y el proveedor no es de una marca conocida (un proxy local que sirve Claude sigue siendo Claude).
  // "@ai-sdk/openai-compatible" es solo el formato de la API, no la marca: lo usan OpenCode, proxies y motores locales
  const pkg = h.providerPackage?.replace(/openai-compatible/i, "")
  const providerText = [h.providerID, h.providerName, pkg].filter(Boolean).join(" ")
  const runtime = LOCAL_RUNTIMES.find(([re]) => re.test(providerText))?.[1]
  const host = hostOf(h.baseURL)
  const providerBrand = BRANDS.find((b) => b.match.test(providerText))
  if (runtime || (host && LOCAL_HOST.test(host) && !providerBrand)) {
    return { key: `local:${runtime ?? h.providerID}`, name: runtime ?? "Local", color: LOCAL_COLOR, local: true }
  }
  const text = [providerText, h.modelID, h.modelName, h.modelFamily].filter(Boolean).join(" ")
  const brand = providerBrand ?? BRANDS.find((b) => b.match.test(text))
  if (brand) return { key: brand.name, name: brand.name, color: brand.color, local: false }
  const name = h.providerName ?? h.providerID
  return { key: name, name, local: false }
}

/** Negro o blanco según la luminancia del fondo */
export const textOn = (hex: string) => {
  const v = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(v >> 16) & 255, (v >> 8) & 255, v & 255]
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#141414" : "#FFFFFF"
}

/** Proveedores que usan la suscripción de Claude (traen límites de 5 h y semanal) */
export const isClaudeSubscription = (providerID?: string) => !!providerID && /claude-agent|claude-code/i.test(providerID)
