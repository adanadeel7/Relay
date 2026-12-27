import { Types } from "mongoose";
import {
  NodeHandler,
  NodeExecutionResult,
  ExecutionResults,
  NodeExecutionContext,
} from "./types";
import { Credential, type ICredential } from "../models/Credential.models";
import { decryptSecret } from "../utils/encryption";

type IfOperator = "equals" | "not_equals" | "gt" | "lt" | "contains";

interface IfConfig {
  left: unknown;
  operator: IfOperator;
  right: unknown;
}

interface HttpConfig {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  credentialId?: string;
}

function evaluateCondition(left: unknown, operator: IfOperator, right: unknown): boolean {
  switch (operator) {
    case "equals":
      return left === right;
    case "not_equals":
      return left !== right;
    case "gt":
      return Number(left) > Number(right);
    case "lt":
      return Number(left) < Number(right);
    case "contains":
      if (Array.isArray(left)) return left.includes(right);
      if (typeof left === "string" && right !== undefined && right !== null) {
        return left.includes(String(right));
      }
      return false;
    default:
      throw new Error(`Unsupported IF operator: "${String(operator)}"`);
  }
}

const webhookHandler: NodeHandler = async (
  _config: Record<string, unknown>,
  results: ExecutionResults
): Promise<NodeExecutionResult> => {
 
  const payload =
    results.__triggerPayload !== undefined ? results.__triggerPayload : _config;

  return { output: payload };
};

const setHandler: NodeHandler = async (
  config: Record<string, unknown>
): Promise<NodeExecutionResult> => {
  const values = config.values ?? config.fields ?? {};
  return { output: values };
};

const ifHandler: NodeHandler<IfConfig> = async (
  config: IfConfig
): Promise<NodeExecutionResult> => {
  const { left, operator, right } = config;
  const passed = evaluateCondition(left, operator, right);

  return {
    output: { passed },
    branch: passed ? "true" : "false",
  };
};

async function applyCredentialHeaders(
  credentialId: string,
  orgId: string | undefined,
  headers: Record<string, string>,
): Promise<void> {
  if (!orgId) {
    throw new Error("Missing organization context for credential lookup.");
  }

  if (!Types.ObjectId.isValid(credentialId)) {
    throw new Error("Invalid credentialId on HTTP node.");
  }

  const cred = await Credential.findOne({ _id: credentialId, orgId })
    .select("+encryptedData +iv +authTag")
    .lean<ICredential | null>();

  if (!cred) {
    throw new Error("Referenced credential not found in this organization.");
  }

  const secret = decryptSecret<Record<string, string>>({
    encryptedData: cred.encryptedData,
    iv: cred.iv,
    authTag: cred.authTag,
  });

  switch (cred.type) {
    case "BEARER_TOKEN":
      headers["Authorization"] = `Bearer ${secret.token}`;
      break;
    case "API_KEY":
      headers[secret.headerName || "X-API-Key"] = secret.apiKey;
      break;
    case "BASIC_AUTH": {
      const encoded = Buffer.from(
        `${secret.username}:${secret.password}`,
      ).toString("base64");
      headers["Authorization"] = `Basic ${encoded}`;
      break;
    }
    case "CUSTOM_HEADER":
      headers[secret.headerName] = secret.value;
      break;
  }
}

const httpHandler: NodeHandler<HttpConfig> = async (
  config: HttpConfig,
  _results: ExecutionResults,
  context?: NodeExecutionContext,
): Promise<NodeExecutionResult> => {
  const { url, method = "GET", headers = {}, body, credentialId } = config;

  if (!url || typeof url !== "string") {
    throw new Error("HTTP node requires a valid 'url' string.");
  }

  const normalizedMethod = method.toUpperCase();
  const hasBody =
    body !== undefined &&
    body !== null &&
    normalizedMethod !== "GET" &&
    normalizedMethod !== "HEAD";

  const finalHeaders: Record<string, string> = { ...headers };

  if (credentialId) {
    await applyCredentialHeaders(credentialId, context?.orgId, finalHeaders);
  }

  let serializedBody: string | undefined;

  if (hasBody) {
    if (typeof body === "string") {
      serializedBody = body;
    } else {
      serializedBody = JSON.stringify(body);
      if (
        !Object.keys(finalHeaders).some(
          (k) => k.toLowerCase() === "content-type"
        )
      ) {
        finalHeaders["Content-Type"] = "application/json";
      }
    }
  }

  const response = await fetch(url, {
    method: normalizedMethod,
    headers: finalHeaders,
    body: serializedBody,
    signal: AbortSignal.timeout(10000),
  });

  const contentType = response.headers.get("content-type") ?? "";
  let data: unknown;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  return {
    output: {
      status: response.status,
      ok: response.ok,
      data,
    },
  };
};


export const nodeRegistry = new Map<string, NodeHandler<any>>([
  ["webhook", webhookHandler],
  ["set", setHandler],
  ["if", ifHandler],
  ["http", httpHandler],
]);