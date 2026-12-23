CREATE TABLE `studio_keys` (
	`user_id` text PRIMARY KEY NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL,
	`unlock_hash` text,
	`expires` integer DEFAULT 0 NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`window_end` integer DEFAULT 0 NOT NULL
);
