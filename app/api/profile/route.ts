import {
  getProfileSettings,
  requireUser,
  updateProfileSettings,
} from "@/lib/tasks";
import { handleTaskError } from "@/lib/api/handle-error";
import { updateProfileSettingsSchema } from "@/lib/validations/profile-settings";

export async function GET() {
  try {
    const user = await requireUser();
    const settings = await getProfileSettings(user.id);
    return Response.json({ settings });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = updateProfileSettingsSchema.parse(await request.json());
    const settings = await updateProfileSettings(user.id, body);
    return Response.json({ settings });
  } catch (error) {
    return handleTaskError(error);
  }
}
