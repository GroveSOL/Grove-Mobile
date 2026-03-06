/**
 * Proof media storage service for GROVE.
 * Handles upload and retrieval of check-in proof photos/videos via Supabase Storage.
 */
import { supabase } from './supabase';
import type { ProofMedia } from '../types/proof.types';

const PROOF_BUCKET = 'proof-media';

/**
 * Upload a proof media file to Supabase Storage.
 * @param commitmentId - The commitment UUID
 * @param checkInId - The check-in record UUID
 * @param media - The proof media to upload
 * @param onProgress - Optional progress callback (0–100)
 * @returns The public URL of the uploaded file
 */
export async function uploadProofMedia(
  commitmentId: string,
  checkInId: string,
  media: ProofMedia,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const ext = media.type === 'video' ? 'mp4' : 'jpg';
  const path = `${commitmentId}/${checkInId}/${Date.now()}.${ext}`;

  const response = await fetch(media.localUri);
  const blob = await response.blob();

  onProgress?.(10);

  const { error } = await supabase.storage
    .from(PROOF_BUCKET)
    .upload(path, blob, {
      contentType: media.type === 'video' ? 'video/mp4' : 'image/jpeg',
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload proof media: ${error.message}`);
  }

  onProgress?.(100);

  const { data } = supabase.storage.from(PROOF_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Delete a proof media file from Supabase Storage.
 * @param publicUrl - The public URL of the file to delete
 */
export async function deleteProofMedia(publicUrl: string): Promise<void> {
  const url = new URL(publicUrl);
  const path = url.pathname.split(`/${PROOF_BUCKET}/`)[1];
  if (!path) return;

  const { error } = await supabase.storage.from(PROOF_BUCKET).remove([path]);
  if (error) {
    throw new Error(`Failed to delete proof media: ${error.message}`);
  }
}
