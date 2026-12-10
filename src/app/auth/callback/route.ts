import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/safe-redirect";

/**
 * AUTH-03: сюда ведёт ссылка из письма Supabase (PKCE-flow).
 * Меняем одноразовый `code` на сессию (cookies), затем отправляем на `next`.
 * code_verifier лежит в cookie, его положил браузерный клиент при
 * resetPasswordForEmail — поэтому обмен работает на сервере.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/reset-password?error=link`);
}
