import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { ownerOnly } from "./auth";
import type { Bindings } from "./env";
import { ConflictError, NotFoundError, readState, removeSession, start, stop } from "./store";

const app = new Hono<{ Bindings: Bindings }>().basePath("/api");

app.get("/state", async (c) => c.json(await readState(c.env.CLOCK)));

app.use("/auth", ...ownerOnly);
app.post("/auth", (c) => c.body(null, 204));

app.use("/clock/*", ...ownerOnly);
app.post("/clock/start", async (c) => c.json(await start(c.env.CLOCK)));
app.post("/clock/stop", async (c) => c.json(await stop(c.env.CLOCK)));

app.use("/sessions/*", ...ownerOnly);
app.delete("/sessions/:id", async (c) => c.json(await removeSession(c.env.CLOCK, c.req.param("id"))));

app.onError((err, c) => {
  if (err instanceof ConflictError) return c.json({ error: err.message }, 409);
  if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
  if (err instanceof HTTPException) return err.getResponse();
  console.error(err);
  return c.json({ error: "internal error" }, 500);
});

export default app;
