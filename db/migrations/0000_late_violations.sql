CREATE TABLE `students` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL DEFAULT 'Unknown',
	`course` int NOT NULL DEFAULT 1,
	`grades` json NOT NULL DEFAULT ('[]'),
	`dueDate` varchar(20) NOT NULL DEFAULT '',
	`image` varchar(500),
	CONSTRAINT `students_id` PRIMARY KEY(`id`)
);
