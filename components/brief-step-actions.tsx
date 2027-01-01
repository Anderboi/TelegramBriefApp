"use client";

import { createContext } from "react";

/** UI-only context; never persists a different navigation or validation state. */
export const BriefStepActionsContext = createContext({ submitText: "Далее" });
