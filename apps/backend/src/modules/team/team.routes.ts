import { Router } from "express";
import type {
  Request,
  Response,
  NextFunction,
  Router as ExpressRouter,
} from "express";
import { CreateTeamInputSchema } from "@student-scheduler/types";
import { createTeam } from "./team.service";
import { logger } from "../../index";
import rTracer from "cls-rtracer";

const router: ExpressRouter = Router();

/**
 * POST /teams
 * Create a new team with students
 */
router.post("/", (req: Request, res: Response, next: NextFunction) => {
  void (async () => {
    const requestId = rTracer.id();

    try {
      // Validate request body with Zod
      const validationResult = CreateTeamInputSchema.safeParse(req.body);

      if (!validationResult.success) {
        logger.warn(
          {
            requestId,
            errors: validationResult.error.format(),
          },
          "Team creation validation failed",
        );

        res.status(400).json({
          error: "Validation failed",
          details: validationResult.error.format(),
        });
        return;
      }

      logger.info(
        {
          requestId,
          teamName: validationResult.data.name,
        },
        "Processing team creation request",
      );

      // Create team via service layer
      const result = await createTeam(validationResult.data);

      logger.info(
        {
          requestId,
          teamId: result.teamId,
        },
        "Team created successfully",
      );

      res.status(201).json(result);
    } catch (error) {
      logger.error(
        {
          requestId,
          error,
        },
        "Error creating team",
      );
      next(error);
    }
  })();
});

export { router as teamRouter };
