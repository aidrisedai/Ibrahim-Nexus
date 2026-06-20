import { Router, type IRouter } from "express";
import healthRouter from "./health";
import stripeRouter from "./stripe";
import authRouter from "./auth";
import chatRouter from "./chat";
import friendsRouter from "./friends";
import discordRouter from "./discord";
import rulesRouter from "./rules";
import monitorRouter from "./monitor";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(chatRouter);
router.use(friendsRouter);
router.use(stripeRouter);
router.use(discordRouter);
router.use(rulesRouter);
router.use(monitorRouter);

export default router;
