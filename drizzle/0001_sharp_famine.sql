CREATE TABLE `alert_rules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`metricType` varchar(100) NOT NULL,
	`operator` enum('gt','lt','eq','gte','lte') NOT NULL,
	`threshold` int NOT NULL,
	`severity` enum('warning','critical') NOT NULL,
	`enabled` boolean NOT NULL DEFAULT true,
	`emailNotification` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `alert_rules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertRuleId` int NOT NULL,
	`serviceId` int NOT NULL,
	`severity` enum('warning','critical') NOT NULL,
	`message` text NOT NULL,
	`metricValue` int,
	`resolved` boolean NOT NULL DEFAULT false,
	`resolvedAt` timestamp,
	`triggeredAt` timestamp NOT NULL DEFAULT (now()),
	`notificationSent` boolean NOT NULL DEFAULT false,
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceId` int NOT NULL,
	`timestamp` timestamp NOT NULL,
	`available` boolean NOT NULL,
	`latency` int,
	`errorRate` int,
	`requestsPerSecond` int,
	`statusCode4xx` int,
	`statusCode5xx` int,
	`activeConnections` int,
	`queriesPerSecond` int,
	`transactionFailures` int,
	`openConnections` int,
	`cpuUsage` int,
	`memoryUsage` int,
	`ioLatency` int,
	`databaseSizeGB` int,
	`slowQueries` int,
	`queriesPerSecond_dns` int,
	`failedResolutions` int,
	`deliveryRate` int,
	`queueLength` int,
	`emailsPerMinute` int,
	`rejections` int,
	`timeouts` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `metrics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `security_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceId` int,
	`type` enum('traffic_anomaly','auth_failure','config_change','ddos_detection') NOT NULL,
	`severity` enum('info','warning','critical') NOT NULL,
	`sourceIp` varchar(45),
	`description` text NOT NULL,
	`metadata` text,
	`acknowledged` boolean NOT NULL DEFAULT false,
	`acknowledgedAt` timestamp,
	`acknowledgedBy` int,
	`detectedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `security_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `services` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`type` enum('web_server','database','dns','smtp') NOT NULL,
	`host` varchar(255) NOT NULL,
	`port` int,
	`description` text,
	`enabled` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `services_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vulnerabilities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceId` int NOT NULL,
	`cveId` varchar(50),
	`title` varchar(255) NOT NULL,
	`description` text NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL,
	`status` enum('open','in_progress','resolved','accepted_risk') NOT NULL DEFAULT 'open',
	`detectedAt` timestamp NOT NULL DEFAULT (now()),
	`resolvedAt` timestamp,
	`notes` text,
	CONSTRAINT `vulnerabilities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `service_idx` ON `alert_rules` (`serviceId`);--> statement-breakpoint
CREATE INDEX `service_resolved_idx` ON `alerts` (`serviceId`,`resolved`);--> statement-breakpoint
CREATE INDEX `triggered_at_idx` ON `alerts` (`triggeredAt`);--> statement-breakpoint
CREATE INDEX `service_timestamp_idx` ON `metrics` (`serviceId`,`timestamp`);--> statement-breakpoint
CREATE INDEX `type_idx` ON `security_logs` (`type`);--> statement-breakpoint
CREATE INDEX `detected_at_idx` ON `security_logs` (`detectedAt`);--> statement-breakpoint
CREATE INDEX `service_idx` ON `security_logs` (`serviceId`);--> statement-breakpoint
CREATE INDEX `type_idx` ON `services` (`type`);--> statement-breakpoint
CREATE INDEX `service_status_idx` ON `vulnerabilities` (`serviceId`,`status`);--> statement-breakpoint
CREATE INDEX `severity_idx` ON `vulnerabilities` (`severity`);