import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// POST /api/onboarding/track - Track onboarding step completion
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action } = await request.json();

    // Get current user state
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { onboardingStep: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let newStep = user.onboardingStep;

    // Update step based on action
    switch (action) {
      case "company_updated":
        if (user.onboardingStep < 1) newStep = 1;
        break;
      case "client_created":
        if (user.onboardingStep < 2) newStep = 2;
        break;
      case "invoice_created":
        if (user.onboardingStep < 3) newStep = 3;
        break;
      case "invoice_sent":
        if (user.onboardingStep < 4) newStep = 4;
        break;
    }

    // Only update if step progressed
    if (newStep !== user.onboardingStep) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { onboardingStep: newStep },
      });
    }

    return NextResponse.json({ success: true, onboardingStep: newStep });
  } catch (error) {
    console.error("Error tracking onboarding:", error);
    return NextResponse.json(
      { error: "Failed to track onboarding" },
      { status: 500 }
    );
  }
}
