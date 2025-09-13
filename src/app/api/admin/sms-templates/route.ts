import SmsTemplateModel from "@/features/admin/sms/schema/SmsTemplateSchema";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const templates = await SmsTemplateModel.find();
  return NextResponse.json(templates);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const template = await SmsTemplateModel.create(body);
  return NextResponse.json(template);
}

// export async function PUT(
//   req: NextRequest,
//   { params }: { params: { id: string } }
// ) {
//   const body = await req.json();
//   const updated = await SmsTemplateModel.findByIdAndUpdate(params.id, body, {
//     new: true,
//   });
//   return NextResponse.json(updated);
// }

// export async function DELETE(
//   req: NextRequest,
//   { params }: { params: { id: string } }
// ) {
//   await SmsTemplateModel.findByIdAndDelete(params.id);
//   return NextResponse.json({ success: true });
// }
