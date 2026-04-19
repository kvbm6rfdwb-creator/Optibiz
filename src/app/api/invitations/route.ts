import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// GET - List pending invitations for the company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const invitations = await prisma.invitation.findMany({
      where: {
        company_id: session.user.companyId,
        accepted: false,
        expires_at: { gt: new Date() },
      },
      orderBy: { created_at: 'desc' },
    });

    return NextResponse.json(invitations);
  } catch (error) {
    console.error('Error fetching invitations:', error);
    return NextResponse.json({ error: 'Failed to fetch invitations' }, { status: 500 });
  }
}

// POST - Send invitation
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is owner
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (user?.role !== 'owner') {
      return NextResponse.json({ error: 'Only owners can invite users' }, { status: 403 });
    }

    const body = await request.json();
    const { email, role = 'employee' } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser?.companyId === session.user.companyId) {
      return NextResponse.json({ error: 'User is already in this company' }, { status: 400 });
    }

    // Check for existing pending invitation
    const existingInvitation = await prisma.invitation.findFirst({
      where: {
        email,
        company_id: session.user.companyId,
        accepted: false,
        expires_at: { gt: new Date() },
      },
    });

    if (existingInvitation) {
      return NextResponse.json({ error: 'Invitation already sent to this email' }, { status: 400 });
    }

    // Get company name
    const company = await prisma.company.findUnique({
      where: { id: session.user.companyId },
    });

    // Create invitation with expiration (7 days)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invitation = await prisma.invitation.create({
      data: {
        company_id: session.user.companyId,
        email,
        role,
        expires_at: expiresAt,
      },
    });

    // Send invitation email
    if (resend) {
      const inviteUrl = `${process.env.NEXTAUTH_URL}/invite/${invitation.token}`;

      try {
        await resend?.emails.send({
          from: 'OptiBiz <noreply@optibiz.app>',
          to: email,
          subject: `Poziv za pristup ${company?.name}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">Poziv za pristup OptiBiz</h2>
              <p>Pozvani ste da se pridružite tvrtki <strong>${company?.name}</strong> na OptiBiz platformi.</p>
              <p>Uloga: ${role === 'owner' ? 'Vlasnik' : 'Zaposlenik'}</p>
              <p>Kliknite na link ispod da prihvatite poziv:</p>
              <a href="${inviteUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
                Prihvati poziv
              </a>
              <p style="color: #666; font-size: 14px;">Link vrijedi 7 dana. Ako ne želite prihvatiti poziv, jednostavno zanemarite ovaj email.</p>
            </div>
          `,
        });
      } catch (emailError) {
        console.error('Failed to send invitation email:', emailError);
        // Don't fail the request if email fails, just log it
      }
    }

    return NextResponse.json(invitation, { status: 201 });
  } catch (error) {
    console.error('Error creating invitation:', error);
    return NextResponse.json({ error: 'Failed to create invitation' }, { status: 500 });
  }
}

// DELETE - Cancel invitation
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Invitation ID is required' }, { status: 400 });
    }

    // Verify invitation belongs to company
    const invitation = await prisma.invitation.findFirst({
      where: {
        id,
        company_id: session.user.companyId,
      },
    });

    if (!invitation) {
      return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
    }

    await prisma.invitation.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting invitation:', error);
    return NextResponse.json({ error: 'Failed to delete invitation' }, { status: 500 });
  }
}
