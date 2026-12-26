import { ExecutionResults } from "./types";

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const EXACT_EXPR_REGEX = /^\{\{\s*([^{}]+?)\s*\}\}$/;

const EMBEDDED_EXPR_REGEX = /\{\{\s*([^{}]+?)\s*\}\}/g;


export function getValueByPath(root: unknown, rawPath: string): unknown {
  const path = rawPath.trim();
  if (!path) return undefined;

  const segments = path.split(".").map((s) => s.trim());
  let current: unknown = root;

  for (const segment of segments) {
    if (!segment || BLOCKED_KEYS.has(segment)) {
      return undefined;
    }

    if (current === null || current === undefined) {
      return undefined;
    }

    if (typeof current !== "object") {
      return undefined;
    }

    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index) || index < 0 || index >= current.length) {
        return undefined;
      }
      current = current[index];
      continue;
    }

    const record = current as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, segment)) {
      return undefined;
    }

    current = record[segment];
  }

  return current;
}


function stringifyValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return "[Unserializable Object]";
    }
  }
  return String(value);
}


function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}


export function resolveExpressions<T = unknown>(
  value: T,
  results: ExecutionResults
): T {
  if (typeof value === "string") {
    const exactMatch = value.match(EXACT_EXPR_REGEX);
    if (exactMatch) {
      return getValueByPath(results, exactMatch[1]) as T;
    }

    if (value.includes("{{")) {
      return value.replace(EMBEDDED_EXPR_REGEX, (_, expr: string) =>
        stringifyValue(getValueByPath(results, expr))
      ) as T;
    }

    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => resolveExpressions(item, results)) as T;
  }

  if (isPlainObject(value)) {
    const resolved: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (BLOCKED_KEYS.has(key)) continue;
      resolved[key] = resolveExpressions(val, results);
    }
    return resolved as T;
  }

  return value;
}