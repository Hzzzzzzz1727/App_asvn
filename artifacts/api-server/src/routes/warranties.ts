import { Router, type IRouter } from "express";
import { db, warrantiesTable, claimsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { z } from "zod/v4";

const router: IRouter = Router();

const createWarrantySchema = z.object({
  serialNumber: z.string().min(1),
  model: z.string().min(1),
  brand: z.string().min(1),
  purchaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  warrantyMonths: z.number().int().min(1),
  customerName: z.string().min(1),
  customerPhone: z.string().min(1),
  customerEmail: z.string().email().optional(),
  purchasePlace: z.string().optional(),
  notes: z.string().optional(),
});

function calculateWarrantyEndDate(purchaseDate: string, months: number): string {
  const date = new Date(purchaseDate);
  date.setMonth(date.getMonth() + months);
  return date.toISOString().split("T")[0];
}

function computeStatus(warrantyEndDate: string): "active" | "expired" | "claimed" {
  return new Date(warrantyEndDate) >= new Date() ? "active" : "expired";
}

router.get("/", async (req, res) => {
  try {
    const warranties = await db
      .select()
      .from(warrantiesTable)
      .orderBy(desc(warrantiesTable.createdAt));

    const result = warranties.map((w) => ({
      ...w,
      status: computeStatus(w.warrantyEndDate),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list warranties");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  const parse = createWarrantySchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.flatten() });
    return;
  }

  const data = parse.data;
  const warrantyEndDate = calculateWarrantyEndDate(data.purchaseDate, data.warrantyMonths);

  try {
    const [warranty] = await db
      .insert(warrantiesTable)
      .values({
        serialNumber: data.serialNumber,
        model: data.model,
        brand: data.brand,
        purchaseDate: data.purchaseDate,
        warrantyEndDate,
        warrantyMonths: data.warrantyMonths,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail,
        purchasePlace: data.purchasePlace,
        notes: data.notes,
        status: computeStatus(warrantyEndDate),
      })
      .returning();

    res.status(201).json(warranty);
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && (err as NodeJS.ErrnoException).code === "23505") {
      res.status(400).json({ error: "Serial number already registered" });
      return;
    }
    req.log.error({ err }, "Failed to create warranty");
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
    const [warranty] = await db
      .select()
      .from(warrantiesTable)
      .where(eq(warrantiesTable.id, id));

    if (!warranty) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({ ...warranty, status: computeStatus(warranty.warrantyEndDate) });
  } catch (err) {
    req.log.error({ err }, "Failed to get warranty");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  try {
    await db.delete(warrantiesTable).where(eq(warrantiesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete warranty");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
