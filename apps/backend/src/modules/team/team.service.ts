import { randomUUID } from "crypto";
import type {
  CreateTeamInput,
  CreateTeamResponse,
} from "@student-scheduler/types";
import { prisma } from "../../db/client";
import { logger } from "../../index";

/**
 * Create a new team with students
 * Generates unique admin link and submission links for each student
 */
export async function createTeam(
  input: CreateTeamInput,
): Promise<CreateTeamResponse> {
  const { name, weekStart, students } = input;

  logger.info(
    {
      teamName: name,
      studentCount: students.length,
    },
    "Creating new team",
  );

  try {
    // Generate unique admin link for team
    const adminLink = randomUUID();

    // Parse weekStart to DateTime
    const weekStartDate = new Date(weekStart);

    // Create team first
    const team = await prisma.team.create({
      data: {
        name,
        weekStart: weekStartDate,
        adminLink,
      },
    });

    logger.info(
      {
        teamId: team.id,
      },
      "Team created, now creating students",
    );

    // Create students linked to the team
    const createdStudents = await Promise.all(
      students.map(async (studentInput) => {
        return prisma.student.create({
          data: {
            name: studentInput.name,
            email: studentInput.email,
            maxWeeklyHours: 20, // Default value, will be updated by student during availability submission
            teamId: team.id,
            submissionLink: randomUUID(), // Generate unique submission link for each student
          },
        });
      }),
    );

    logger.info(
      {
        teamId: team.id,
        studentCount: createdStudents.length,
      },
      "Team and students created successfully",
    );

    // Return formatted response
    return {
      teamId: team.id,
      adminLink: team.adminLink,
      studentLinks: createdStudents.map((student) => ({
        email: student.email,
        name: student.name,
        link: student.submissionLink,
      })),
    };
  } catch (error) {
    logger.error(
      {
        error,
        teamName: name,
      },
      "Failed to create team",
    );
    throw error;
  }
}
