import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import tracksRouter from "./tracks";
import favoritesRouter from "./favorites";
import playlistsRouter from "./playlists";
import generationRouter from "./generation";
import recommendationsRouter from "./recommendations";
import profileRouter from "./profile";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(tracksRouter);
router.use(favoritesRouter);
router.use(playlistsRouter);
router.use(generationRouter);
router.use(recommendationsRouter);
router.use(profileRouter);

export default router;
