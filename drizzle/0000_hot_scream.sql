CREATE TABLE `assignments` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`class_id` varchar(36),
	`child_id` varchar(36),
	`story_id` varchar(36),
	`skill_id` varchar(36),
	`title` varchar(160) NOT NULL,
	`due_on` varchar(20) NOT NULL,
	`created_by` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`session_id` varchar(36),
	`child_id` varchar(36) NOT NULL,
	`skill_id` varchar(36) NOT NULL,
	`item_id` varchar(36),
	`result` enum('correct','not_yet','skipped') NOT NULL,
	`tries` int NOT NULL DEFAULT 1,
	`ms` int NOT NULL DEFAULT 2000,
	`created_offline` boolean NOT NULL DEFAULT false,
	`client_uuid` varchar(64) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attempts_id` PRIMARY KEY(`id`),
	CONSTRAINT `attempts_client_uuid_uq` UNIQUE(`client_uuid`)
);
--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36),
	`actor_user_id` varchar(36),
	`action` varchar(96) NOT NULL,
	`target_type` varchar(64) NOT NULL,
	`target_id` varchar(64),
	`meta` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `children` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`nickname` varchar(48) NOT NULL,
	`avatar_key` varchar(32) NOT NULL,
	`age_band` int NOT NULL,
	`class_level` enum('balvatika','class_1','class_2','class_3') NOT NULL,
	`home_language` enum('en','kn','hi') NOT NULL,
	`learning_language` enum('en','kn','hi') NOT NULL,
	`placement_done` boolean NOT NULL DEFAULT false,
	`consent_id` varchar(36) NOT NULL,
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `children_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `class_members` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`class_id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`consent_id` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `class_members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `classes` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`name` varchar(120) NOT NULL,
	`class_level` enum('balvatika','class_1','class_2','class_3') NOT NULL,
	`teacher_id` varchar(36) NOT NULL,
	`language` enum('en','kn','hi') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `classes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `consent_requests` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`class_id` varchar(36) NOT NULL,
	`child_nickname` varchar(48) NOT NULL,
	`age_band` int NOT NULL DEFAULT 7,
	`home_language` enum('en','kn','hi') NOT NULL DEFAULT 'kn',
	`parent_contact_enc` varchar(255) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`demo_plain_token` varchar(96),
	`status` enum('pending','consented','declined','expired') NOT NULL DEFAULT 'pending',
	`reminders_sent` int NOT NULL DEFAULT 0,
	`last_reminder_at` timestamp,
	`consent_id` varchar(36),
	`child_id` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `consent_requests_id` PRIMARY KEY(`id`),
	CONSTRAINT `consent_req_token_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `consents` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`child_id` varchar(36),
	`guardian_user_id` varchar(36) NOT NULL,
	`verification_id` varchar(36) NOT NULL,
	`notice_version` varchar(32) NOT NULL,
	`language` enum('en','kn','hi') NOT NULL DEFAULT 'en',
	`purposes` json NOT NULL,
	`given_at` timestamp NOT NULL DEFAULT (now()),
	`withdrawn_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `consents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `data_requests` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`child_id` varchar(36),
	`type` enum('export','delete') NOT NULL,
	`status` enum('pending','completed') NOT NULL DEFAULT 'completed',
	`completed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `data_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guardian_verifications` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`method` enum('digilocker_token_simulated','declared_details_with_otp_simulated') NOT NULL,
	`verified_at` timestamp NOT NULL DEFAULT (now()),
	`reference` varchar(120) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `guardian_verifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `integrations` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`kind` enum('whatsapp','sms','email','digilocker') NOT NULL,
	`status` enum('active','paused') NOT NULL DEFAULT 'active',
	`simulated` boolean NOT NULL DEFAULT true,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invites` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`role` enum('parent','teacher','school_admin','content_reviewer') NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`used_at` timestamp,
	`created_by` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invites_id` PRIMARY KEY(`id`),
	CONSTRAINT `invites_token_hash_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` varchar(36) NOT NULL,
	`skill_id` varchar(36) NOT NULL,
	`kind` enum('letter_sound','trace','word','word_build','picture_choice','count','number_line','place_value','ten_frame','coins','shape') NOT NULL,
	`payload` json NOT NULL,
	`audio_text` varchar(240) NOT NULL,
	`illustration_key` varchar(48),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `job_runs` (
	`id` varchar(36) NOT NULL,
	`job_name` varchar(64) NOT NULL,
	`status` enum('running','succeeded','failed') NOT NULL,
	`summary` text,
	`started_at` timestamp NOT NULL DEFAULT (now()),
	`finished_at` timestamp,
	CONSTRAINT `job_runs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lakshya_targets` (
	`id` varchar(36) NOT NULL,
	`class_level` enum('balvatika','class_1','class_2','class_3') NOT NULL,
	`domain` enum('literacy','numeracy') NOT NULL,
	`description` text NOT NULL,
	`wcpm_low` int,
	`wcpm_high` int,
	`source` varchar(240) NOT NULL,
	`verify_note` varchar(240) NOT NULL DEFAULT 'Check the current NIPUN Bharat Lakshya document for state updates.',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lakshya_targets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`role` enum('parent','teacher','school_admin','content_reviewer') NOT NULL,
	`status` enum('active','invited','revoked') NOT NULL DEFAULT 'active',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `memberships_org_user_uq` UNIQUE(`org_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`title` varchar(160) NOT NULL,
	`body` text NOT NULL,
	`read_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` varchar(36) NOT NULL,
	`kind` enum('family','school') NOT NULL,
	`name` varchar(160) NOT NULL,
	`district` varchar(120) NOT NULL DEFAULT 'Hassan',
	`languages` json NOT NULL,
	`settings` json NOT NULL,
	`is_demo` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `outbox` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36),
	`channel` enum('whatsapp','sms','email','digilocker') NOT NULL,
	`recipient_masked` varchar(160) NOT NULL,
	`subject` varchar(200) NOT NULL,
	`body` text NOT NULL,
	`simulated` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `outbox_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `passages` (
	`id` varchar(36) NOT NULL,
	`language` enum('en','kn','hi') NOT NULL,
	`class_level` enum('balvatika','class_1','class_2','class_3') NOT NULL,
	`title` varchar(160) NOT NULL,
	`text` text NOT NULL,
	`word_count` int NOT NULL,
	`questions` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `passages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `password_resets` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`used_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `password_resets_id` PRIMARY KEY(`id`),
	CONSTRAINT `password_resets_token_hash_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `play_sessions` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`started_at` timestamp NOT NULL DEFAULT (now()),
	`ended_at` timestamp,
	`duration_seconds` int NOT NULL DEFAULT 0,
	`device_mode` enum('home','class') NOT NULL DEFAULT 'home',
	`activities` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `play_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reading_attempts` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`story_id` varchar(36),
	`passage_id` varchar(36),
	`mode` enum('buddy','auto_confirmed','simulated') NOT NULL DEFAULT 'buddy',
	`started_at` timestamp NOT NULL DEFAULT (now()),
	`seconds` int NOT NULL,
	`words_attempted` int NOT NULL,
	`errors` json NOT NULL,
	`wcpm` double NOT NULL,
	`accuracy` double NOT NULL,
	`comprehension_correct` int NOT NULL DEFAULT 0,
	`comprehension_total` int NOT NULL DEFAULT 0,
	`band` enum('beginning','approaching','meeting','above') NOT NULL,
	`assessed_by` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reading_attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recordings` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`reading_attempt_id` varchar(36) NOT NULL,
	`file_path_enc` varchar(255) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `recordings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`ip` varchar(64),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_token_hash_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `skill_states` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`skill_id` varchar(36) NOT NULL,
	`p_known` double NOT NULL DEFAULT 0.15,
	`status` enum('not_started','learning','nearly','secure') NOT NULL DEFAULT 'not_started',
	`last_seen_at` timestamp,
	`next_review_at` timestamp,
	`leitner_box` int NOT NULL DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `skill_states_id` PRIMARY KEY(`id`),
	CONSTRAINT `skill_states_child_skill_uq` UNIQUE(`child_id`,`skill_id`)
);
--> statement-breakpoint
CREATE TABLE `skills` (
	`id` varchar(36) NOT NULL,
	`code` varchar(64) NOT NULL,
	`language` enum('en','kn','hi') NOT NULL,
	`domain` enum('letters','vowel_signs','words','reading','numbers','operations','shapes','money') NOT NULL,
	`title` varchar(160) NOT NULL,
	`symbol` varchar(32) NOT NULL,
	`prerequisites` json NOT NULL,
	`bkt_params` json NOT NULL,
	`level` int NOT NULL DEFAULT 1,
	`review_note` varchar(120) NOT NULL DEFAULT 'Sample curriculum, needs educator review',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `skills_id` PRIMARY KEY(`id`),
	CONSTRAINT `skills_code_uq` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `stickers` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`sticker_key` varchar(48) NOT NULL,
	`earned_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stickers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stories` (
	`id` varchar(36) NOT NULL,
	`language` enum('en','kn','hi') NOT NULL,
	`level` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`topic` varchar(48) NOT NULL DEFAULT 'animals',
	`pages` json NOT NULL,
	`words` json NOT NULL,
	`letters_used` json NOT NULL,
	`questions` json NOT NULL,
	`decodability_score` double NOT NULL DEFAULT 0.95,
	`source` enum('seed','llm_proposed','reviewer') NOT NULL DEFAULT 'seed',
	`status` enum('draft','in_review','approved','retired') NOT NULL DEFAULT 'approved',
	`review_notes` text,
	`reviewed_by` varchar(36),
	`reviewed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `stories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`name` varchar(160) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`platform_role` enum('none','content_reviewer','platform_admin') NOT NULL DEFAULT 'none',
	`locale` enum('en','kn','hi') NOT NULL DEFAULT 'en',
	`theme` enum('light','dark') NOT NULL DEFAULT 'light',
	`failed_logins` int NOT NULL DEFAULT 0,
	`locked_until` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_uq` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE INDEX `assignments_org_idx` ON `assignments` (`org_id`);--> statement-breakpoint
CREATE INDEX `attempts_org_idx` ON `attempts` (`org_id`);--> statement-breakpoint
CREATE INDEX `attempts_child_idx` ON `attempts` (`child_id`);--> statement-breakpoint
CREATE INDEX `audit_log_org_idx` ON `audit_log` (`org_id`);--> statement-breakpoint
CREATE INDEX `audit_log_action_idx` ON `audit_log` (`action`);--> statement-breakpoint
CREATE INDEX `children_org_idx` ON `children` (`org_id`);--> statement-breakpoint
CREATE INDEX `class_members_org_idx` ON `class_members` (`org_id`);--> statement-breakpoint
CREATE INDEX `class_members_class_idx` ON `class_members` (`class_id`);--> statement-breakpoint
CREATE INDEX `class_members_child_idx` ON `class_members` (`child_id`);--> statement-breakpoint
CREATE INDEX `classes_org_idx` ON `classes` (`org_id`);--> statement-breakpoint
CREATE INDEX `classes_teacher_idx` ON `classes` (`teacher_id`);--> statement-breakpoint
CREATE INDEX `consent_req_org_idx` ON `consent_requests` (`org_id`);--> statement-breakpoint
CREATE INDEX `consents_org_idx` ON `consents` (`org_id`);--> statement-breakpoint
CREATE INDEX `consents_child_idx` ON `consents` (`child_id`);--> statement-breakpoint
CREATE INDEX `data_requests_org_idx` ON `data_requests` (`org_id`);--> statement-breakpoint
CREATE INDEX `gv_user_idx` ON `guardian_verifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `gv_org_idx` ON `guardian_verifications` (`org_id`);--> statement-breakpoint
CREATE INDEX `integrations_org_idx` ON `integrations` (`org_id`);--> statement-breakpoint
CREATE INDEX `invites_org_idx` ON `invites` (`org_id`);--> statement-breakpoint
CREATE INDEX `items_skill_idx` ON `items` (`skill_id`);--> statement-breakpoint
CREATE INDEX `job_runs_name_idx` ON `job_runs` (`job_name`);--> statement-breakpoint
CREATE INDEX `memberships_org_idx` ON `memberships` (`org_id`);--> statement-breakpoint
CREATE INDEX `memberships_user_idx` ON `memberships` (`user_id`);--> statement-breakpoint
CREATE INDEX `notifications_org_idx` ON `notifications` (`org_id`);--> statement-breakpoint
CREATE INDEX `notifications_user_idx` ON `notifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `outbox_org_idx` ON `outbox` (`org_id`);--> statement-breakpoint
CREATE INDEX `passages_lang_class_idx` ON `passages` (`language`,`class_level`);--> statement-breakpoint
CREATE INDEX `play_sessions_org_idx` ON `play_sessions` (`org_id`);--> statement-breakpoint
CREATE INDEX `play_sessions_child_idx` ON `play_sessions` (`child_id`);--> statement-breakpoint
CREATE INDEX `reading_attempts_org_idx` ON `reading_attempts` (`org_id`);--> statement-breakpoint
CREATE INDEX `reading_attempts_child_idx` ON `reading_attempts` (`child_id`);--> statement-breakpoint
CREATE INDEX `recordings_org_idx` ON `recordings` (`org_id`);--> statement-breakpoint
CREATE INDEX `recordings_child_idx` ON `recordings` (`child_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `skill_states_org_idx` ON `skill_states` (`org_id`);--> statement-breakpoint
CREATE INDEX `skills_lang_domain_idx` ON `skills` (`language`,`domain`);--> statement-breakpoint
CREATE INDEX `stickers_org_idx` ON `stickers` (`org_id`);--> statement-breakpoint
CREATE INDEX `stickers_child_idx` ON `stickers` (`child_id`);--> statement-breakpoint
CREATE INDEX `stories_lang_level_idx` ON `stories` (`language`,`level`);--> statement-breakpoint
CREATE INDEX `stories_status_idx` ON `stories` (`status`);