CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE
);

INSERT INTO users (username) VALUES
  ('alice'),
  ('bob'),
  ('charlie'),
  ('diana'),
  ('eve');

CREATE TABLE IF NOT EXISTS auth_challenges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  challenge VARCHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS access_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token VARCHAR(64) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  status ENUM('pending', 'signed', 'declined') NOT NULL DEFAULT 'pending',
  signing_mode ENUM('sequential', 'parallel') NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  document_id INT NOT NULL,
  version INT NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  size INT NOT NULL,
  sha256 CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL,
  UNIQUE (document_id, version),
  FOREIGN KEY (document_id) REFERENCES documents (id)
);

CREATE TABLE IF NOT EXISTS document_signers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  document_id INT NOT NULL,
  user_id INT NOT NULL,
  position INT NOT NULL,
  UNIQUE (document_id, user_id),
  UNIQUE (document_id, position),
  FOREIGN KEY (document_id) REFERENCES documents (id),
  FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_sign_challenges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  challenge VARCHAR(128) NOT NULL UNIQUE,
  document_id INT NOT NULL,
  document_version_id INT NOT NULL,
  user_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  FOREIGN KEY (document_id) REFERENCES documents (id),
  FOREIGN KEY (document_version_id) REFERENCES document_versions (id),
  FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_signatures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  document_version_id INT NOT NULL,
  user_id INT NOT NULL,
  assertion TEXT NOT NULL,
  signature VARCHAR(128) NOT NULL,
  signed_at DATETIME NOT NULL,
  UNIQUE (document_version_id, user_id),
  FOREIGN KEY (document_version_id) REFERENCES document_versions (id),
  FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_declines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  document_version_id INT NOT NULL,
  user_id INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  declined_at DATETIME NOT NULL,
  UNIQUE (document_version_id, user_id),
  FOREIGN KEY (document_version_id) REFERENCES document_versions (id),
  FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS document_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  document_id INT NOT NULL,
  type VARCHAR(32) NOT NULL,
  user_id INT NOT NULL,
  version INT NOT NULL,
  created_at DATETIME NOT NULL,
  prev_hash CHAR(64) NOT NULL,
  hash CHAR(64) NOT NULL,
  FOREIGN KEY (document_id) REFERENCES documents (id),
  FOREIGN KEY (user_id) REFERENCES users (id)
);
