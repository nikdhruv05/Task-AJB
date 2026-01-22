const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export const triggerImport = async () => {
  const response = await fetch(`${API_URL}/api/import/trigger`, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Failed to trigger import' }));
    throw new Error(error.message || 'Failed to trigger import');
  }

  return response.json();
};

export const getImportHistory = async (page: number = 1, limit: number = 10) => {
  const response = await fetch(`${API_URL}/api/import-history?page=${page}&limit=${limit}`, {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch import history');
  }

  return response.json();
};

export const getImportStats = async () => {
  const response = await fetch(`${API_URL}/api/import-history/stats`, {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch import stats');
  }

  return response.json();
};

