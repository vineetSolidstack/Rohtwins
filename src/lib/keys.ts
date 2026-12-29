/** Per-user data, synced to the account. */
export const USER_KEYS = ["logs", "draft", "body", "profile", "mealPlan", "activeProgram"] as const;
/** Shared content, edited by the app owner and seen by everyone. */
export const CONTENT_KEYS = ["exercises", "programs"] as const;
