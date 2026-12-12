PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    email TEXT UNIQUE, 
    email_verify_code INT, 
    email_verify_time TIMESTAMP, 
    username_violation INTEGER NOT NULL DEFAULT 0, 
    permission BIGINT NOT NULL DEFAULT 27, 
    checkin_date TIMESTAMP, 
    checkin_count INTEGER, 
    checkin_today_status INTEGER, 
    checkin_today_good1 INTEGER, 
    checkin_today_good2 INTEGER, 
    checkin_today_bad1 INTEGER, 
    checkin_today_bad2 INTEGER, 
    name_color_light TEXT NOT NULL DEFAULT '0066cc', 
    name_color_dark TEXT NOT NULL DEFAULT '66b2ff',
	tag TEXT,
	using_theme INTEGER,
	introduction TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS user_follows (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	follower INTEGER NOT NULL,
	followee INTEGER NOT NULL,
	created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS problem (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	uid INTEGER NOT NULL,
	title TEXT NOT NULL,
	content TEXT NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS record (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	uid INTEGER NOT NULL,
	pid INTEGER NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	status TEXT NOT NULL,
	score INTEGER,
	time_ms INTEGER,
	detail TEXT,
	lang TEXT NOT NULL,
	code TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS problem_testcases (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	pid INTEGER NOT NULL,
	input TEXT NOT NULL,
	output TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS feed (
    id INTEGER PRIMARY KEY,
    parent_id INTEGER,
    uid INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
	deleted INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1))
);
INSERT OR IGNORE INTO feed (id, parent_id, uid, content, created_at, deleted) VALUES (0, 0, 0, '', '0000-01-01 00:00:00', 0);
CREATE TABLE IF NOT EXISTS notification (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid INTEGER NOT NULL,
    type TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    payload TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS discussion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid INTEGER NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	pin INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS discussion_reply (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discussion_id INTEGER NOT NULL,
    parent_id INTEGER,
    uid INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (discussion_id) REFERENCES discussion(id),
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS blog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS blog_reply (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    blog_id INTEGER NOT NULL,
    parent_id INTEGER,
    uid INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (blog_id) REFERENCES blog(id),
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS ticket (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid INTEGER NOT NULL,
    assignee_uid INTEGER,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
	public NUMBER NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE VIRTUAL TABLE IF NOT EXISTS ticket_fts USING fts5 (
	category,
	status,
	title,
	segmented_title
);
CREATE TABLE IF NOT EXISTS ticket_reply (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL,
    parent_id INTEGER,
    uid INTEGER NOT NULL,
    content TEXT,
    set_status TEXT,
    set_assignee NUMBER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES ticket(id),
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS paste (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS checkin_texts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_en TEXT, good_en TEXT, bad_en TEXT,
    title_zh TEXT, good_zh TEXT, bad_zh TEXT
);
CREATE TABLE IF NOT EXISTS private_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender INTEGER NOT NULL,
    receiver INTEGER NOT NULL,
    content TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender) REFERENCES users (id),
    FOREIGN KEY (receiver) REFERENCES users (id)
);
CREATE TABLE IF NOT EXISTS judgement (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid INTEGER NOT NULL,
    type TEXT NOT NULL,
    payload TEXT,
    read INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    batch_id TEXT,
	comment TEXT,
	operator INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ticket_quick_reply (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	content TEXT NOT NULL,
	creator INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS theme (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	uid INTEGER NOT NULL,
	name TEXT NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	usebgimage INTEGER NOT NULL,
	useFrostedGlass INTEGER NOT NULL,
	bgImageRepeatX INTEGER NOT NULL,
	bgImageRepeatY INTEGER NOT NULL,
	bgImageSizeX TEXT NOT NULL,
	bgImageSizeXCustom INTEGER,
	bgImageSizeXCustomUnit TEXT,
	bgImageSizeY TEXT NOT NULL,
	bgImageSizeYCustom INTEGER,
	bgImageSizeYCustomUnit TEXT,
	light_fgcolor TEXT,
	light_bgcolor TEXT,
	light_bgimage TEXT,
	dark_fgcolor TEXT,
	dark_bgcolor TEXT,
	dark_bgimage TEXT,
	editor TEXT,
	FOREIGN KEY (uid) REFERENCES users(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uk_user_follows_follower_followee ON user_follows(follower, followee);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower, created_at, id);
CREATE INDEX IF NOT EXISTS idx_user_follows_followee ON user_follows(followee, created_at, id);
CREATE INDEX IF NOT EXISTS idx_feed_parent ON feed(parent_id);
CREATE INDEX IF NOT EXISTS idx_notification_uid_read_created_at ON notification(uid, read, created_at);
CREATE INDEX IF NOT EXISTS idx_record_uid ON record(uid);
CREATE INDEX IF NOT EXISTS idx_theme_uid ON theme(uid);
CREATE INDEX IF NOT EXISTS idx_problem_testcases_pid ON problem_testcases(pid);
CREATE INDEX IF NOT EXISTS idx_discussion_reply ON discussion_reply(discussion_id);
CREATE INDEX IF NOT EXISTS idx_discussion_pin_created_at ON discussion(pin DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discussion_uid_pin_created_at ON discussion(uid, pin DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discussion_category_pin_created_at ON discussion(category, pin DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discussion_uid_category_pin_created_at ON discussion(uid, category, pin DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_reply ON blog_reply(blog_id);
CREATE INDEX IF NOT EXISTS idx_blog_created_at ON blog(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_uid_created_at ON blog(uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_created_at ON ticket(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_uid_created_at ON ticket(uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_category_created_at ON ticket(category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_uid_category_created_at ON ticket(uid, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_status_created_at ON ticket(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_status_uid_created_at ON ticket(status, uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_status_category_created_at ON ticket(status, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_status_uid_category_created_at ON ticket(status, uid, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_paste_uid_created_at ON paste(uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_messages_sender_receiver_created_at ON private_messages (sender, receiver, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_messages_receiver_read ON private_messages(receiver, read);
CREATE INDEX IF NOT EXISTS idx_judgement_type ON judgement (type);
CREATE INDEX IF NOT EXISTS idx_judgement_created_at ON judgement (created_at DESC);