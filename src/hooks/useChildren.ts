import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type Child = {
  id: string;
  first_name: string;
  birth_date: string;
  gender: string | null;
  blood_type: string | null;
  allergies: string[];
  doctor_name: string | null;
  birth_weight: number | null;
  birth_height: number | null;
  avatar_url: string | null;
};

export const useChildren = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["children", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data: memberships, error: membershipError } = await supabase
        .from("child_parents")
        .select("child_id")
        .eq("parent_id", user.id);

      if (membershipError) throw membershipError;

      if (!memberships?.length) return [];

      const childIds = memberships.map((m) => m.child_id);
      const { data, error } = await supabase
        .from("children")
        .select("*")
        .in("id", childIds);

      if (error) throw error;
      return (data ?? []) as Child[];
    },
    enabled: !!user,
  });
};

export const useCreateChild = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (child: Omit<Child, "id">) => {
      if (!user) throw new Error("Connectez-vous pour ajouter un enfant.");
      // Create child
      const { data, error } = await supabase
        .from("children")
        .insert(child)
        .select()
        .single();
      if (error) throw error;

      // The link_child_creator trigger creates the membership atomically.

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["children"] });
    },
  });
};

export const useUpdateChild = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Child> & { id: string }) => {
      const { data, error } = await supabase
        .from("children")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["children"] });
    },
  });
};

export const useDeleteChild = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (childId: string) => {
      // Remove medical files from Storage first (while parent access still exists),
      // log each deletion, then delete the child row (DB cascades the rest).
      const { data: docs, error: docsErr } = await supabase
        .from("documents").select("id, file_path, file_name").eq("child_id", childId);
      if (docsErr) throw docsErr;
      if (docs && docs.length) {
        const { error: rmErr } = await supabase.storage
          .from("medical-documents").remove(docs.map((d) => d.file_path));
        if (rmErr) throw new Error("Impossible de supprimer les fichiers médicaux : " + rmErr.message);
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("document_audit_logs").insert(docs.map((d) => ({
            user_id: user.id, document_id: d.id, child_id: childId, action: "delete",
            file_name: d.file_name, metadata: { reason: "child_deleted", file_path: d.file_path },
          })));
        }
      }
      const { data, error } = await supabase.from("children").delete().eq("id", childId).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("La suppression n’a pas été confirmée.");
      return childId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
};

export const useChildAge = (birthDate: string | undefined) => {
  if (!birthDate) return "";
  const birth = new Date(birthDate);
  const now = new Date();
  const diffMs = now.getTime() - birth.getTime();
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const months = Math.floor(totalDays / 30.44);
  const days = Math.floor(totalDays % 30.44);

  if (months < 1) return `${totalDays} jours`;
  if (months < 24) return `${months} mois et ${days} jours`;
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  return `${years} an${years > 1 ? "s" : ""} et ${remMonths} mois`;
};
