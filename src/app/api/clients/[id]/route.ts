// src/app/api/clients/[id]/route.ts
// API route for single client operations (GET, PUT, DELETE)

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/clients/[id] - Get a single client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const client = await prisma.client.findFirst({
      where: { 
        id,
        company_id: companyId 
      },
    });

    if (!client) {
      return NextResponse.json(
        { error: "Client not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(client, { status: 200 });
  } catch (error) {
    console.error("Error fetching client:", error);
    return NextResponse.json(
      { error: "Failed to fetch client" },
      { status: 500 }
    );
  }
}

// PUT /api/clients/[id] - Update a client
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Verify client belongs to user's company
    const existingClient = await prisma.client.findFirst({
      where: { 
        id,
        company_id: companyId 
      },
    });

    if (!existingClient) {
      return NextResponse.json(
        { error: "Client not found" },
        { status: 404 }
      );
    }

    const client = await prisma.client.update({
      where: { id },
      data: {
        ime: body.ime ?? existingClient.ime,
        prezime: body.prezime ?? existingClient.prezime,
        email: body.email ?? existingClient.email,
        telefon: body.telefon ?? existingClient.telefon,
        oib: body.oib ?? existingClient.oib,
        adresa: body.adresa ?? existingClient.adresa,
        grad: body.grad ?? existingClient.grad,
        postanski_broj: body.postanski_broj ?? existingClient.postanski_broj,
        drzava: body.drzava ?? existingClient.drzava,
        napomena: body.napomena ?? existingClient.napomena,
      },
    });

    return NextResponse.json(client, { status: 200 });
  } catch (error) {
    console.error("Error updating client:", error);
    return NextResponse.json(
      { error: "Failed to update client" },
      { status: 500 }
    );
  }
}

// DELETE /api/clients/[id] - Delete a client
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    // Verify client belongs to user's company
    const existingClient = await prisma.client.findFirst({
      where: { 
        id,
        company_id: companyId 
      },
    });

    if (!existingClient) {
      return NextResponse.json(
        { error: "Client not found" },
        { status: 404 }
      );
    }

    await prisma.client.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Client deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting client:", error);
    return NextResponse.json(
      { error: "Failed to delete client" },
      { status: 500 }
    );
  }
}
