/**
 * The email seam. Core services call `notify()` (packages/core/src/notifications), which writes the in-app
 * row and then asks this provider to deliver a plain-text email. Swapping vendors = a new file in providers/.
 */
export type EmailMessage = { to: string; subject: string; text: string };

export interface EmailProvider {
	readonly name: string;
	send(message: EmailMessage): Promise<void>;
}
