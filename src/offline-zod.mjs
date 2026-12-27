import { config } from "zod/v4/core";

// Use Zod’s normal interpreter for the offline page, even with a permissive CSP.
config({ jitless: true });

// The page does not use z.compile(). Fail closed if a future feature requests it.
export class Doc {
  constructor() {
    throw new Error("Runtime code generation is disabled in this offline build.");
  }
}
