import type { Principal } from '@tercero/authz';
import type { Ctx } from '@tercero/core';

/** Base variables available on every request. */
export type AppEnv = {
	Variables: {
		ctx: Ctx;
		principal: Principal | null;
	};
};

/** After `requireAuth`: principal is guaranteed. Only member/staff/admin tiers use this. */
export type AuthedEnv = {
	Variables: {
		ctx: Ctx;
		principal: Principal;
	};
};
