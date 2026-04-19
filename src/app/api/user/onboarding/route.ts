import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/user/onboarding - Get user onboarding state
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        hasSeenWelcome: true,
        onboardingStep: true,
        tooltipsSeen: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error("Error fetching onboarding state:", error);
    return NextResponse.json(
      { error: "Failed to fetch onboarding state" },
      { status: 500 }
    );
  }
}

// PUT /api/user/onboarding - Update onboarding state
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const updates: any = {};

    if (typeof body.hasSeenWelcome === "boolean") {
      updates.hasSeenWelcome = body.hasSeenWelcome;
    }

    if (typeof body.onboardingStep === "number") {
      updates.onboardingStep = body.onboardingStep;
    }

    if (body.tooltipId && typeof body.tooltipId === "string") {
      // Add tooltip to seen list
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { tooltipsSeen: true },
      });

      if (user && !user.tooltipsSeen.includes(body.tooltipId)) {
        updates.tooltipsSeen = [...user.tooltipsSeen, body.tooltipId];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid updates provided" },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updates,
      select: {
        hasSeenWelcome: true,
        onboardingStep: true,
        tooltipsSeen: true,
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("Error updating onboarding state:", error);
    return NextResponse.json(
      { error: "Failed to update onboarding state" },
      { status: 500 }
    );
  }
}
