import { Router, type IRouter } from "express";
import healthRouter from "./health";
import warrantiesRouter from "./warranties";
import claimsRouter from "./claims";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/warranties", warrantiesRouter);
router.use("/claims", claimsRouter);

export default router;
