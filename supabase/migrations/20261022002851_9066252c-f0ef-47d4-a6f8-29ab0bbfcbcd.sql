DROP FUNCTION public.accept_coparent_invite(uuid);
CREATE FUNCTION public.accept_coparent_invite(_token uuid, _user_id uuid, _email text, _phone text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_invite public.co_parent_invites%ROWTYPE; v_email text := lower(trim(coalesce(_email,''))); v_phone text := regexp_replace(coalesce(_phone,''), '[^0-9]', '', 'g');
BEGIN
 IF _user_id IS NULL THEN RAISE EXCEPTION 'Connexion requise' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_invite FROM public.co_parent_invites WHERE token = _token::text FOR UPDATE;
 IF NOT FOUND OR v_invite.status <> 'pending' OR v_invite.expires_at <= now() THEN RAISE EXCEPTION 'Invitation invalide ou expirée' USING ERRCODE='22023'; END IF;
 IF NOT ((v_email <> '' AND lower(trim(v_invite.invite_email)) = v_email) OR (v_phone <> '' AND regexp_replace(coalesce(v_invite.invite_phone,''), '[^0-9]', '', 'g') = v_phone)) THEN RAISE EXCEPTION 'Connectez-vous avec le compte destinataire de cette invitation' USING ERRCODE='42501'; END IF;
 INSERT INTO public.child_parents(child_id,parent_id,role) VALUES(v_invite.child_id,_user_id,'coparent') ON CONFLICT DO NOTHING;
 UPDATE public.co_parent_invites SET status='accepted' WHERE id=v_invite.id;
 RETURN v_invite.child_id;
END $$;
REVOKE ALL ON FUNCTION public.accept_coparent_invite(uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_coparent_invite(uuid,uuid,text,text) TO service_role;