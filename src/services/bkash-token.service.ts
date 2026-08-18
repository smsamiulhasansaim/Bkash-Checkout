import type { AxiosInstance } from "axios";
import type { Redis } from "ioredis";
import { env } from "../config/env";
import { BKASH_ENDPOINTS } from "../config/bkash-endpoints";
import { toBkashApiError } from "../lib/bkash-http-client";
import type { BkashTokenGrantResponse, CachedToken } from "../types/bkash.types";

const REFRESH_MARGIN_MS = 10 * 60 * 1000; // refresh 10 minutes before actual expiry
const TOKEN_KEY = "bkash:token";
const LOCK_KEY = "bkash:token:lock";
const LOCK_TTL_MS = 15_000;
const LOCK_WAIT_RETRIES = 10;
const LOCK_WAIT_DELAY_MS = 500;

export class BkashTokenService {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly http: AxiosInstance,
    private readonly redis: Redis,
  ) {}

  async getValidIdToken(): Promise<string> {
    const cached = await this.readCachedToken();
    if (cached && cached.expiresAt > Date.now()) {
      return cached.idToken;
    }

    const lockAcquired = await this.acquireLock();
    if (!lockAcquired) {
      const token = await this.waitForFreshToken();
      if (token) {
        return token;
      }
      // fall through: previous lock holder may have crashed, try anyway
    }

    try {
      if (cached?.refreshToken) {
        try {
          return await this.refreshToken(cached.refreshToken);
        } catch {
          return await this.grantToken();
        }
      }
      return await this.grantToken();
    } finally {
      if (lockAcquired) {
        await this.releaseLock();
      }
    }
  }

  startAutoRefresh(): void {
    if (this.refreshTimer) {
      return;
    }
    this.refreshTimer = setInterval(() => {
      this.getValidIdToken().catch((error) => {
        console.error("bKash token auto-refresh failed", error);
      });
    }, 50 * 60 * 1000); // check every 50 minutes
    this.refreshTimer.unref?.();
  }

  stopAutoRefresh(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private async grantToken(): Promise<string> {
    try {
      const response = await this.http.post<BkashTokenGrantResponse>(
        BKASH_ENDPOINTS.tokenGrant,
        {
          app_key: env.bkash.appKey,
          app_secret: env.bkash.appSecret,
        },
        {
          headers: {
            username: env.bkash.username,
            password: env.bkash.password,
          },
        },
      );
      await this.cacheToken(response.data);
      return response.data.id_token;
    } catch (error) {
      throw toBkashApiError(error, "Failed to grant bKash token");
    }
  }

  private async refreshToken(refreshToken: string): Promise<string> {
    try {
      const response = await this.http.post<BkashTokenGrantResponse>(
        BKASH_ENDPOINTS.tokenRefresh,
        {
          app_key: env.bkash.appKey,
          app_secret: env.bkash.appSecret,
          refresh_token: refreshToken,
        },
        {
          headers: {
            username: env.bkash.username,
            password: env.bkash.password,
          },
        },
      );
      await this.cacheToken(response.data);
      return response.data.id_token;
    } catch (error) {
      throw toBkashApiError(error, "Failed to refresh bKash token");
    }
  }

  private async cacheToken(data: BkashTokenGrantResponse): Promise<void> {
    const cached: CachedToken = {
      idToken: data.id_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + data.expires_in * 1000 - REFRESH_MARGIN_MS,
    };
    await this.redis.set(TOKEN_KEY, JSON.stringify(cached), "EX", data.expires_in);
  }

  private async readCachedToken(): Promise<CachedToken | null> {
    const raw = await this.redis.get(TOKEN_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as CachedToken;
    } catch {
      return null;
    }
  }

  private async acquireLock(): Promise<boolean> {
    const result = await this.redis.set(LOCK_KEY, "1", "PX", LOCK_TTL_MS, "NX");
    return result === "OK";
  }

  private async releaseLock(): Promise<void> {
    await this.redis.del(LOCK_KEY);
  }

  private async waitForFreshToken(): Promise<string | null> {
    for (let attempt = 0; attempt < LOCK_WAIT_RETRIES; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, LOCK_WAIT_DELAY_MS));
      const cached = await this.readCachedToken();
      if (cached && cached.expiresAt > Date.now()) {
        return cached.idToken;
      }
    }
    return null;
  }
}
