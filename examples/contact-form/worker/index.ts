import { answer, type Env } from "./contact";

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    return pathname === "/api/contact" ? answer(request, env) : env.ASSETS.fetch(request);
  },
};
