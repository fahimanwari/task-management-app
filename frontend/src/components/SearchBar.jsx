import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function SearchBar({ onResults }) {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const searchErrorText = isFa ? 'خطا در جستجو' : 'Search failed';
  const { id: projectId } = useParams();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const debounceTimeout = useRef();
  const lastSearchedQuery = useRef('');
  const hasClearedResults = useRef(false);

  // Debounced search effect
  useEffect(() => {
    if (!query.trim()) {
      // Only clear error/loading, do not call onResults([]) to avoid activating search mode
      setError('');
      setLoading(false);
      return;
    }
    
    // Reset the cleared flag when we have a query
    hasClearedResults.current = false;
    setLoading(true);
    setError('');
    
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(async () => {
      // Only search if query changed
      if (lastSearchedQuery.current === query.trim()) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/projects/${projectId}/chat/messages?search=${encodeURIComponent(query)}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.messages)) {
          onResults(data.messages.reverse());
          lastSearchedQuery.current = query.trim();
        } else {
          setError(data.message || searchErrorText);
        }
      } catch (err) {
        setError(searchErrorText);
      } finally {
        setLoading(false);
      }
    }, 350); // 350ms debounce
    return () => clearTimeout(debounceTimeout.current);
  }, [query, projectId, onResults]);

  // Manual search fallback (on submit)
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/messages?search=${encodeURIComponent(query)}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        onResults(data.messages.reverse());
        lastSearchedQuery.current = query.trim();
      } else {
        setError(data.message || searchErrorText);
      }
    } catch (err) {
      setError(searchErrorText);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
      <input
        type="text"
        placeholder={isFa ? 'جستجو در پیام‌ها...' : 'Search messages...'}
        value={query}
        onChange={e => setQuery(e.target.value)}
        style={{ flex: 1, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
        disabled={loading}
        aria-label={isFa ? 'جستجو در پیام‌ها' : 'Search messages'}
      />
      <button type="submit" disabled={loading || !query.trim()}>{isFa ? 'جستجو' : 'Search'}</button>
      {loading && <span style={{ color: '#1976d2', marginLeft: 8 }}>{isFa ? 'در حال جستجو...' : 'Searching...'}</span>}
      {error && <span style={{ color: 'red', marginLeft: 8 }}>{error}</span>}
    </form>
  );
} 