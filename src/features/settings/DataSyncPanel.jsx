import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useTheme, THEMES } from '../../contexts/ThemeContext';
import { isAndroidBridgeAvailable } from '../../services/androidBridge';

const formatTimestamp = (isoString) => {
  if (!isoString) return 'Sin registros';
  try {
    return new Date(isoString).toLocaleString();
  } catch (error) {
    return isoString;
  }
};

const DataSyncPanel = ({
  snapshot,
  onImportData,
  onManualSync,
  androidSyncConfig,
  onConfigChange,
  lastSyncStatus,
  notify,
}) => {
  const { theme } = useTheme();
  const fileInputRef = useRef(null);
  const [bridgeAvailable, setBridgeAvailable] = useState(() => isAndroidBridgeAvailable());
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setBridgeAvailable(isAndroidBridgeAvailable()), 4000);
    return () => clearInterval(interval);
  }, []);

  const snapshotSummary = useMemo(() => ({
    goals: snapshot?.dailyGoals?.length || 0,
    commitments: snapshot?.penalties?.filter((p) => p.isCommitment)?.length || 0,
    penalties: snapshot?.penalties?.filter((p) => !p.isCommitment)?.length || 0,
    points: snapshot?.points || 0,
    socialMediaTime: snapshot?.socialMediaTime || 0,
  }), [snapshot]);

  const handleExport = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...snapshot,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `doorsuffer-backup-${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    if (notify) notify('Datos exportados correctamente.', 'success');
  };

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    try {
      const content = await file.text();
      const parsed = JSON.parse(content);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('El archivo no contiene un objeto JSON válido.');
      }
      onImportData(parsed);
      if (notify) notify('Datos importados correctamente.', 'success');
    } catch (error) {
      console.error('Error al importar datos:', error);
      if (notify) notify(error.message || 'No se pudo importar el archivo seleccionado.', 'error');
    }
  };

  const handleManualSync = async () => {
    try {
      setIsSyncing(true);
      await onManualSync();
      if (notify) notify('Sincronización con Android completada.', 'success');
    } catch (error) {
      console.error('Fallo al sincronizar con Android:', error);
      if (notify) notify(error.message || 'Error al sincronizar con Android.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleToggleEnabled = (event) => {
    onConfigChange({ enabled: event.target.checked });
  };

  const handleToggleAutoSync = (event) => {
    onConfigChange({ autoSync: event.target.checked });
  };

  const handleEndpointChange = (event) => {
    onConfigChange({ endpoint: event.target.value });
  };

  return (
    <section
      className="card p-6 space-y-4"
      style={{
        backgroundColor: theme === THEMES.GOTHIC ? '#1a1a1a' : 'white',
        boxShadow: 'var(--box-shadow)',
        borderRadius: 'var(--border-radius)',
        border: '1px solid var(--color-secondary)',
      }}
    >
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Respaldo y Sincronización</h2>
          <p className="text-sm opacity-80">
            Guarda una copia de seguridad de tus datos o conéctalos con el cliente Android en desarrollo.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${bridgeAvailable ? 'bg-green-600 text-white' : 'bg-gray-300 text-gray-800'}`}>
            <span className="text-lg">{bridgeAvailable ? '🟢' : '⚪️'}</span>
            Bridge Android
          </span>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="p-4 border rounded-lg" style={{ borderColor: 'var(--color-secondary)' }}>
          <h3 className="font-semibold mb-2">Resumen actual</h3>
          <ul className="space-y-1 text-sm">
            <li><strong>Metas activas:</strong> {snapshotSummary.goals}</li>
            <li><strong>Compromisos:</strong> {snapshotSummary.commitments}</li>
            <li><strong>Penalizaciones inmediatas:</strong> {snapshotSummary.penalties}</li>
            <li><strong>Puntos disponibles:</strong> {snapshotSummary.points}</li>
            <li><strong>Minutos sociales:</strong> {snapshotSummary.socialMediaTime}</li>
          </ul>
        </div>
        <div className="p-4 border rounded-lg space-y-3" style={{ borderColor: 'var(--color-secondary)' }}>
          <h3 className="font-semibold">Copia de seguridad manual</h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExport}
              className="px-4 py-2 rounded-md text-white"
              style={{ backgroundColor: 'var(--color-accent)' }}
            >
              Exportar JSON
            </button>
            <button
              onClick={handleImportClick}
              className="px-4 py-2 rounded-md border"
              style={{ borderColor: 'var(--color-secondary)' }}
            >
              Importar JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          <p className="text-xs opacity-70">
            Al importar se reemplazarán metas, compromisos, puntos y tiempo social por la información del archivo.
          </p>
        </div>
      </div>

      <div className="p-4 border rounded-lg space-y-3" style={{ borderColor: 'var(--color-secondary)' }}>
        <h3 className="font-semibold">Sincronización con Android</h3>
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={androidSyncConfig.enabled}
              onChange={handleToggleEnabled}
            />
            Habilitar sincronización HTTP
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={androidSyncConfig.autoSync}
              onChange={handleToggleAutoSync}
              disabled={!androidSyncConfig.enabled}
            />
            Sincronizar automáticamente al cambiar los datos
          </label>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium uppercase tracking-wide">Endpoint local</label>
          <input
            type="url"
            value={androidSyncConfig.endpoint || ''}
            onChange={handleEndpointChange}
            disabled={!androidSyncConfig.enabled}
            className="px-3 py-2 rounded border text-sm"
            style={{
              borderColor: 'var(--color-secondary)',
              backgroundColor: theme === THEMES.GOTHIC ? '#111' : 'var(--color-card-bg)',
              color: 'var(--color-text)',
            }}
            placeholder="http://127.0.0.1:18080/doorsuffer/sync"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className="px-4 py-2 rounded-md text-white flex items-center gap-2"
            style={{ backgroundColor: isSyncing ? 'var(--color-secondary)' : 'var(--color-primary)' }}
          >
            <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar ahora'}</span>
          </button>
          <p className="text-xs opacity-70">
            Usa esta opción después de completar metas para actualizar el bloqueo en Android.
          </p>
        </div>
        <div className="text-xs opacity-70">
          <p><strong>Última sincronización:</strong> {formatTimestamp(lastSyncStatus?.timestamp)}</p>
          {lastSyncStatus?.error && (
            <p className="text-red-500">Error: {lastSyncStatus.error}</p>
          )}
          {lastSyncStatus && !lastSyncStatus.error && (
            <p className="text-green-500">
              {lastSyncStatus.endpoint === 'success'
                ? 'Endpoint actualizado correctamente.'
                : lastSyncStatus.endpoint === 'disabled'
                  ? 'Sincronización HTTP deshabilitada.'
                  : lastSyncStatus.endpoint === 'missing-endpoint'
                    ? 'Configura un endpoint para sincronizar vía HTTP.'
                    : bridgeAvailable
                      ? 'Datos enviados al bridge de Android.'
                      : 'Bridge no disponible actualmente.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default DataSyncPanel;
