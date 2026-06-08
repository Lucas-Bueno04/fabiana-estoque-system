import { supabase } from "@/lib/supabase";

export const auditService = {
  async log(
    action: string,
    tableName: string,
    recordId: string | null,
    oldData: unknown,
    newData: unknown,
    userId?: string
  ): Promise<void> {
    try {
      let uid = userId;
      if (!uid) {
        const { data: { user } } = await supabase.auth.getUser();
        uid = user?.id;
      }
      if (!uid) return;

      await supabase.from("audit_logs").insert({
        user_id: uid,
        action,
        table_name: tableName,
        record_id: recordId,
        old_data: oldData as never,
        new_data: newData as never,
      });
    } catch {
      // Audit failures should not break the main operation
    }
  },
};
