CREATE TABLE `ai_analysis_results` (
	`id` varchar(36) NOT NULL,
	`inspection_photo_id` varchar(36),
	`booking_id` varchar(36) NOT NULL,
	`category` varchar(50) NOT NULL,
	`result_type` enum('NO_SIGNIFICANT_CHANGE','EXISTING_DAMAGE','POSSIBLE_NEW_DAMAGE','INCONCLUSIVE','RETAKE_REQUIRED') NOT NULL,
	`description` text NOT NULL,
	`confidence` float NOT NULL,
	`requires_review` boolean NOT NULL DEFAULT false,
	`before_photo_id` varchar(36),
	`after_photo_id` varchar(36),
	`evidence_region` json,
	`model` varchar(100) NOT NULL,
	`model_version` varchar(50) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_analysis_results_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36),
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(50) NOT NULL,
	`entity_id` varchar(36) NOT NULL,
	`changes` json,
	`ip_address` varchar(45),
	`user_agent` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `booking_events` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`from_state` varchar(50) NOT NULL,
	`to_state` varchar(50) NOT NULL,
	`triggered_by` varchar(36) NOT NULL,
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `booking_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` varchar(36) NOT NULL,
	`customer_id` varchar(36) NOT NULL,
	`vehicle_id` varchar(36) NOT NULL,
	`driver_id` varchar(36),
	`trip_type` enum('VEHICLE_DELIVERY','PERSONAL_DRIVER') NOT NULL,
	`status` enum('DRAFT','REQUESTED','SEARCHING_DRIVER','DRIVER_ASSIGNED','DRIVER_EN_ROUTE','DRIVER_ARRIVED','INSPECTION_PENDING','INSPECTION_COMPLETED','HANDOVER_PENDING','VEHICLE_HANDED_OVER','TRIP_STARTED','TRIP_IN_PROGRESS','TRIP_PAUSED','DESTINATION_REACHED','FINAL_INSPECTION_PENDING','FINAL_INSPECTION_COMPLETED','TRIP_COMPLETED','REPORT_PROCESSING','REPORT_READY','CANCELLED','DISPUTED') NOT NULL DEFAULT 'DRAFT',
	`pickup_address` text NOT NULL,
	`pickup_lat` double NOT NULL,
	`pickup_lng` double NOT NULL,
	`destination_address` text NOT NULL,
	`destination_lat` double NOT NULL,
	`destination_lng` double NOT NULL,
	`scheduled_at` timestamp,
	`notes` text,
	`planned_distance_km` float,
	`planned_duration_minutes` int,
	`estimated_price` float,
	`final_price` float,
	`cancelled_at` timestamp,
	`cancellation_reason` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `bookings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dispatch_requests` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`status` enum('PENDING','ACCEPTED','REJECTED','TIMEOUT','CANCELLED') NOT NULL DEFAULT 'PENDING',
	`score` float NOT NULL,
	`score_breakdown` json,
	`requested_at` timestamp NOT NULL DEFAULT (now()),
	`responded_at` timestamp,
	`timeout_at` timestamp NOT NULL,
	CONSTRAINT `dispatch_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `driver_verifications` (
	`id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`document_type` varchar(50) NOT NULL,
	`document_storage_key` varchar(500) NOT NULL,
	`status` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
	`reviewed_by` varchar(36),
	`reviewed_at` timestamp,
	`rejection_reason` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `driver_verifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `drivers` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`status` enum('PENDING_VERIFICATION','VERIFIED','SUSPENDED','REJECTED','INACTIVE') NOT NULL DEFAULT 'PENDING_VERIFICATION',
	`license_number` varchar(50),
	`experience_years` int NOT NULL DEFAULT 0,
	`service_area` json DEFAULT ('[]'),
	`is_available` boolean NOT NULL DEFAULT false,
	`rating` float NOT NULL DEFAULT 0,
	`completed_trips` int NOT NULL DEFAULT 0,
	`cancellation_rate` float NOT NULL DEFAULT 0,
	`current_lat` double,
	`current_lng` double,
	`location_updated_at` timestamp,
	`verified_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `drivers_id` PRIMARY KEY(`id`),
	CONSTRAINT `drivers_user_idx` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `inspection_items` (
	`id` varchar(36) NOT NULL,
	`inspection_id` varchar(36) NOT NULL,
	`category` varchar(50) NOT NULL,
	`is_required` boolean NOT NULL DEFAULT true,
	`is_completed` boolean NOT NULL DEFAULT false,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inspection_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inspection_photos` (
	`id` varchar(36) NOT NULL,
	`inspection_id` varchar(36) NOT NULL,
	`category` varchar(50) NOT NULL,
	`storage_key` varchar(500) NOT NULL,
	`thumbnail_key` varchar(500),
	`mime_type` varchar(50) NOT NULL,
	`size_bytes` int NOT NULL,
	`width` int,
	`height` int,
	`quality_score` float,
	`quality_issues` json,
	`gps_lat` double,
	`gps_lng` double,
	`captured_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inspection_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inspections` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`vehicle_id` varchar(36) NOT NULL,
	`inspector_id` varchar(36) NOT NULL,
	`stage` enum('CUSTOMER_BEFORE_HANDOVER','DRIVER_HANDOVER','TRIP_COMPLETION') NOT NULL,
	`completed_categories` json DEFAULT ('[]'),
	`total_categories` int NOT NULL DEFAULT 13,
	`is_complete` boolean NOT NULL DEFAULT false,
	`gps_lat` double,
	`gps_lng` double,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`completed_at` timestamp,
	CONSTRAINT `inspections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`title` varchar(255) NOT NULL,
	`body` text NOT NULL,
	`type` varchar(50) NOT NULL,
	`reference_id` varchar(36),
	`reference_type` varchar(50),
	`is_read` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `odometer_readings` (
	`id` varchar(36) NOT NULL,
	`inspection_id` varchar(36) NOT NULL,
	`photo_id` varchar(36) NOT NULL,
	`reading_km` float NOT NULL,
	`confidence` float NOT NULL,
	`raw_ocr_text` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`model_version` varchar(50) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `odometer_readings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`trip_id` varchar(36) NOT NULL,
	`status` enum('QUEUED','PROCESSING','READY','FAILED','REVIEW_REQUIRED') NOT NULL DEFAULT 'QUEUED',
	`report_data` json,
	`generated_at` timestamp,
	`failure_reason` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reports_id` PRIMARY KEY(`id`),
	CONSTRAINT `reports_booking_idx` UNIQUE(`booking_id`)
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`id` varchar(36) NOT NULL,
	`name` varchar(50) NOT NULL,
	`description` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `roles_id` PRIMARY KEY(`id`),
	CONSTRAINT `roles_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `route_snapshots` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`type` enum('PLANNED','ACTUAL') NOT NULL,
	`distance_km` float NOT NULL,
	`duration_minutes` int NOT NULL,
	`polyline` text,
	`waypoints` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `route_snapshots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `support_tickets` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`booking_id` varchar(36),
	`subject` varchar(255) NOT NULL,
	`description` text NOT NULL,
	`status` enum('OPEN','IN_PROGRESS','RESOLVED','CLOSED') NOT NULL DEFAULT 'OPEN',
	`priority` enum('LOW','MEDIUM','HIGH','URGENT') NOT NULL DEFAULT 'MEDIUM',
	`assigned_to` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `support_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_events` (
	`id` varchar(36) NOT NULL,
	`trip_id` varchar(36) NOT NULL,
	`event_type` varchar(50) NOT NULL,
	`description` text,
	`lat` double,
	`lng` double,
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trip_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_locations` (
	`id` varchar(36) NOT NULL,
	`trip_id` varchar(36) NOT NULL,
	`lat` double NOT NULL,
	`lng` double NOT NULL,
	`accuracy` float NOT NULL,
	`speed` float,
	`heading` float,
	`altitude` float,
	`timestamp` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trip_locations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trips` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`vehicle_id` varchar(36) NOT NULL,
	`started_at` timestamp,
	`completed_at` timestamp,
	`actual_distance_km` float,
	`actual_duration_minutes` int,
	`start_odometer_km` float,
	`end_odometer_km` float,
	`odometer_distance_km` float,
	`gps_distance_km` float,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trips_id` PRIMARY KEY(`id`),
	CONSTRAINT `trips_booking_idx` UNIQUE(`booking_id`)
);
--> statement-breakpoint
CREATE TABLE `user_roles` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`role_id` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_roles_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_roles_unique_idx` UNIQUE(`user_id`,`role_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(20),
	`password_hash` varchar(255) NOT NULL,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100) NOT NULL,
	`avatar_url` varchar(500),
	`email_verified` boolean NOT NULL DEFAULT false,
	`phone_verified` boolean NOT NULL DEFAULT false,
	`is_active` boolean NOT NULL DEFAULT true,
	`last_login_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_idx` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `vehicle_condition_findings` (
	`id` varchar(36) NOT NULL,
	`booking_id` varchar(36) NOT NULL,
	`category` varchar(50) NOT NULL,
	`result_type` varchar(50) NOT NULL,
	`description` text NOT NULL,
	`confidence` float NOT NULL,
	`before_photo_id` varchar(36),
	`after_photo_id` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vehicle_condition_findings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vehicle_photos` (
	`id` varchar(36) NOT NULL,
	`vehicle_id` varchar(36) NOT NULL,
	`storage_key` varchar(500) NOT NULL,
	`category` varchar(50),
	`mime_type` varchar(50) NOT NULL,
	`size_bytes` int NOT NULL,
	`width` int,
	`height` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vehicle_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` varchar(36) NOT NULL,
	`owner_id` varchar(36) NOT NULL,
	`make` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`color` varchar(50) NOT NULL,
	`registration_number` varchar(20) NOT NULL,
	`registration_state` varchar(50) NOT NULL,
	`fuel_type` enum('PETROL','DIESEL','CNG','ELECTRIC','HYBRID') NOT NULL,
	`transmission` enum('MANUAL','AUTOMATIC') NOT NULL,
	`photo_url` varchar(500),
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vehicles_id` PRIMARY KEY(`id`),
	CONSTRAINT `vehicles_reg_idx` UNIQUE(`registration_number`)
);
--> statement-breakpoint
CREATE INDEX `ai_analysis_booking_idx` ON `ai_analysis_results` (`booking_id`);--> statement-breakpoint
CREATE INDEX `ai_analysis_result_type_idx` ON `ai_analysis_results` (`result_type`);--> statement-breakpoint
CREATE INDEX `audit_logs_user_idx` ON `audit_logs` (`user_id`);--> statement-breakpoint
CREATE INDEX `audit_logs_entity_idx` ON `audit_logs` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE INDEX `audit_logs_created_idx` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `booking_events_booking_idx` ON `booking_events` (`booking_id`);--> statement-breakpoint
CREATE INDEX `booking_events_created_idx` ON `booking_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `bookings_customer_idx` ON `bookings` (`customer_id`);--> statement-breakpoint
CREATE INDEX `bookings_driver_idx` ON `bookings` (`driver_id`);--> statement-breakpoint
CREATE INDEX `bookings_vehicle_idx` ON `bookings` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `bookings_status_idx` ON `bookings` (`status`);--> statement-breakpoint
CREATE INDEX `bookings_created_idx` ON `bookings` (`created_at`);--> statement-breakpoint
CREATE INDEX `dispatch_requests_booking_idx` ON `dispatch_requests` (`booking_id`);--> statement-breakpoint
CREATE INDEX `dispatch_requests_driver_idx` ON `dispatch_requests` (`driver_id`);--> statement-breakpoint
CREATE INDEX `dispatch_requests_status_idx` ON `dispatch_requests` (`status`);--> statement-breakpoint
CREATE INDEX `driver_verifications_driver_idx` ON `driver_verifications` (`driver_id`);--> statement-breakpoint
CREATE INDEX `drivers_status_idx` ON `drivers` (`status`);--> statement-breakpoint
CREATE INDEX `drivers_available_idx` ON `drivers` (`is_available`,`status`);--> statement-breakpoint
CREATE INDEX `inspection_items_inspection_idx` ON `inspection_items` (`inspection_id`);--> statement-breakpoint
CREATE INDEX `inspection_photos_inspection_idx` ON `inspection_photos` (`inspection_id`);--> statement-breakpoint
CREATE INDEX `inspection_photos_category_idx` ON `inspection_photos` (`inspection_id`,`category`);--> statement-breakpoint
CREATE INDEX `inspections_booking_idx` ON `inspections` (`booking_id`);--> statement-breakpoint
CREATE INDEX `inspections_vehicle_idx` ON `inspections` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `inspections_inspector_idx` ON `inspections` (`inspector_id`);--> statement-breakpoint
CREATE INDEX `notifications_user_idx` ON `notifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `notifications_unread_idx` ON `notifications` (`user_id`,`is_read`);--> statement-breakpoint
CREATE INDEX `odometer_readings_inspection_idx` ON `odometer_readings` (`inspection_id`);--> statement-breakpoint
CREATE INDEX `reports_status_idx` ON `reports` (`status`);--> statement-breakpoint
CREATE INDEX `route_snapshots_booking_idx` ON `route_snapshots` (`booking_id`);--> statement-breakpoint
CREATE INDEX `support_tickets_user_idx` ON `support_tickets` (`user_id`);--> statement-breakpoint
CREATE INDEX `support_tickets_status_idx` ON `support_tickets` (`status`);--> statement-breakpoint
CREATE INDEX `trip_events_trip_idx` ON `trip_events` (`trip_id`);--> statement-breakpoint
CREATE INDEX `trip_locations_trip_idx` ON `trip_locations` (`trip_id`);--> statement-breakpoint
CREATE INDEX `trip_locations_timestamp_idx` ON `trip_locations` (`trip_id`,`timestamp`);--> statement-breakpoint
CREATE INDEX `trips_driver_idx` ON `trips` (`driver_id`);--> statement-breakpoint
CREATE INDEX `trips_vehicle_idx` ON `trips` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `user_roles_user_idx` ON `user_roles` (`user_id`);--> statement-breakpoint
CREATE INDEX `users_phone_idx` ON `users` (`phone`);--> statement-breakpoint
CREATE INDEX `vehicle_findings_booking_idx` ON `vehicle_condition_findings` (`booking_id`);--> statement-breakpoint
CREATE INDEX `vehicle_photos_vehicle_idx` ON `vehicle_photos` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `vehicles_owner_idx` ON `vehicles` (`owner_id`);