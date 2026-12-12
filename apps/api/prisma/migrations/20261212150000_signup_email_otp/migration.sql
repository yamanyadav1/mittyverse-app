ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

CREATE TABLE "SignupEmailOtp" (
    "email" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "SignupEmailOtp_pkey" PRIMARY KEY ("email")
);

CREATE INDEX "SignupEmailOtp_expiresAt_idx" ON "SignupEmailOtp"("expiresAt");
