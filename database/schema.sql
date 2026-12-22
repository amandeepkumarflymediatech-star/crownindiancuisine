CREATE DATABASE IF NOT EXISTS `crown_indian_cuisine`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `crown_indian_cuisine`;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pages` (
  `id` INT NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `route` VARCHAR(191) NOT NULL,
  `wp_title` VARCHAR(255) NOT NULL,
  `seo_json` JSON NOT NULL,
  `headings_json` JSON NOT NULL,
  `forms_json` JSON NOT NULL,
  `faqs_json` JSON NOT NULL,
  `media_json` JSON NOT NULL,
  `sections_json` JSON NOT NULL,
  `html` LONGTEXT NOT NULL,
  `markdown` LONGTEXT NOT NULL,
  `plain_text` LONGTEXT NOT NULL,
  `published_at` DATETIME NULL,
  `modified_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_pages_slug` (`slug`),
  KEY `idx_pages_route` (`route`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `posts` (
  `id` INT NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `route` VARCHAR(255) NOT NULL,
  `title` VARCHAR(500) NOT NULL,
  `excerpt` TEXT NOT NULL,
  `article_html` LONGTEXT NOT NULL,
  `featured_image` VARCHAR(500) NOT NULL,
  `featured_alt` VARCHAR(500) NOT NULL,
  `author_name` VARCHAR(191) NOT NULL,
  `reading_minutes` INT NOT NULL DEFAULT 1,
  `view_count` INT NOT NULL DEFAULT 0,
  `faqs_json` JSON NULL,
  `seo_json` JSON NOT NULL,
  `published_at` DATETIME NULL,
  `modified_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_posts_slug` (`slug`),
  KEY `idx_posts_published` (`published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `route` VARCHAR(255) NOT NULL,
  `post_count` INT NOT NULL DEFAULT 0,
  `seo_title` VARCHAR(255) NOT NULL,
  `seo_description` TEXT NOT NULL,
  `canonical` VARCHAR(500) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tags` (
  `id` INT NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `route` VARCHAR(255) NOT NULL,
  `post_count` INT NOT NULL DEFAULT 0,
  `seo_title` VARCHAR(255) NOT NULL,
  `seo_description` TEXT NOT NULL,
  `canonical` VARCHAR(500) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_tags_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_categories` (
  `post_id` INT NOT NULL,
  `category_id` INT NOT NULL,
  PRIMARY KEY (`post_id`, `category_id`),
  KEY `idx_pc_category` (`category_id`),
  CONSTRAINT `fk_pc_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pc_cat` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_tags` (
  `post_id` INT NOT NULL,
  `tag_id` INT NOT NULL,
  PRIMARY KEY (`post_id`, `tag_id`),
  KEY `idx_pt_tag` (`tag_id`),
  CONSTRAINT `fk_pt_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_tag` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `menu_deals` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deal_group` VARCHAR(120) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `price` VARCHAR(64) NOT NULL,
  `lines_json` JSON NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `menu_categories` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_menu_cat_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `menu_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `category_id` INT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `name` VARCHAR(255) NOT NULL,
  `price` VARCHAR(64) NOT NULL,
  `description` TEXT NOT NULL,
  `image` VARCHAR(500) NULL,
  `alt` VARCHAR(500) NOT NULL,
  `tags_json` JSON NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_menu_items_cat` (`category_id`),
  CONSTRAINT `fk_menu_items_cat` FOREIGN KEY (`category_id`) REFERENCES `menu_categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `variant` ENUM('contact', 'booking', 'catering', 'event') NOT NULL DEFAULT 'contact',
  `page_title` VARCHAR(255) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `preferred_date` VARCHAR(64) NULL,
  `preferred_time` VARCHAR(64) NULL,
  `guests` INT NULL,
  `message` TEXT NOT NULL,
  `email_sent` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('new', 'confirmed', 'archived') NOT NULL DEFAULT 'new',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inquiries_variant_created` (`variant`, `created_at`),
  KEY `idx_inquiries_status` (`status`),
  KEY `idx_inquiries_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
