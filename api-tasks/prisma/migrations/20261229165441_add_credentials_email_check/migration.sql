-- AlterTable
ALTER TABLE "credentials"
    ADD CONSTRAINT "credentials_email_lowercase" CHECK ("email" = lower("email"));
