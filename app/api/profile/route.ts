import { NextResponse } from "next/server";
import db, { getProfile, updateProfile } from "@/lib/db";

export async function GET() {
  try {
    const profile = getProfile();
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error fetching profile:", error);
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    // Update profile
    updateProfile(data);

    // If current weight is provided and this is first time, also log it
    if (data.current_weight) {
      const existingWeight = db.prepare("SELECT COUNT(*) as count FROM weight_log").get() as { count: number };
      if (existingWeight.count === 0) {
        db.prepare("INSERT INTO weight_log (weight) VALUES (?)").run(data.current_weight);
      }
    }

    const profile = getProfile();
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
