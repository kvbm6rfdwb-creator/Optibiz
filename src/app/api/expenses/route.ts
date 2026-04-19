import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { expenseSchema } from '@/lib/validations';

// GET - List expenses with pagination and filters
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const kategorija = searchParams.get('kategorija');
    const search = searchParams.get('search');
    const year = searchParams.get('year');
    const month = searchParams.get('month');

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      company_id: session.user.companyId,
    };

    if (kategorija) {
      where.kategorija = kategorija;
    }

    if (search) {
      where.OR = [
        { opis: { contains: search, mode: 'insensitive' } },
        { dobavljac: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (year) {
      const startOfYear = new Date(parseInt(year), 0, 1);
      const endOfYear = new Date(parseInt(year) + 1, 0, 1);
      where.datum = { gte: startOfYear, lt: endOfYear };
    }

    if (month && year) {
      const yearNum = parseInt(year);
      const monthNum = parseInt(month) - 1;
      const startOfMonth = new Date(yearNum, monthNum, 1);
      const endOfMonth = new Date(yearNum, monthNum + 1, 1);
      where.datum = { gte: startOfMonth, lt: endOfMonth };
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        orderBy: { datum: 'desc' },
        skip,
        take: limit,
      }),
      prisma.expense.count({ where }),
    ]);

    return NextResponse.json({
      data: expenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 });
  }
}

// POST - Create expense
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.datum || !body.iznos || !body.kategorija || !body.ukupno) {
      return NextResponse.json(
        { error: 'Missing required fields: datum, iznos, kategorija, ukupno' },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        company_id: session.user.companyId,
        datum: new Date(body.datum),
        iznos: parseFloat(body.iznos),
        pdv: parseFloat(body.pdv || 0),
        ukupno: parseFloat(body.ukupno),
        kategorija: body.kategorija,
        opis: body.opis || null,
        dobavljac: body.dobavljac || null,
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    console.error('Error creating expense:', error);
    return NextResponse.json({ error: 'Failed to create expense' }, { status: 500 });
  }
}
