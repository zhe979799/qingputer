export interface AccountProfile {
  uid: number;
  email: string | null;
  nickName: string | null;
  headImg: string | null;
}

export interface AccountSession {
  serviceBaseUrl: string;
  token: string;
  workspaceId: string | null;
  user: AccountProfile | null;
}

export interface LoginWithEmailCodePayload {
  serviceBaseUrl: string;
  email: string;
  code: string;
}

const ACCOUNT_STORAGE_KEY = "qp-account-session";
const ACCOUNT_BASE_URL_STORAGE_KEY = "qp-account-base-url";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractErrorMessage(payload: unknown): string | null {
  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }
  if (!isRecord(payload)) {
    return null;
  }

  const candidates = [
    payload.message,
    payload.detail,
    payload.msg,
    payload.error,
  ];
  for (const item of candidates) {
    if (typeof item === "string" && item.trim()) {
      return item;
    }
  }

  if (typeof payload.code === "number" && payload.code !== 0) {
    return `请求失败（code=${payload.code}）`;
  }

  return null;
}

function unwrapBusinessPayload<T>(payload: unknown): T {
  if (!isRecord(payload) || typeof payload.code !== "number") {
    return payload as T;
  }
  if (payload.code !== 0) {
    throw new Error(extractErrorMessage(payload) ?? "请求失败");
  }
  return payload.data as T;
}

function buildServiceUrl(serviceBaseUrl: string, path: string): string {
  const base = normalizeServiceBaseUrl(serviceBaseUrl);
  const normalizedPath = path.replace(/^\/+/, "");
  return new URL(normalizedPath, `${base}/`).toString();
}

export function normalizeServiceBaseUrl(value: string): string {
  const raw = value.trim();
  if (!raw) {
    throw new Error("请输入服务地址");
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    throw new Error("服务地址格式不正确");
  }

  const pathname = url.pathname.replace(/\/+$/, "");
  if (!pathname) {
    url.pathname = "/api";
  } else {
    url.pathname = pathname;
  }

  url.search = "";
  url.hash = "";
  return url.toString().replace(/\/+$/, "");
}

async function serviceRequest<T>(
  serviceBaseUrl: string,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    workspaceId?: string | null;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const headers = new Headers({
    Accept: "application/json",
  });
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("token", options.token);
  }
  if (options.workspaceId) {
    headers.set("wsId", options.workspaceId);
  }

  const response = await fetch(buildServiceUrl(serviceBaseUrl, path), {
    method: options.method ?? "GET",
    headers,
    credentials: "include",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  const raw = await response.text();
  let payload: unknown = null;
  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown;
    } catch {
      payload = raw;
    }
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(payload) ??
        `${response.status} ${response.statusText || "Request Failed"}`,
    );
  }

  return unwrapBusinessPayload<T>(payload);
}

function coerceAccountProfile(payload: unknown): AccountProfile | null {
  if (!isRecord(payload) || typeof payload.uid !== "number") {
    return null;
  }
  return {
    uid: payload.uid,
    email: typeof payload.email === "string" ? payload.email : null,
    nickName: typeof payload.nickName === "string" ? payload.nickName : null,
    headImg: typeof payload.headImg === "string" ? payload.headImg : null,
  };
}

export function loadStoredAccountBaseUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return window.localStorage.getItem(ACCOUNT_BASE_URL_STORAGE_KEY) ?? "";
}

export function persistAccountBaseUrl(serviceBaseUrl: string) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(
    ACCOUNT_BASE_URL_STORAGE_KEY,
    normalizeServiceBaseUrl(serviceBaseUrl),
  );
}

export function loadStoredAccountSession(): AccountSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(ACCOUNT_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed) || typeof parsed.token !== "string" || typeof parsed.serviceBaseUrl !== "string") {
      return null;
    }

    return {
      token: parsed.token,
      serviceBaseUrl: normalizeServiceBaseUrl(parsed.serviceBaseUrl),
      workspaceId: typeof parsed.workspaceId === "string" ? parsed.workspaceId : null,
      user: coerceAccountProfile(parsed.user),
    };
  } catch {
    return null;
  }
}

export function persistAccountSession(session: AccountSession) {
  if (typeof window === "undefined") {
    return;
  }
  const normalized = {
    ...session,
    serviceBaseUrl: normalizeServiceBaseUrl(session.serviceBaseUrl),
  };
  window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(normalized));
  window.localStorage.setItem(ACCOUNT_BASE_URL_STORAGE_KEY, normalized.serviceBaseUrl);
}

export function clearStoredAccountSession() {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(ACCOUNT_STORAGE_KEY);
}

export async function sendEmailLoginCode(serviceBaseUrl: string, email: string) {
  await serviceRequest<void>(serviceBaseUrl, "user/email/code/send", {
    method: "POST",
    body: {
      email,
      scene: "LOGIN",
      clientType: "WEB/APP",
    },
  });
}

export async function fetchCurrentUser(
  serviceBaseUrl: string,
  token: string,
  workspaceId?: string | null,
): Promise<AccountProfile | null> {
  const data = await serviceRequest<unknown>(serviceBaseUrl, "user", {
    token,
    workspaceId,
  });
  return coerceAccountProfile(data);
}

export async function loginWithEmailCode(
  payload: LoginWithEmailCodePayload,
): Promise<AccountSession> {
  const serviceBaseUrl = normalizeServiceBaseUrl(payload.serviceBaseUrl);
  const ticketResult = await serviceRequest<unknown[]>(
    serviceBaseUrl,
    "user/email/code/loginOrSignup",
    {
      method: "POST",
      body: {
        email: payload.email,
        code: payload.code,
      },
    },
  );

  const loginSeed = Array.isArray(ticketResult) ? ticketResult[0] : null;
  if (!isRecord(loginSeed) || typeof loginSeed.uid !== "number" || typeof loginSeed.ticket !== "string") {
    throw new Error("验证码登录返回异常");
  }

  const loginResult = await serviceRequest<{ token?: string }>(
    serviceBaseUrl,
    "user/login/uid",
    {
      method: "POST",
      body: {
        uid: loginSeed.uid,
        ticket: loginSeed.ticket,
      },
    },
  );

  if (!loginResult?.token) {
    throw new Error("未获取到登录令牌");
  }

  const workspaceResult = await serviceRequest<{ wsId?: number | null } | null>(
    serviceBaseUrl,
    "ws/workspaceAndMemberInfo",
    {
      token: loginResult.token,
    },
  );

  const workspaceId =
    workspaceResult && typeof workspaceResult.wsId === "number"
      ? String(workspaceResult.wsId)
      : null;

  const user = await fetchCurrentUser(serviceBaseUrl, loginResult.token, workspaceId).catch(
    () => null,
  );

  return {
    serviceBaseUrl,
    token: loginResult.token,
    workspaceId,
    user,
  };
}

