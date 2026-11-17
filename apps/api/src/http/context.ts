import type { VerifiedSubject } from '@tercero/auth';
import type { Principal } from '@tercero/authz';
import type { Ctx } from '@tercero/core';

/** Base variables available on every request. */
export type AppEnv = {
	Variables: {
		ctx: Ctx;
		/** Who the sign-in token names, before the database is read. */
		subject: VerifiedSubject | null;
		principal: Principal | null;
		/** The token is valid but its account was deleted here. */
		accountDeleted: boolean;
	};
};

/** After `requireAuth`: principal is guaranteed. Only member/staff/admin tiers use this. */
export type AuthedEnv = {
	Variables: {
		ctx: Ctx;
		subject: VerifiedSubject | null;
		principal: Principal;
		accountDeleted: boolean;
	};
};
