import { Router, type IRouter } from "express";
import { db, claimsTable, warrantiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { z } from "zod/v4";

const router: IRouter = Router();

const createClaimSchema = z.object({
  warrantyId: z.number().int(),
  issueType: z.enum(["screen", "audio", "power", "remote", "other"]),
  description: z.string().min(1),
});

const updateClaimSchema = z.object({
  status: z.enum(["pending", "in_progress", "resolved", "rejected"]),
  resolution: z.string().optional(),
});

router.get("/", async (req, res) => {
  try {
    const warrantyId = req.query.warrantyId ? parseInt(req.query.warrantyId as string) : undefined;

    const claims = await db
      .select({
        id: claimsTable.id,
        warrantyId: claimsTable.warrantyId,
        warrantySerialNumber: warrantiesTable.serialNumber,
        warrantyModel: warrantiesTable.model,
        issueType: claimsTable.issueType,
        description: claimsTable.description,
        status: claimsTable.status,
        resolution: claimsTable.resolution,
        createdAt: claimsTable.createdAt,
        updatedAt: claimsTable.updatedAt,
      })
      .from(claimsTable)
      .leftJoin(warrantiesTable, eq(claimsTable.warrantyId, warrantiesTable.id))
      .where(warrantyId ? eq(claimsTable.warrantyId, warrantyId) : undefined)
      .orderBy(desc(claimsTable.createdAt));

    res.json(claims);
  } catch (err) {
    req.log.error({ err }, "Failed to list claims");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  const parse = createClaimSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.flatten() });
    return;
  }

  const data = parse.data;

  try {
    const [warranty] = await db
      .select()
      .from(warrantiesTable)
      .where(eq(warrantiesTable.id, data.warrantyId));

    if (!warranty) {
      res.status(400).json({ error: "Warranty not found" });
      return;
    }

    const [claim] = await db
      .insert(claimsTable)
      .values({
        warrantyId: data.warrantyId,
        issueType: data.issueType,
        description: data.description,
        status: "pending",
      })
      .returning();

    res.status(201).json({
      ...claim,
      warrantySerialNumber: warranty.serialNumber,
      warrantyModel: warranty.model,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  try {
    const [claim] = await db
      .select({
        id: claimsTable.id,
        warrantyId: claimsTable.warrantyId,
        warrantySerialNumber: warrantiesTable.serialNumber,
        warrantyModel: warrantiesTable.model,
        issueType: claimsTable.issueType,
        description: claimsTable.description,
        status: claimsTable.status,
        resolution: claimsTable.resolution,
        createdAt: claimsTable.createdAt,
        updatedAt: claimsTable.updatedAt,
      })
      .from(claimsTable)
      .leftJoin(warrantiesTable, eq(claimsTable.warrantyId, warrantiesTable.id))
      .where(eq(claimsTable.id, id));

    if (!claim) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(claim);
  } catch (err) {
    req.log.error({ err }, "Failed to get claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const parse = updateClaimSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.flatten() });
    return;
  }

  try {
    const [claim] = await db
      .update(claimsTable)
      .set({ ...parse.data, updatedAt: new Date() })
      .where(eq(claimsTable.id, id))
      .returning();

    if (!claim) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(claim);
  } catch (err) {
    req.log.error({ err }, "Failed to update claim" );
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
