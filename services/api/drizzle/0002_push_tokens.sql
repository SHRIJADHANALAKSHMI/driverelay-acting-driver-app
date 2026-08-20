CREATE TABLE `push_tokens` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `token` varchar(255) NOT NULL,
  `platform` varchar(20) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `push_tokens_id` PRIMARY KEY(`id`),
  CONSTRAINT `push_tokens_token_idx` UNIQUE(`token`),
  INDEX `push_tokens_user_idx` (`user_id`)
);
