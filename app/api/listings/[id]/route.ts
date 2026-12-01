import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

async function createNotification(notification: {
  userId: string;
  type: "VISIT_CANCELLED";
  title: string;
  body: string;
  link: string;
}) {
  return prisma.notification.create({ data: notification });
}

const EDITABLE_STATUSES = ["ACTIVE", "RENTED", "SOLD"] as const;
type EditableStatus = (typeof EDITABLE_STATUSES)[number];

// Listing unavailable hole, jader PENDING/CONFIRMED visit chhilo tader notify kora
async function notifyOpenVisitors(
  listingId: string,
  message: string,
  cancelVisits: boolean
) {
  const openVisits = await prisma.visitRequest.findMany({
    where: { listingId, status: { in: ["PENDING", "CONFIRMED"] } },
    select: { id: true, tenantId: true },
  });
  if (openVisits.length === 0) return;

  if (cancelVisits) {
    await prisma.visitRequest.updateMany({
      where: { id: { in: openVisits.map((v) => v.id) } },
      data: { status: "CANCELLED" },
    });
  }

  const tenantIds = Array.from(new Set(openVisits.map((v) => v.tenantId)));
  await Promise.all(
    tenantIds.map((userId) =>
      createNotification({
        userId,
        type: "VISIT_CANCELLED",
        title: "Visit cancelled",
        body: message,
        link: "/listings",
      })
    )
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, name: true, verified: true, email: true },
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json(listing);
  } catch (error) {
    console.error("GET /api/listings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch listing" },
      { status: 500 }
    );
  }
}

// PATCH - Owner: ACTIVE / RENTED / SOLD status change
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const status = body.status as EditableStatus;

    if (!EDITABLE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const listing = await prisma.listing.findUnique({
      where: { id },
      select: { ownerId: true, title: true, listingType: true },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.ownerId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (status === "RENTED" && listing.listingType !== "RENT") {
      return NextResponse.json(
        { error: "Only rental listings can be marked as rented." },
        { status: 400 }
      );
    }
    if (status === "SOLD" && listing.listingType !== "SALE") {
      return NextResponse.json(
        { error: "Only listings for sale can be marked as sold." },
        { status: 400 }
      );
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: { status },
      select: { id: true, status: true },
    });

    if (status !== "ACTIVE") {
      await notifyOpenVisitors(
        id,
        `"${listing.title}" is no longer available, so your visit was cancelled.`,
        true
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/listings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update listing" },
      { status: 500 }
    );
  }
}

// DELETE - Owner: nijer listing permanent delete
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const listing = await prisma.listing.findUnique({
      where: { id },
      select: { ownerId: true, title: true },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.ownerId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Delete-er age notify (visit request gulo cascade e delete hoye jabe)
    await notifyOpenVisitors(
      id,
      `"${listing.title}" was removed by the owner, so your visit was cancelled.`,
      false
    );

    await prisma.listing.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/listings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete listing" },
      { status: 500 }
    );
  }
}