-- My projects of the online Boardroom: a row for each repository an account keeps, by its name only.
-- Run once on the database before the first deploy; running it again changes nothing.
CREATE TABLE IF NOT EXISTS my_projects (
  account_id bigint   NOT NULL, -- the GitHub account's number
  position   smallint NOT NULL, -- the order in which they were added, from 1
  name       text     NOT NULL, -- owner/name
  PRIMARY KEY (account_id, position)
);
-- GitHub's names do not differ by case.
CREATE UNIQUE INDEX IF NOT EXISTS my_projects_once ON my_projects (account_id, lower(name));
