import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authErr } = await createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    ).auth.getUser(token);

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const url = new URL(req.url);

    // POST = create invite
    if (req.method === "POST") {
      const parsed = z.object({ child_id: z.string().uuid(), invite_email: z.string().trim().email().max(255).optional().or(z.literal("")), invite_phone: z.string().regex(/^\+?[0-9 ()-]{6,25}$/).optional().or(z.literal("")) }).safeParse(await req.json());
      if (!parsed.success) return new Response(JSON.stringify({ error: "Invitation invalide" }), { status: 400, headers: corsHeaders });
      const { child_id, invite_email, invite_phone } = parsed.data;

      if (!child_id || (!invite_email && !invite_phone)) {
        return new Response(JSON.stringify({ error: "child_id and email/phone required" }), { status: 400, headers: corsHeaders });
      }

      // verify parent
      const { data: isParent } = await supabase.rpc("is_child_parent", { _child_id: child_id, _user_id: user.id });
      if (!isParent) {
        return new Response(JSON.stringify({ error: "Not authorized" }), { status: 403, headers: corsHeaders });
      }

      const inviteToken = crypto.randomUUID();
      const { data, error } = await supabase.from("co_parent_invites").insert({
        child_id,
        invited_by: user.id,
        invite_email: invite_email || null,
        invite_phone: invite_phone || null,
        token: inviteToken,
        status: "pending",
      }).select().single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
      }

      // For now we return the token/link - in production you'd send via email service
      return new Response(JSON.stringify({
        success: true,
        invite: data,
        invite_link: `https://parent-bliss-aide.lovable.app/coparenting/accept?token=${inviteToken}`,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // GET = accept invite
    if (req.method === "GET") {
      const action = url.searchParams.get("action");
      const inviteToken = url.searchParams.get("token");

      if (action === "accept" && inviteToken) {
        if (!z.string().uuid().safeParse(inviteToken).success) {
          return new Response(JSON.stringify({ error: "Invitation invalide" }), { status: 400, headers: corsHeaders });
        }
        const { error: acceptError } = await supabase.rpc("accept_coparent_invite", {
          _token: inviteToken,
          _user_id: user.id,
          _email: user.email_confirmed_at ? user.email ?? "" : "",
          _phone: user.phone_confirmed_at ? user.phone ?? "" : "",
        });
        if (acceptError) {
          return new Response(JSON.stringify({ error: acceptError.message }), {
            status: acceptError.code === "42501" ? 403 : 400, headers: corsHeaders,
          });
        }

        return new Response(JSON.stringify({ success: true, message: "Vous avez été ajouté comme co-parent !" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400, headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erreur inattendue" }), { status: 500, headers: corsHeaders });
  }
});
