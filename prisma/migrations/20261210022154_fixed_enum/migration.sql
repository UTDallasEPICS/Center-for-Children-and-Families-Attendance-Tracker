-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Attendance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clock_in_time" DATETIME,
    "clock_out_time" DATETIME,
    "status" TEXT DEFAULT 'FUTURE_SHIFT',
    "internID" TEXT NOT NULL,
    "shift_ID" TEXT NOT NULL,
    "shift_request_ID" TEXT,
    CONSTRAINT "Attendance_internID_fkey" FOREIGN KEY ("internID") REFERENCES "Intern" ("ID") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Attendance_shift_ID_fkey" FOREIGN KEY ("shift_ID") REFERENCES "Scheduled_day" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Attendance_shift_request_ID_fkey" FOREIGN KEY ("shift_request_ID") REFERENCES "Shift_Request" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Attendance" ("clock_in_time", "clock_out_time", "id", "internID", "shift_ID", "shift_request_ID", "status") SELECT "clock_in_time", "clock_out_time", "id", "internID", "shift_ID", "shift_request_ID", "status" FROM "Attendance";
DROP TABLE "Attendance";
ALTER TABLE "new_Attendance" RENAME TO "Attendance";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
