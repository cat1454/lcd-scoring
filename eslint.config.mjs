import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import { MODULES } from "./.github/scripts/scopes.mjs";

const MAX_FILE_LINES = 800;
const MAX_FUNCTION_LINES = 50;

const FORBIDDEN_PACKAGES = {
  group: ["@aws-sdk/*", "minio", "@prisma/client", "antd", "@mui/*"],
  message: "Trái quyết định đã chốt, xem docs/quyet-dinh-da-chot.md.",
};
const MODULE_INTERNALS = {
  group: ["@/modules/*/**"],
  message: "Chỉ dùng module khác qua @/modules/<tên>; trong cùng module dùng đường dẫn tương đối.",
};
const RELATIVE_CROSS_MODULE = {
  regex: `^(\\.\\./)+(modules/)?(${MODULES.join("|")})(/|$)`,
  message: "Dùng module khác qua @/modules/<tên>.",
};
const COMMON_PATTERNS = [FORBIDDEN_PACKAGES, MODULE_INTERNALS, RELATIVE_CROSS_MODULE];

const restrictImports = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns: [...COMMON_PATTERNS, ...patterns] }],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      ...restrictImports(),
      "import/no-cycle": "error",
      "max-lines": ["error", { max: MAX_FILE_LINES, skipBlankLines: true, skipComments: true }],
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    // Component .tsx gồm nhiều JSX nên không áp giới hạn này.
    files: ["src/**/*.ts"],
    rules: {
      "max-lines-per-function": ["error", { max: MAX_FUNCTION_LINES, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ["src/modules/scoring/**/*.ts"],
    rules: restrictImports({
      group: ["@/modules/*", "@/prisma/**"],
      message: "scoring là hàm thuần: không phụ thuộc module khác hay CSDL.",
    }),
  },
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: restrictImports({
      group: ["@/modules/*", "@/prisma/**"],
      message: "Thành phần giao diện chung không phụ thuộc module nghiệp vụ hay CSDL.",
    }),
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // File do Prisma sinh ra (npm run contract:emit, prisma migration plan):
    "src/prisma/contract.d.ts",
    "migrations/snapshots/**",
  ]),
]);

export default eslintConfig;
