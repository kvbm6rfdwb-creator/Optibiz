// src/app/api/company/route.ts
// Update company settings including feature flags

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// PUT - Update company
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    console.log('COMPANY PUT - SESSION:', JSON.stringify(session));
    
    if (!session?.user?.companyId) {
      console.log('COMPANY PUT - ERROR: No companyId');
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    console.log('COMPANY PUT - BODY:', JSON.stringify(body));

    // Build update data dynamically
    const updateData: any = {};

    if (body.name !== undefined) updateData.name = body.name;
    if (body.oib !== undefined) updateData.oib = body.oib;
    if (body.industry_code !== undefined) updateData.industry_code = body.industry_code;
    if (body.logo !== undefined) updateData.logo = body.logo;
    if (body.adresa !== undefined) updateData.adresa = body.adresa;
    if (body.grad !== undefined) updateData.grad = body.grad;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.website !== undefined) updateData.website = body.website;
    if (body.feature_flags !== undefined) {
      // Merge existing flags with new ones
      const existing = await prisma.company.findUnique({
        where: { id: session.user.companyId },
        select: { feature_flags: true }
      });
      updateData.feature_flags = {
        ...(existing?.feature_flags as object || {}),
        ...body.feature_flags
      };
    }

    const company = await prisma.company.update({
      where: { id: session.user.companyId },
      data: updateData,
    });

    console.log('COMPANY PUT - SUCCESS:', JSON.stringify(company));
    return NextResponse.json(company, { status: 200 });
  } catch (error) {
    console.error('COMPANY PUT - ERROR:', error);
    return NextResponse.json({ error: "Failed to update company" }, { status: 500 });
  }
}
