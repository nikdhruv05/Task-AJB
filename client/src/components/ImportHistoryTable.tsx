'use client';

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

interface ImportHistoryTableProps {
  logs: ImportLog[];
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

export default function ImportHistoryTable({
  logs,
  pagination,
  onPageChange,
}: ImportHistoryTableProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const truncateFileName = (fileName: string, maxLength: number = 50) => {
    if (fileName.length <= maxLength) return fileName;
    return fileName.substring(0, maxLength) + '...';
  };

  const getStatusBadge = (status?: string) => {
    if (!status) return null;
    
    const statusMap: { [key: string]: { class: string; label: string } } = {
      pending: { class: 'badge badge-warning', label: 'Pending' },
      processing: { class: 'badge badge-info', label: 'Processing' },
      completed: { class: 'badge badge-success', label: 'Completed' },
      failed: { class: 'badge badge-error', label: 'Failed' },
    };

    const statusInfo = statusMap[status] || { class: 'badge', label: status };
    return <span className={statusInfo.class}>{statusInfo.label}</span>;
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom: '16px', color: '#1f2937', fontSize: '20px' }}>Import History</h2>
      <div className="table-wrapper">
        <table className="table">
        <thead>
          <tr>
            <th>File Name</th>
            <th>Import Date & Time</th>
            <th>Input Type</th>
            <th>Import ID</th>
            <th>Total</th>
            <th>New</th>
            <th>Updated</th>
            <th>Failed</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {logs.length === 0 ? (
            <tr>
              <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                No import history found
              </td>
            </tr>
          ) : (
            logs.map((log, index) => (
              <tr key={log._id || index}>
                <td title={log.fileName}>{truncateFileName(log.fileName)}</td>
                <td>{formatDate(log.importDateTime)}</td>
                <td>{log.inputType}</td>
                <td>{log.importId || '-'}</td>
                <td>{log.total}</td>
                <td style={{ color: '#059669', fontWeight: '600' }}>{log.new}</td>
                <td style={{ color: '#2563eb', fontWeight: '600' }}>{log.updated}</td>
                <td style={{ color: log.failed > 0 ? '#dc2626' : '#6b7280', fontWeight: '600' }}>
                  {log.failed}
                </td>
                <td>{getStatusBadge(log.status)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
          >
            Previous
          </button>
          <span className="page-info">
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>
          <button
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.pages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

