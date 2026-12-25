// Nguồn duy nhất cho tên module; ESLint và bộ kiểm tra PR cùng dùng.

export const MODULES = [
  "auth",
  "audit",
  "criteria",
  "ranking",
  "scoring",
  "review",
  "external-data",
  "reports",
  "submissions",
  "plans",
  "appeals",
];

/** Phạm vi PR ngoài src/modules/. */
export const SCOPES = [...MODULES, "ui", "infra", "db", "deps", "docs"];

export const TYPES = ["feat", "fix", "refactor", "docs", "test", "chore", "perf", "ci"];
