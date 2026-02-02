import { z } from "zod";

/**
 * Zod schema for creating a new team with students
 */
export const CreateTeamInputSchema = z.object({
  name: z.string().min(1, "Team name is required"),
  weekStart: z.string().datetime({ message: "Invalid date format" }),
  students: z
    .array(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
      }),
    )
    .min(1, "At least one student required"),
});

/**
 * TypeScript type inferred from Zod schema
 */
export type CreateTeamInput = z.infer<typeof CreateTeamInputSchema>;

/**
 * Response type for team creation
 */
export const CreateTeamResponseSchema = z.object({
  teamId: z.string().uuid(),
  adminLink: z.string().uuid(),
  studentLinks: z.array(
    z.object({
      email: z.string().email(),
      name: z.string(),
      link: z.string().uuid(),
    }),
  ),
});

export type CreateTeamResponse = z.infer<typeof CreateTeamResponseSchema>;
