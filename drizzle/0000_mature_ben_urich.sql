CREATE TABLE `pieces` (
	`id` text PRIMARY KEY NOT NULL,
	`details` text NOT NULL,
	`stock` integer NOT NULL,
	`published` integer NOT NULL,
	`created` integer NOT NULL,
	`revision` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`note` text NOT NULL,
	`lines` text NOT NULL,
	`status` text NOT NULL,
	`sample` integer NOT NULL,
	`created` integer NOT NULL,
	`acceptance` text
);
--> statement-breakpoint
CREATE TABLE `studio` (
	`id` text PRIMARY KEY NOT NULL,
	`profile` text NOT NULL
);
