// src/app/api/quotes/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { quoteSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    console.log('QUOTES GET - SESSION:', JSON.stringify(session));
    if (!session?.user?.companyId) {
      console.log('QUOTES GET - ERROR: No companyId');
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const where: any = { company_id: session.user.companyId };
    if (status) where.status = status;

    const clientId = searchParams.get('client_id');
    if (clientId) where.klijent_id = clientId;

    const [quotes, total] = await Promise.all([
      prisma.quote.findMany({
        where,
        include: { klijent: { select: { ime: true, prezime: true } } },
        orderBy: { datum: "desc" },
        skip,
        take: limit,
      }),
      prisma.quote.count({ where }),
    ]);

    return NextResponse.json({
      data: quotes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch quotes" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    console.log('QUOTES POST - SESSION:', JSON.stringify(session));
    if (!session?.user?.companyId) {
      console.log('QUOTES POST - ERROR: No companyId');
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    console.log('QUOTES POST - BODY:', JSON.stringify(body));

    // Validate with Zod
    const result = quoteSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "Neispravni podaci", details: result.error.flatten() },
        { status: 400 }
      );
    }
    const data = result.data;

    // Validate line items (stavke)
    if (body.stavke !== undefined) {
      if (!Array.isArray(body.stavke) || body.stavke.length === 0) {
        return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
      }

      for (const item of body.stavke) {
        const naziv = item.naziv || item.description || '';
        const kolicina = item.kolicina || item.quantity || 0;
        const cijena = item.cijena || item.unit_price || item.ukupno || 0;

        if (!naziv || naziv.toString().trim() === '') {
          return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
        }
        if (kolicina <= 0) {
          return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
        }
        if (cijena < 0) {
          return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
        }
      }
    }

    const quote = await prisma.quote.create({
      data: {
        company_id: session.user.companyId,
        klijent_id: body.klijent_id,
        broj_ponude: body.broj_ponude,
        datum: body.datum ? new Date(body.datum) : new Date(),
        rok_valjanosti: body.rok_valjanosti ? new Date(body.rok_valjanosti) : null,
        stavke: body.stavke || [],
        ukupno: body.ukupno || 0,
        status: body.status || "draft",
      },
    });

    console.log('QUOTES POST - SUCCESS:', JSON.stringify(quote));
    return NextResponse.json(quote, { status: 201 });
  } catch (error) {
    console.error('QUOTES POST - PRISMA ERROR:', error);
    return NextResponse.json({ error: "Failed to create quote" }, { status: 500 });
  }
}
