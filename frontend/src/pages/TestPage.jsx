import { useEffect, useState } from "react";
import { getAuthHeaders } from "../services/api";

export default function TestPage() {
  const [health, setHealth] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const headers = getAuthHeaders();
    // Health check
    fetch("/api/health", { headers })
      .then((res) => res.json())
      .then(setHealth)
      .catch(() => setError("Backend not reachable"));

    // Accounts
    fetch("/api/accounts", { headers })
      .then((res) => res.json())
      .then(setAccounts)
      .catch(() => setError("Failed to load accounts"))
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return <p className="text-red-500 p-4">{error}</p>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Backend Connection Test</h1>

      {health && (
        <p className="mb-6 text-green-600">
           Backend status: <strong>{health.message}</strong>
        </p>
      )}

      <h2 className="text-xl font-semibold mb-2">Accounts (sample Data)</h2>

      {loading ? (
        <p>Loading accounts...</p>
      ) : accounts.length === 0 ? (
        <p>No accounts found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200 divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">ID</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Industry</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Country</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {accounts.map((acc) => (
                <tr key={acc.account_id}>
                  <td className="px-4 py-2">{acc.account_id}</td>
                  <td className="px-4 py-2">{acc.account_name}</td>
                  <td className="px-4 py-2">{acc.industry || "-"}</td>
                  <td className="px-4 py-2">{acc.country || "-"}</td>
                  <td className="px-4 py-2">{acc.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
