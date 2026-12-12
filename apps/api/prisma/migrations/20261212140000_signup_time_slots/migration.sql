CREATE TABLE "SignupTimeSlot" (
    "code" TEXT NOT NULL,
    "startTime" VARCHAR(5) NOT NULL,
    "endTime" VARCHAR(5) NOT NULL,

    CONSTRAINT "SignupTimeSlot_pkey" PRIMARY KEY ("code")
);
