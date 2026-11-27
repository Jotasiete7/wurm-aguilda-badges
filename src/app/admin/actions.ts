'use server';

import db from '@/lib/db';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { isValidImageUrl, truncate, generateSecureCode } from '@/lib/utils';

const VALID_CATEGORIES = ['Evento', 'Ofício', 'Contribuição', 'Combate', 'Território', 'Segredo'];
const VALID_RARITIES = ['Comum', 'Rara', 'Epica', 'Lendaria'];

async function checkAdmin() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const { data: admin } = await db.from('admins').select('id').eq('discord_id', session.user.id).maybeSingle();
  if (!admin) throw new Error("Forbidden");
  return session.user.id;
}

/** Uploads client-converted WebP data URL to Supabase Storage ('badges' public bucket), falling back gracefully */
async function uploadBadgeWebpIfProvided(badgeId: string, webpDataUrl: string): Promise<string | null> {
  if (!webpDataUrl || !webpDataUrl.startsWith('data:image/webp;base64,')) return null;
  const base64 = webpDataUrl.split(',')[1];
  if (!base64) return null;

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  // Ensure public bucket exists (no-op if already created)
  await db.storage.createBucket('badges', { public: true }).catch(() => {});

  const filePath = `${badgeId}.webp`;
  const { error: uploadErr } = await db.storage
    .from('badges')
    .upload(filePath, bytes, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: true,
    });

  if (uploadErr) {
    console.error('[Admin Storage Upload Error]:', uploadErr);
    throw new Error('Não foi possível salvar a imagem no Supabase Storage. Verifique a SUPABASE_SERVICE_ROLE_KEY ou use uma URL externa.');
  }

  const { data } = db.storage.from('badges').getPublicUrl(filePath);
  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function createBadge(formData: FormData) {
  await checkAdmin();

  const name = truncate((formData.get('name') as string || '').trim(), 80);
  const description = truncate((formData.get('description') as string || '').trim(), 500);
  let image_url = (formData.get('image_url') as string || '').trim();
  const webpData = (formData.get('image_webp_data') as string || '').trim();
  const category = formData.get('category') as string;
  const rarity = formData.get('rarity') as string;
  const max_supply = formData.get('max_supply') ? parseInt(formData.get('max_supply') as string, 10) : null;

  if (!name) return { success: false, message: 'Nome é obrigatório.' };
  if (!VALID_CATEGORIES.includes(category)) return { success: false, message: 'Categoria inválida.' };
  if (!VALID_RARITIES.includes(rarity)) return { success: false, message: 'Raridade inválida.' };

  const id = crypto.randomUUID();

  try {
    const uploadedUrl = await uploadBadgeWebpIfProvided(id, webpData);
    if (uploadedUrl) {
      image_url = uploadedUrl;
    }
  } catch (err: any) {
    return { success: false, message: err.message };
  }

  if (!isValidImageUrl(image_url)) return { success: false, message: 'URL da imagem inválida. Envie um arquivo ou use um link HTTPS direto.' };

  const { error } = await db.from('badges').insert({ id, name, description, image_url, category, rarity, max_supply });
  if (error) return { success: false, message: 'Erro ao criar insígnia no banco.' };

  revalidatePath('/admin');
  revalidatePath('/wallet');
  revalidatePath('/ranking');
  return { success: true, message: 'Insígnia forjada em WebP com sucesso!' };
}

export async function updateBadge(formData: FormData) {
  await checkAdmin();

  const id = formData.get('id') as string;
  const name = truncate((formData.get('name') as string || '').trim(), 80);
  const description = truncate((formData.get('description') as string || '').trim(), 500);
  let image_url = (formData.get('image_url') as string || '').trim();
  const webpData = (formData.get('image_webp_data') as string || '').trim();
  const category = formData.get('category') as string;
  const rarity = formData.get('rarity') as string;
  const max_supply = formData.get('max_supply') ? parseInt(formData.get('max_supply') as string, 10) : null;

  if (!id) return { success: false, message: 'ID inválido.' };
  if (!name) return { success: false, message: 'Nome é obrigatório.' };
  if (!VALID_CATEGORIES.includes(category)) return { success: false, message: 'Categoria inválida.' };
  if (!VALID_RARITIES.includes(rarity)) return { success: false, message: 'Raridade inválida.' };

  try {
    const uploadedUrl = await uploadBadgeWebpIfProvided(id, webpData);
    if (uploadedUrl) {
      image_url = uploadedUrl;
    }
  } catch (err: any) {
    return { success: false, message: err.message };
  }

  if (!isValidImageUrl(image_url)) return { success: false, message: 'URL da imagem inválida. Use um link HTTPS direto.' };

  await db.from('badges').update({ name, description, image_url, category, rarity, max_supply }).eq('id', id);

  revalidatePath('/admin');
  revalidatePath('/wallet');
  revalidatePath('/ranking');
  return { success: true, message: 'Insígnia atualizada com sucesso!' };
}

export async function deleteBadge(formData: FormData) {
  await checkAdmin();

  const id = (formData.get('id') as string || '').trim();
  if (!id) return { success: false, message: 'ID inválido.' };

  const { count } = await db.from('user_badges').select('id', { count: 'exact', head: true }).eq('badge_id', id);
  if ((count || 0) > 0) {
    return {
      success: false,
      message: `Esta insígnia já pertence a ${count} membro(s). Remova dos membros primeiro antes de excluí-la.`,
    };
  }

  // Delete any unused codes referencing this badge before removing the badge
  const { data: badgeCodes } = await db.from('codes').select('id').eq('badge_id', id);
  if (badgeCodes && badgeCodes.length > 0) {
    const codeIds = badgeCodes.map((c: any) => c.id);
    await db.from('code_redemptions').delete().in('code_id', codeIds);
    await db.from('codes').delete().eq('badge_id', id);
  }

  const { error } = await db.from('badges').delete().eq('id', id);
  if (error) return { success: false, message: 'Erro ao excluir insígnia.' };

  revalidatePath('/admin');
  revalidatePath('/wallet');
  revalidatePath('/ranking');
  return { success: true, message: 'Insígnia excluída com sucesso!' };
}

export async function createCode(formData: FormData) {
  await checkAdmin();

  const badge_id = (formData.get('badge_id') as string || '').trim();
  const rawCode = (formData.get('code') as string || '').trim();
  const max_uses = formData.get('max_uses') as string;
  const expires_at = formData.get('expires_at') as string;
  const note = (formData.get('note') as string || '').trim();

  if (!badge_id) return { success: false, message: 'Selecione uma insígnia.' };
  if (!rawCode) return { success: false, message: 'Código não pode estar vazio.' };
  if (rawCode.length < 3 || rawCode.length > 40) return { success: false, message: 'Código deve ter entre 3 e 40 caracteres.' };

  // Ensure badge exists
  const { data: badge } = await db.from('badges').select('id').eq('id', badge_id).single();
  if (!badge) return { success: false, message: 'Insígnia não encontrada.' };

  const code = rawCode.toUpperCase().replace(/[^A-Z0-9\-_]/g, '');
  const uses = max_uses ? parseInt(max_uses, 10) : null;
  const expiry = expires_at ? expires_at : null;
  const id = crypto.randomUUID();

  try {
    const { error } = await db.from('codes').insert({ id, code, badge_id, max_uses: uses, expires_at: expiry, note: note || null });
    if (error) {
      if (error.code === '23505') return { success: false, message: 'Esse código já existe. Escolha outro.' };
      throw error;
    }
  } catch (e: any) {
    throw e;
  }

  revalidatePath('/admin');
  return { success: true, message: `Código "${code}" gerado!` };
}

export async function assignBadgeManually(formData: FormData) {
  await checkAdmin();

  const badge_id = (formData.get('badge_id') as string || '').trim();
  const discord_id = (formData.get('discord_id') as string || '').trim();

  if (!badge_id || !discord_id) return { success: false, message: 'Preencha todos os campos.' };

  // Check user & badge in parallel
  const [{ data: user }, { data: badge }, { data: hasBadge }] = await Promise.all([
    db.from('users').select('id').eq('discord_id', discord_id).maybeSingle(),
    db.from('badges').select('id, max_supply').eq('id', badge_id).maybeSingle(),
    db.from('user_badges').select('id').eq('user_id', discord_id).eq('badge_id', badge_id).maybeSingle(),
  ]);

  if (!user) return { success: false, message: 'Usuário não encontrado. O membro precisa ter feito login pelo menos uma vez.' };
  if (!badge) return { success: false, message: 'Insígnia não encontrada.' };
  if (hasBadge) return { success: false, message: 'Este membro já possui essa insígnia.' };

  if (badge.max_supply) {
    const { count } = await db.from('user_badges').select('id', { count: 'exact', head: true }).eq('badge_id', badge_id);
    if ((count || 0) >= badge.max_supply) {
      return { success: false, message: `Tiragem máxima atingida (${badge.max_supply}/${badge.max_supply}).` };
    }
  }

  const id = crypto.randomUUID();
  await db.from('user_badges').insert({ id, user_id: discord_id, badge_id, source: 'manual' });

  revalidatePath('/admin');
  revalidatePath('/wallet');
  revalidatePath('/ranking');
  return { success: true, message: 'Insígnia concedida com sucesso!' };
}

export async function revokeBadgeManually(formData: FormData) {
  await checkAdmin();

  const badge_id = (formData.get('badge_id') as string || '').trim();
  const discord_id = (formData.get('discord_id') as string || '').trim();

  if (!badge_id || !discord_id) return { success: false, message: 'Preencha todos os campos.' };

  // Check user exists
  const { data: user } = await db.from('users').select('id').eq('discord_id', discord_id).single();
  if (!user) return { success: false, message: 'Usuário não encontrado.' };

  // Check if they have the badge
  const { data: hasBadge } = await db.from('user_badges').select('id').eq('user_id', discord_id).eq('badge_id', badge_id).single();
  if (!hasBadge) return { success: false, message: 'Este membro não possui essa insígnia.' };

  await db.from('user_badges').delete().eq('user_id', discord_id).eq('badge_id', badge_id);

  revalidatePath('/admin');
  return { success: true, message: 'Insígnia removida com sucesso!' };
}

export async function manageBadgeManually(formData: FormData) {
  const operation = formData.get('operation') as string;
  if (operation === 'grant') return assignBadgeManually(formData);
  if (operation === 'revoke') return revokeBadgeManually(formData);
  return { success: false, message: 'Operação inválida.' };
}

export async function updateDisplayName(formData: FormData) {
  await checkAdmin();

  const discord_id = (formData.get('discord_id') as string || '').trim();
  const display_name = truncate((formData.get('display_name') as string || '').trim(), 40);

  if (!discord_id) return { success: false, message: 'ID do membro inválido.' };

  const { error } = await db.from('users').update({ display_name: display_name || null }).eq('discord_id', discord_id);
  if (error) return { success: false, message: 'Erro ao salvar. Tente novamente.' };

  revalidatePath('/admin');
  revalidatePath('/wallet');
  return { success: true, message: display_name ? `Nick atualizado para "${display_name}"!` : 'Nick personalizado removido.' };
}

export async function toggleAdmin(formData: FormData) {
  await checkAdmin();

  const discord_id = (formData.get('discord_id') as string || '').trim();
  const action = formData.get('action') as string;

  if (!discord_id) return { success: false, message: 'ID inválido.' };

  if (action === 'add') {
    const { data: exists } = await db.from('admins').select('id').eq('discord_id', discord_id).single();
    if (exists) return { success: false, message: 'Este membro já é admin.' };
    await db.from('admins').insert({ discord_id });
    revalidatePath('/admin');
    return { success: true, message: 'Admin concedido com sucesso!' };
  } else {
    await db.from('admins').delete().eq('discord_id', discord_id);
    revalidatePath('/admin');
    return { success: true, message: 'Admin removido.' };
  }
}
