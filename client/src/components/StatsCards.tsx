'use client';

import { useState, useEffect } from 'react';

interface Stats {
  totalImports: number;
  totalJobs: number;
  totalNew: number;
  totalUpdated: number;
  totalFailed: number;
}

export default function StatsCards() {
  const [stats, setStats] = useState<Stats>({
    totalImports: 0,
    totalJobs: 0,
    totalNew: 0,
    totalUpdated: 0,
    totalFailed: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
        const response = await fetch(`${apiUrl}/api/import-history/stats`, {
          method: 'GET',
          mode: 'cors',
          credentials: 'omit',
          headers: {
            'Accept': 'application/json',
          },
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch stats');
        }
        
        const data = await response.json();
        setStats(data.data || stats);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="loading">Loading statistics...</div>;
  }

  return (
    <div className="stats">
      <div className="stat-card">
        <h3>Total Imports</h3>
        <div className="value">{stats.totalImports}</div>
      </div>
      <div className="stat-card">
        <h3>Total Jobs</h3>
        <div className="value">{stats.totalJobs}</div>
      </div>
      <div className="stat-card">
        <h3>New Jobs</h3>
        <div className="value" style={{ color: '#059669' }}>{stats.totalNew}</div>
      </div>
      <div className="stat-card">
        <h3>Updated Jobs</h3>
        <div className="value" style={{ color: '#2563eb' }}>{stats.totalUpdated}</div>
      </div>
      <div className="stat-card">
        <h3>Failed Jobs</h3>
        <div className="value" style={{ color: '#dc2626' }}>{stats.totalFailed}</div>
      </div>
    </div>
  );
}

