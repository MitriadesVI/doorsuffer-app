// src/services/androidBridge.js
const isBrowser = typeof window !== 'undefined';

const getAndroidBridge = () => {
  if (!isBrowser) return null;
  const bridge = window.AndroidBridge;
  if (bridge && typeof bridge.receiveProductivityState === 'function') {
    return bridge;
  }
  return null;
};

export const sendStateToAndroidBridge = (payload) => {
  try {
    const bridge = getAndroidBridge();
    if (!bridge) return false;
    const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
    bridge.receiveProductivityState(serialized);
    return true;
  } catch (error) {
    console.error('No se pudo enviar el estado al bridge de Android:', error);
    return false;
  }
};

export const syncStateToEndpoint = async (endpoint, payload) => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status} al sincronizar con el endpoint configurado`);
  }

  let parsedResponse = null;
  try {
    parsedResponse = await response.json();
  } catch (error) {
    parsedResponse = null;
  }
  return parsedResponse;
};

export const isAndroidBridgeAvailable = () => getAndroidBridge() !== null;
