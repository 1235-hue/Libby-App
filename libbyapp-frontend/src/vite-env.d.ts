/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_DATA_PROVIDER?: "mock" | "http";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
