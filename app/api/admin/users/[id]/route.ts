import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/src/lib/admin";
import { createNotification } from "@/src/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { authorized } = await requireAdmin();
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      phone: true,
      bio: true,
      role: true,
      verified: true,
      createdAt: true,
      password: true,
      accounts: { select: { provider: true } },
      listings: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          price: true,
          listingType: true,
          status: true,
          images: true,
          createdAt: true,
        },
      },
      verificationRequests: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          idType: true,
          status: true,
          adminNote: true,
          createdAt: true,
          reviewedAt: true,
        },
      },
      _count: {
        select: {
          listings: true,
          visitRequests: true,
          tenantConversations: true,
          ownerConversations: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const visitsReceived = await prisma.visitRequest.count({
    where: { listing: { ownerId: id } },
  });

  const { password, accounts, _count, ...rest } = user;

  return NextResponse.json({
    ...rest,
    signIn: {
      password: Boolean(password),
      google: accounts.some((a) => a.provider === "google"),
    },
    stats: {
      listings: _count.listings,
      visitsSent: _count.visitRequests,
      visitsReceived,
      conversations: _count.tenantConversations + _count.ownerConversations,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { authorized } = await requireAdmin();
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(body.verified !== undefined && { verified: body.verified }),
      ...(body.role && { role: body.role }),
    },
  });

  if (body.verified !== undefined) {
    await createNotification({
      userId: id,
      type: body.verified ? "OWNER_VERIFIED" : "OWNER_UNVERIFIED",
      title: body.verified ? "You are now verified" : "Verification removed",
      body: body.verified
        ? "Congratulations! Your account now has the Verified Owner badge, which builds trust with tenants."
        : "Your Verified Owner badge was removed by an admin. Contact support if you think this is a mistake.",
      link: "/dashboard",
    });
  }

  return NextResponse.json(updated);
}