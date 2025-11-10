import { db } from '../db/db';
import { v4 as uuidv4 } from 'uuid';

const kdb: any = db as any;

export const createSlide = async (payload: {
  title: string;
  subtitle?: string;
  imageUrl: string;
  ctaText?: string;
  ctaHref?: string;
  isActive?: boolean;
  displayOrder?: number;
}) => {
  const id = uuidv4();
  const [row] = await db
    .insertInto('slides' as any)
    .values({
      id,
      title: payload.title,
      subtitle: payload.subtitle || null,
      image_url: payload.imageUrl,
      cta_text: payload.ctaText || null,
      cta_href: payload.ctaHref || null,
      is_active: payload.isActive !== undefined ? payload.isActive : true,
      display_order: payload.displayOrder || 0,
    })
    .returningAll()
    .execute();

  return row;
};

export const getSlides = async (onlyActive = true) => {
  let q: any = kdb.selectFrom('slides').selectAll().orderBy('display_order', 'asc');
  if (onlyActive) q = q.where('is_active', '=', true);
  const rows = await q.execute();
  return rows;
};

export const getSlideById = async (id: string) => {
  const rows = await kdb.selectFrom('slides').selectAll().where('id', '=', id).limit(1).execute();
  return rows[0] || null;
};

export const updateSlide = async (id: string, patch: any) => {
  const [updated] = await kdb
    .updateTable('slides' as any)
    .set({
      title: patch.title,
      subtitle: patch.subtitle || null,
      image_url: patch.imageUrl || patch.image_url,
      cta_text: patch.ctaText || patch.cta_text || null,
      cta_href: patch.ctaHref || patch.cta_href || null,
      is_active: patch.isActive !== undefined ? patch.isActive : patch.is_active,
      display_order: patch.displayOrder !== undefined ? patch.displayOrder : patch.display_order,
      updated_at: new Date(),
    })
    .where('id', '=', id)
    .returningAll()
    .execute();

  if (!updated) throw new Error('Slide not found');
  return updated;
};

export const deleteSlide = async (id: string) => {
  await kdb.deleteFrom('slides').where('id', '=', id).execute();
  return { message: 'Slide deleted' };
};
