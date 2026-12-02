import { bearerAuth } from "hono/bearer-auth";
import { createMiddleware } from "hono/factory";
import { timingSafeEqual } from "hono/utils/buffer";
import type { Bindings } from "./env";

const rateLimit = createMiddleware<{ Bindings: Bindings }>(async (c, next) => {
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const { success } = await c.env.OWNER_LIMITER.limit({ key: ip });
  if (!success) return c.json({ error: "too many attempts, try again in a minute" }, 429);
  await next();
});

const passwordCheck = bearerAuth({
  verifyToken: (token, c) => {
    const { PASSWORD } = c.env as Bindings;
    return Boolean(PASSWORD) && timingSafeEqual(token, PASSWORD);
  },
});

export const ownerOnly = [rateLimit, passwordCheck] as const;
