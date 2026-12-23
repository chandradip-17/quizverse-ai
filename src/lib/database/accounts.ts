import type { Profile } from "@/types";
import { callFunction, type Queryable } from "./pg";

/** Email accounts and sign-ins (db/migrations/0003_accounts.sql). Passwords and tokens arrive hashed. */
export const accounts = (db: Queryable) => ({
  /** False when the email already has an account. Emails compare without regard to case. */
  register: (profile: Profile, email: string, hash: string) =>
    callFunction<boolean>(db, "qv_register", { p: profile, p_email: email, p_hash: hash }),
  find: (email: string) => callFunction<{ id: string; hash: string } | null>(db, "qv_find_account", { p_email: email }),
  hashOf: (id: string) => callFunction<string | null>(db, "qv_account_hash", { p_id: id }),
  openLogin: (id: string, token: string, days: number) =>
    callFunction<void>(db, "qv_open_login", { p_id: id, p_token: token, p_days: days }),
  profileFor: (token: string) => callFunction<Profile | null>(db, "qv_login_profile", { p_token: token }),
  closeLogin: (token: string) => callFunction<void>(db, "qv_close_login", { p_token: token }),
  /** Signs out every other device. */
  setPassword: (id: string, hash: string, keepToken: string) =>
    callFunction<void>(db, "qv_set_password", { p_id: id, p_hash: hash, p_keep: keepToken }),
});
