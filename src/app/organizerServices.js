import { demoStore } from "./demoStore.js";
import { createOrganizerAccounts } from "../features/organizers/accounts.js";
import { createOrganizerSession } from "../features/organizers/session.js";

export const organizerAccounts = createOrganizerAccounts(demoStore);
export const organizerSession = createOrganizerSession(organizerAccounts);
