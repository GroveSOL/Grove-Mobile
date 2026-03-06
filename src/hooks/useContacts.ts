/**
 * Hook to access phone contacts for pod invite suggestions.
 */
import { useState, useCallback } from 'react';

export interface Contact {
  id: string;
  name: string;
  solanaAddress: string | null;
}

/**
 * Provides contact lookup for pod invitations.
 * In production, this integrates with a GROVE social graph or Solana name service.
 */
export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Search for contacts by name or wallet address.
   * @param query - Search query string
   */
  const search = useCallback(async (query: string) => {
    if (query.trim().length < 2) {
      setContacts([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Placeholder: In production, query Supabase user_profiles by display_name or wallet
      const results: Contact[] = [];
      setContacts(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { contacts, isLoading, error, search };
}
