-- Platform settings table — admin-configurable operational knobs.
-- Note: drizzle-kit also emitted ALTERs for service_area/completed_categories defaults
-- and vehicles.vehicle_type; the live DB (provisioned via db:push) already matches the
-- schema, so those statements were removed to keep this migration purely additive.
CREATE TABLE `platform_settings` (
	`key` varchar(64) NOT NULL,
	`value` varchar(255) NOT NULL,
	`updated_by` varchar(36),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `platform_settings_key` PRIMARY KEY(`key`)
);
