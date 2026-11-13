import { demoStore } from "./demoStore.js";
import { createRegistrations } from "../features/registrations/registrations.js";

export const registrations = createRegistrations(demoStore);
