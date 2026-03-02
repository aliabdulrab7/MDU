import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();

    // Allow first user creation without auth (bootstrap)
    const userCount = await prisma.user.count();
    if (userCount > 0 && (!currentUser || currentUser.role !== "ADMIN")) {
      return NextResponse.json(
        { error: "Only admins can create users" },
        { status: 403 }
      );
    }

    const { username, password, name, role } = await request.json();

    if (!username || !password || !name) {
      return NextResponse.json(
        { error: "Username, password, and name are required" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const newUser = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        name,
        role: userCount === 0 ? "ADMIN" : role || "STAFF",
      },
    });

    await logAudit({
      action: "USER_CREATED",
      entity: "User",
      entityId: newUser.id,
      details: `User ${newUser.username} created with role ${newUser.role}`,
      userId: currentUser?.userId,
    });

    return NextResponse.json({
      user: {
        id: newUser.id,
        username: newUser.username,
        name: newUser.name,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
