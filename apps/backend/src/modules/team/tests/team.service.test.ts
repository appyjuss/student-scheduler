import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTeam } from "../team.service";
import { prisma } from "../../../db/client";
import type { Team, Student } from "@prisma/client";

vi.mock("../../../db/client", () => ({
  prisma: {
    team: {
      create: vi.fn(),
    },
    student: {
      create: vi.fn(),
    },
  },
}));

vi.mock("../../../index", () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe("createTeam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates team and students with links", async () => {
    const mockTeam: Team = {
      id: "team1",
      name: "Test",
      weekStart: new Date("2026-02-03T00:00:00Z"),
      adminLink: "admin-uuid",
      createdAt: new Date(),
    };
    const mockStudent: Student = {
      id: "stu1",
      name: "Alice",
      email: "a@example.com",
      submissionLink: "link-uuid",
      teamId: "team1",
      maxWeeklyHours: 20,
      createdAt: new Date(),
    };

    (prisma.team.create as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockTeam,
    );
    (prisma.student.create as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockStudent,
    );

    const result = await createTeam({
      name: "Test",
      weekStart: new Date().toISOString(),
      students: [{ name: "Alice", email: "a@example.com" }],
    });

    expect(result.teamId).toBe("team1");
    expect(result.adminLink).toBe("admin-uuid");
    expect(result.studentLinks).toHaveLength(1);
    expect(result.studentLinks[0]?.link).toBe("link-uuid");
    expect(result.studentLinks[0]?.email).toBe("a@example.com");
    expect(result.studentLinks[0]?.name).toBe("Alice");
  });
});
