-- A parent may use their own email for a child they created, so an email is now
-- unique per role instead of across all accounts.
DROP INDEX "User_email_key";
CREATE UNIQUE INDEX "User_email_role_key" ON "User"("email", "role");
CREATE INDEX "User_email_idx" ON "User"("email");
