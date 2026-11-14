import type { VarSpec } from './spec.ts';

/** Read by scripts/backup.sh (the GitHub Actions backup job), not by the app. */
export const backupSpec = [
	{
		key: 'BACKUP_S3_BUCKET',
		group: 'Backups',
		description:
			'Private bucket for database dumps (a dump holds emails, so never the public photo bucket). Unset keeps the dump in `BACKUP_DIR`.',
		usedBy: ['backup'],
	},
	{
		key: 'BACKUP_S3_ENDPOINT',
		group: 'Backups',
		description: 'S3 endpoint of Garage, R2, B2 and so on. Unset uses AWS.',
		usedBy: ['backup'],
	},
	{
		key: 'AWS_ACCESS_KEY_ID',
		group: 'Backups',
		description: 'Access key for the backup bucket.',
		required: 'BACKUP_S3_BUCKET is set',
		usedBy: ['backup'],
	},
	{
		key: 'AWS_SECRET_ACCESS_KEY',
		group: 'Backups',
		description: 'Secret key for the backup bucket.',
		required: 'BACKUP_S3_BUCKET is set',
		secret: true,
		usedBy: ['backup'],
	},
	{
		key: 'AWS_DEFAULT_REGION',
		group: 'Backups',
		description: 'Region of the backup bucket: `garage` for Garage, `auto` for Cloudflare R2.',
		required: 'BACKUP_S3_BUCKET is set',
		usedBy: ['backup'],
	},
	{
		key: 'BACKUP_DIR',
		group: 'Backups',
		description: 'Where the dump is written.',
		default: './backups',
		usedBy: ['backup'],
	},
	{
		key: 'KEEP_DAYS',
		group: 'Backups',
		description: 'Uploaded dumps older than this many days are deleted.',
		default: '30',
		usedBy: ['backup'],
	},
] as const satisfies readonly VarSpec[];
