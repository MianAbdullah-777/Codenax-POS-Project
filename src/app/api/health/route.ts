import { NextResponse } from "next/server";
import { testConnection, initDb } from "@/lib/db";

export async function GET() {
  const dbUrl = process.env.DATABASE_URL;
  if (
    !dbUrl ||
    dbUrl.includes("YOUR_PROJECT_REF") ||
    dbUrl.includes("YOUR_DB_PASSWORD")
  ) {
    return NextResponse.json({
      status: "demo",
      message: "No database configured. Running in demo mode with sample data.",
    });
  }

  try {
    const connected = await testConnection();
    if (!connected) {
      return NextResponse.json(
        { status: "error", message: "Database connection failed." },
        { status: 503 },
      );
    }

    await initDb();

    return NextResponse.json({
      status: "connected",
      message: "Database connected and migrations applied.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message:
          err instanceof Error ? err.message : "Database connection failed.",
      },
      { status: 503 },
    );
  }
}
