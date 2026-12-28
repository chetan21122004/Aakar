-- Editable storefront pages (home first)
CREATE TABLE IF NOT EXISTS public.site_content (
  id text PRIMARY KEY,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  draft_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER site_content_updated_at
  BEFORE UPDATE ON public.site_content
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

-- Home copy is loaded on the server with the service role (draft never exposed to anon).
CREATE POLICY site_content_admin_all ON public.site_content
  FOR ALL
  USING (public.is_admin());

-- Short-lived tokens so admin iframe can preview draft home content
CREATE TABLE IF NOT EXISTS public.preview_tokens (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL DEFAULT 'home',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS preview_tokens_expires_idx ON public.preview_tokens (expires_at);

ALTER TABLE public.preview_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY preview_tokens_admin_all ON public.preview_tokens
  FOR ALL
  USING (public.is_admin());

INSERT INTO public.site_content (id, content, draft_content)
VALUES ('home', '{}'::jsonb, '{}'::jsonb)
ON CONFLICT (id) DO NOTHING;