import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/src/lib/admin";
import { createNotification } from "@/src/lib/notifications";


export const dynamic = "force-dynamic";

// GET - Fetch a single listing by ID
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { authorized } = await requireAdmin();
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          role: true,
          verified: true,
        },
      },
      _count: { select: { visitRequests: true, conversations: true } },
    },
  });

  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const [grouped, recentVisits] = await Promise.all([
    prisma.visitRequest.groupBy({
      by: ["status"],
      where: { listingId: id },
      _count: { _all: true },
    }),
    prisma.visitRequest.findMany({
      where: { listingId: id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        visitDate: true,
        visitTime: true,
        status: true,
        tenant: { select: { name: true } },
      },
    }),
  ]);

  const visitBreakdown: Record<string, number> = {};
  for (const g of grouped) visitBreakdown[g.status] = g._count._all;

  const { _count, ...rest } = listing;

  return NextResponse.json({
    ...rest,
    stats: { visits: _count.visitRequests, conversations: _count.conversations },
    visitBreakdown,
    recentVisits,
  });
}

// PATCH - Listing status change (admin)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { authorized } = await requireAdmin();
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { status } = await req.json();

  const updated = await prisma.listing.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { authorized } = await requireAdmin();
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { title: true, ownerId: true },
  });

  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  await prisma.listing.delete({ where: { id } });

  await createNotification({
    userId: listing.ownerId,
    type: "LISTING_REMOVED",
    title: "Listing removed",
    body: `Your listing "${listing.title}" was removed by an admin. Contact support if you think this is a mistake.`,
    link: "/dashboard",
  });

  return NextResponse.json({ success: true });
}