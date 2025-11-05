/// <reference types="vite/client" />

interface ImportMetaEnv {
  VITE_API_URL: string;
  // Thêm bất kỳ biến môi trường nào khác ở đây nếu cần
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
