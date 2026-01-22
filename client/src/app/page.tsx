'use client';

import { useState, useEffect } from 'react';
import ImportHistoryTable from '../components/ImportHistoryTable';
import StatsCards from '../components/StatsCards';
import { triggerImport } from '../lib/api';

interface ImportLog {
  _id?: string;
  fileName: string;
  importDateTime: string;
  inputType: string;
  importId: string;
  total: number;
  new: number;
  updated: number;
  failed: number;
  status?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export default function Home() {
  const [importLogs, setImportLogs] = useState<ImportLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const fetchImportHistory = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
      const response = await fetch(`${apiUrl}/api/import-history?page=${page}&limit=10`, {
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
      
      const data = await response.json();
      setImportLogs(data.data || []);
      setPagination(data.pagination || pagination);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerImport = async () => {
    try {
      setImporting(true);
      setError(null);
      setSuccess(null);
      
      await triggerImport();
      
      setSuccess('Import process started successfully! It may take a few minutes to complete.');
      
      // Refresh data after a delay
      setTimeout(() => {
        fetchImportHistory(pagination.page);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to trigger import');
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    fetchImportHistory();
  }, []);

  return (
    <div className="container">
      <div className="header">
        <h1>Job Importer - Import History</h1>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="button-group" style={{ marginBottom: '24px' }}>
        <button
          className="btn btn-primary"
          onClick={handleTriggerImport}
          disabled={importing}
        >
          {importing ? 'Importing...' : 'Trigger Import'}
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => fetchImportHistory(pagination.page)}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <StatsCards />

      {loading ? (
        <div className="loading">Loading import history...</div>
      ) : (
        <ImportHistoryTable
          logs={importLogs}
          pagination={pagination}
          onPageChange={fetchImportHistory}
        />
      )}
    </div>
  );
}

