import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { fetchUserDetails } from '../features/auth/authSlice';
import {
  clearApiKeyErrors,
  clearApiKeyTestResult,
  clearGeneratedApiKey,
  fetchApiKeys,
  generateApiKey,
  revokeApiKey,
  testApiKey,
} from '../features/apiKeys/apiKeysSlice';

function isAdmin(user) {
  const role = user?.role || user?.authorities?.[0]?.authority || user?.authorities?.[0] || '';
  return String(role).toUpperCase() === 'ADMIN' || String(role).toUpperCase() === 'ROLE_ADMIN';
}

function formatDate(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function ApiKeysPage() {
  const dispatch = useDispatch();
  const { user, username } = useSelector((state) => state.auth);
  const {
    keys = [],
    keysLoading,
    keysError,
    generating,
    generateError,
    generatedKey,
    revokingId,
    revokeError,
    testing,
    testResult,
  } = useSelector((state) => state.apiKeys);
  const userData = user?.object ? user.object : user || {};
  const admin = isAdmin(userData);

  const [keyName, setKeyName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [localError, setLocalError] = useState('');
  const [copied, setCopied] = useState('');

  const loadKeys = useCallback(() => dispatch(fetchApiKeys()), [dispatch]);

  useEffect(() => {
    if (username && !user) dispatch(fetchUserDetails(username));
  }, [dispatch, username, user]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  useEffect(() => () => {
    dispatch(clearGeneratedApiKey());
  }, [dispatch]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    const name = keyName.trim();
    if (!name || !admin) return;

    dispatch(clearApiKeyErrors());
    const result = await dispatch(generateApiKey(name));
    if (generateApiKey.fulfilled.match(result)) {
      setApiKey(result.payload);
      setKeyName('');
      dispatch(fetchApiKeys());
    }
  };

  const handleRevoke = async (key) => {
    if (!admin || !window.confirm(`Revoke "${key.name || 'this API key'}"? Applications using it will lose access.`)) {
      return;
    }

    const id = key.id || key._id;
    if (!id) {
      setLocalError('This API key has no identifier and cannot be revoked.');
      return;
    }

    dispatch(clearApiKeyErrors());
    const result = await dispatch(revokeApiKey(id));
    if (revokeApiKey.fulfilled.match(result)) {
      const prefix = String(key.keyPrefix || '').replace(/\.\.\.$/, '');
      if (prefix && apiKey.startsWith(prefix)) {
        setApiKey('');
        dispatch(clearGeneratedApiKey());
        dispatch(clearApiKeyTestResult());
      }
    }
  };

  const handleTest = async (event) => {
    event.preventDefault();
    const testKey = apiKey.trim();
    if (!testKey) return;

    dispatch(clearApiKeyTestResult());
    dispatch(testApiKey(testKey));
  };

  const curlExample = useMemo(() => {
    const key = apiKey.trim() || 'YOUR_API_KEY';
    return `curl -X GET "${window.location.origin}/api/v1/external/documents?page=0&size=20" \\\n  -H "X-API-Key: ${key}"`;
  }, [apiKey]);

  const copyText = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(''), 1800);
    } catch {
      setLocalError('Could not access the clipboard. Please copy the text manually.');
    }
  };

  const displayedError = localError || keysError || generateError || revokeError;

  return (
    <WorkspaceLayout title="API keys">
      <main className="min-h-[calc(100vh-72px)] bg-[#f7fbff] px-4 py-6 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <header className="mb-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#e77825]">Developer tools</p>
            <h1 className="text-3xl font-bold tracking-tight text-[#12365c]">API keys</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Create and manage organization API keys, then try the documents endpoint without leaving your workspace.
            </p>
          </header>

          {displayedError && (
            <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span className="break-words">{typeof displayedError === 'string' ? displayedError : displayedError.message || 'The request could not be completed.'}</span>
            </div>
          )}

          {generatedKey && (
            <section className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5" aria-live="polite">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-emerald-900">API key created — copy it now</h2>
                  <p className="mt-1 text-sm text-emerald-800">
                    This secret is shown only once. It will not be available again after you leave this page.
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <code className="min-w-0 flex-1 break-all rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-slate-800">
                      {generatedKey}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyText(generatedKey, 'generated')}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
                    >
                      {copied === 'generated' ? <Check className="size-4" /> : <Copy className="size-4" />}
                      {copied === 'generated' ? 'Copied' : 'Copy key'}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)]">
            <section className="overflow-hidden rounded-[26px] border border-[#dbe8f3] bg-white shadow-[0_18px_55px_rgba(18,54,92,0.08)]">
              <div className="flex items-center justify-between gap-3 border-b border-[#e7eef5] px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-[#edf5fc] text-[#2674b9]">
                    <KeyRound className="size-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-[#12365c]">Your keys</h2>
                    <p className="text-xs text-slate-500">Secrets are never shown in this list.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadKeys}
                  disabled={keysLoading}
                  aria-label="Refresh API keys"
                  className="rounded-lg border border-[#dbe8f3] p-2 text-slate-500 transition hover:bg-[#f7fbff] disabled:opacity-50"
                >
                  <RefreshCw className={`size-4 ${keysLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {admin && (
                <form onSubmit={handleGenerate} className="border-b border-[#e7eef5] bg-[#f8fbff] p-5 sm:px-6">
                  <label htmlFor="api-key-name" className="mb-2 block text-sm font-semibold text-slate-700">Key name</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="api-key-name"
                      value={keyName}
                      onChange={(event) => setKeyName(event.target.value)}
                      placeholder="e.g. Production integration"
                      maxLength={80}
                      required
                      className="min-w-0 flex-1 rounded-xl border border-[#dbe8f3] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[#2674b9] focus:ring-4 focus:ring-[#e7f2fb]"
                    />
                    <button
                      type="submit"
                      disabled={generating || !keyName.trim()}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2674b9] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1e609e] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {generating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                      {generating ? 'Creating…' : 'Generate key'}
                    </button>
                  </div>
                </form>
              )}

              {!admin && (
                <div className="flex items-start gap-3 border-b border-[#e7eef5] bg-amber-50 px-5 py-4 text-sm text-amber-900 sm:px-6">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                  <p>Only workspace administrators can generate or revoke API keys. Ask an admin to create one for you.</p>
                </div>
              )}

              {keysLoading ? (
                <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="size-5 animate-spin text-[#2674b9]" /> Loading API keys…
                </div>
              ) : keys.length ? (
                <ul className="divide-y divide-[#edf2f6]">
                  {keys.map((key) => {
                    const id = key.id || key.keyPrefix;
                    const active = key.active !== false;
                    return (
                      <li key={id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                            <KeyRound className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate font-bold text-[#12365c]">{key.name || 'Unnamed key'}</h3>
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                {active ? 'Active' : 'Revoked'}
                              </span>
                            </div>
                            <p className="mt-1 font-mono text-xs text-slate-500">{key.keyPrefix || 'Prefix unavailable'}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              Created {formatDate(key.createdAt)} · Last used {formatDate(key.lastUsedAt)}
                            </p>
                          </div>
                        </div>
                        {admin && active && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(key)}
                            disabled={revokingId === id}
                            className="inline-flex items-center justify-center gap-2 self-end rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 sm:self-auto"
                          >
                            {revokingId === id ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                            Revoke
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-[#edf5fc] text-[#2674b9]">
                    <KeyRound className="size-5" />
                  </div>
                  <h3 className="mt-3 font-bold text-[#12365c]">No API keys yet</h3>
                  <p className="mt-1 text-sm text-slate-500">Generate a key to authenticate external API requests.</p>
                </div>
              )}
            </section>

            <div className="space-y-6">
              <section className="rounded-[26px] border border-[#dbe8f3] bg-white p-5 shadow-[0_18px_55px_rgba(18,54,92,0.08)] sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#edf5fc] text-[#2674b9]">
                    <Code2 className="size-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-[#12365c]">Test the documents API</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Sends a live request to your organization’s documents endpoint using the API key below.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleTest} className="mt-5">
                  <label htmlFor="api-key-test" className="mb-2 block text-sm font-semibold text-slate-700">API key</label>
                  <input
                    id="api-key-test"
                    type="password"
                    value={apiKey}
                    onChange={(event) => {
                      setApiKey(event.target.value);
                      dispatch(clearApiKeyTestResult());
                    }}
                    placeholder="Paste an API key"
                    autoComplete="off"
                    className="w-full rounded-xl border border-[#dbe8f3] bg-[#f8fbff] px-3.5 py-3 font-mono text-sm outline-none transition focus:border-[#2674b9] focus:ring-4 focus:ring-[#e7f2fb]"
                  />
                  <button
                    type="submit"
                    disabled={testing || !apiKey.trim()}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2674b9] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1e609e] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {testing ? <Loader2 className="size-4 animate-spin" /> : <Code2 className="size-4" />}
                    {testing ? 'Sending request…' : 'Send example request'}
                  </button>
                </form>

                {testResult && (
                  <div className="mt-5 overflow-hidden rounded-xl border border-[#dbe8f3]">
                    <div className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs font-bold ${testResult.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                      <span className="inline-flex items-center gap-2">
                        {testResult.ok ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
                        {testResult.ok ? 'Request succeeded' : 'Request failed'}
                      </span>
                      <span>HTTP {testResult.status} · {testResult.duration} ms</span>
                    </div>
                    <pre className="max-h-80 overflow-auto bg-[#10263f] p-4 text-xs leading-5 text-blue-50">
                      {JSON.stringify(testResult.data, null, 2)}
                    </pre>
                  </div>
                )}
              </section>

              <section className="rounded-[26px] border border-[#dbe8f3] bg-white p-5 shadow-[0_18px_55px_rgba(18,54,92,0.08)] sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-[#12365c]">Example request</h2>
                    <p className="mt-1 text-xs text-slate-500">GET /api/v1/external/documents?page=0&amp;size=20</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(curlExample, 'curl')}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#dbe8f3] px-3 py-2 text-xs font-bold text-[#2674b9] transition hover:bg-[#f7fbff]"
                  >
                    {copied === 'curl' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copied === 'curl' ? 'Copied' : 'Copy cURL'}
                  </button>
                </div>
                <pre className="mt-4 overflow-x-auto rounded-xl bg-[#10263f] p-4 text-xs leading-5 text-blue-50">{curlExample}</pre>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  The key is sent in the <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">X-API-Key</code> header. Responses are scoped to your organization.
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>
    </WorkspaceLayout>
  );
}
