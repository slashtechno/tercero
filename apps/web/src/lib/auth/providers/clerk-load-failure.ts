/** ClerkProvider loads its scripts without a way to catch a failure, so one arrives as an unhandled rejection. */
export const isClerkLoadFailure = (reason: unknown) =>
	reason instanceof Error &&
	'code' in reason &&
	String(reason.code).startsWith('failed_to_load_clerk');
