import React from 'react';
import { auth } from '@/auth';
import { redirect, notFound } from 'next/navigation';
import db from '@/lib/db';
import Header from '@/components/Header';
import { updateBadge, deleteBadge } from '../../actions';
import ImagePreviewInput from '../../ImagePreviewInput';
import styles from './edit.module.css';

interface Badge {
  id: string;
  name: string;
  description: string;
  image_url: string;
  category: string;
  rarity: string;
  max_supply: number | null;
}

export default async function EditBadgePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const { data: isAdmin } = await db.from('admins').select('id').eq('discord_id', session.user.id).maybeSingle();
  if (!isAdmin) redirect('/wallet');

  const { data: badge } = await db.from('badges').select('*').eq('id', id).maybeSingle();
  if (!badge) notFound();

  // Count how many users have this badge
  const { count } = await db.from('user_badges').select('id', { count: 'exact', head: true }).eq('badge_id', id);

  async function handleUpdate(formData: FormData) {
    'use server';
    formData.set('id', badge!.id);
    await updateBadge(formData);
    redirect('/admin');
  }

  async function handleDelete(formData: FormData) {
    'use server';
    formData.set('id', badge!.id);
    const res = await deleteBadge(formData);
    if (res.success) {
      redirect('/admin');
    }
  }

  return (
    <div className={styles.wrapper}>
      <Header />
      <main className="container">
        <div className={styles.breadcrumb}>
          <a href="/admin">← Painel da Guilda</a>
        </div>

        <div className={styles.layout}>
          {/* Preview */}
          <div className={styles.preview}>
            <div className={`${styles.previewCard} ${styles[`rarity-${badge.rarity.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}`]}`}>
              <img
                src={badge.image_url}
                alt={badge.name}
                className={styles.previewImg}
              />
            </div>
            <h2 className={styles.previewName}>{badge.name}</h2>
            <div className={styles.previewMeta}>
              <span className={styles.previewRarity}>{badge.rarity}</span>
              <span className={styles.previewCategory}>{badge.category}</span>
            </div>
            <div className={styles.previewStats}>
              <p className={styles.statNumber}>{count}</p>
              <p className={styles.statLabel}>membros possuem esta insígnia</p>
            </div>
          </div>

          {/* Formulário */}
          <div className={styles.formCard}>
            <h1 className={styles.title}>Editar Insígnia</h1>
            <form action={handleUpdate} className={styles.form}>
              <div className={styles.formGroup}>
                <label>Nome</label>
                <input type="text" name="name" defaultValue={badge.name} className="input" required />
              </div>

              <div className={styles.formGroup}>
                <label>Descrição</label>
                <textarea name="description" defaultValue={badge.description || ''} className={`input ${styles.textarea}`} rows={3} />
              </div>

              <ImagePreviewInput defaultValue={badge.image_url} />

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Categoria</label>
                  <select name="category" className="input" defaultValue={badge.category}>
                    <option value="Evento">Evento</option>
                    <option value="Ofício">Ofício</option>
                    <option value="Contribuição">Contribuição</option>
                    <option value="Combate">Combate</option>
                    <option value="Território">Território</option>
                    <option value="Segredo">Segredo</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>Raridade</label>
                  <select name="rarity" className="input" defaultValue={badge.rarity}>
                    <option value="Comum">Comum</option>
                    <option value="Rara">Rara</option>
                    <option value="Epica">Épica</option>
                    <option value="Lendaria">Lendária</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>Tiragem Máxima (vazio = ∞)</label>
                  <input type="number" name="max_supply" defaultValue={badge.max_supply ?? ''} className="input" min="1" />
                </div>
              </div>

              <div className={styles.actions}>
                <a href="/admin" className="btn">Cancelar</a>
                <button type="submit" className="btn btn-primary">Salvar Alterações</button>
              </div>
            </form>

            {(count || 0) === 0 && (
              <form action={handleDelete} style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px dashed var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Esta insígnia possui <strong>0 resgates</strong> e pode ser excluída com segurança (ideal para duplicatas).
                </span>
                <button
                  type="submit"
                  className="btn"
                  style={{ backgroundColor: 'rgba(239,68,68,0.12)', color: '#f87171', borderColor: 'rgba(239,68,68,0.35)' }}
                >
                  🗑 Excluir Insígnia Vazia
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
