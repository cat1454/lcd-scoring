import type { Database } from "@/prisma/test-database";

import type { RankingDatabase } from "./ranking-board";

type HookTiming = "before" | "after";

export interface ModelHook {
  model: "EvaluationPeriod" | "RankingResult" | "DossierEntry";
  method: "first" | "all";
  timing: HookTiming;
  run: () => void | Promise<void>;
}

function wrapModelQuery<T extends object>(query: T, hooks: readonly ModelHook[]): T {
  const fired = new Set<ModelHook>();
  const runHooks = async (method: string, timing: HookTiming) => {
    for (const hook of hooks) {
      if (hook.method === method && hook.timing === timing && !fired.has(hook)) {
        fired.add(hook);
        await hook.run();
      }
    }
  };
  const wrap = <U extends object>(target: U): U =>
    new Proxy(target, {
      get(current, prop) {
        const value = Reflect.get(current, prop, current);
        if (typeof value !== "function") return value;
        if (prop === "first" || prop === "all") {
          return async (...args: unknown[]) => {
            await runHooks(prop, "before");
            const result = await Reflect.apply(value, current, args);
            await runHooks(prop, "after");
            return result;
          };
        }
        return (...args: unknown[]) => {
          const next = Reflect.apply(value, current, args);
          return next && typeof next === "object" && typeof next.then !== "function" ? wrap(next) : next;
        };
      },
    });
  return wrap(query);
}

/** Bọc các truy vấn ORM để giả lập thao tác đồng thời trong test CSDL. */
export function wrapDbHooks(baseDb: Database, hooks: readonly ModelHook[]): RankingDatabase {
  const byModel = new Map<string, object>();
  const publicModels = new Proxy(baseDb.orm.public, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (typeof prop !== "string" || !value || typeof value !== "object") return value;
      const modelHooks = hooks.filter((hook) => hook.model === prop);
      if (modelHooks.length === 0) return value;
      if (!byModel.has(prop)) byModel.set(prop, wrapModelQuery(value, modelHooks));
      return byModel.get(prop);
    },
  });
  const orm = new Proxy(baseDb.orm, {
    get(target, prop) {
      return prop === "public" ? publicModels : Reflect.get(target, prop, target);
    },
  });
  return { orm } as RankingDatabase;
}
