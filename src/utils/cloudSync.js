/**
 * Non-blocking Local-First Cloud Sync helper.
 * Guarantees zero latency during typing/streaming while safely backing up data to bridge.db asynchronously.
 */

const getApiBase = () => {
  return import.meta.env.VITE_COPILOT_BRIDGE_URL || 'http://127.0.0.1:4000/v1';
};

export async function fetchCloudChats(token, namespace) {
  if (!token) return [];
  try {
    const url = `${getApiBase()}/cloud/chats?namespace=${encodeURIComponent(namespace)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn(`[CloudSync] Failed to fetch chats for ${namespace}:`, e);
  }
  return [];
}

export async function saveCloudChat(token, namespace, id, title, messages) {
  if (!token || !id) return;
  try {
    const url = `${getApiBase()}/cloud/chats`;
    fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: String(id),
        namespace: String(namespace),
        title: title || 'New Chat',
        messages: typeof messages === 'string' ? messages : JSON.stringify(messages)
      })
    }).catch(() => {});
  } catch (e) {}
}

export async function deleteCloudChat(token, id) {
  if (!token || !id) return;
  try {
    const url = `${getApiBase()}/cloud/chats/${encodeURIComponent(id)}`;
    fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
  } catch (e) {}
}

export async function fetchCloudProjects(token) {
  if (!token) return [];
  try {
    const url = `${getApiBase()}/cloud/projects`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('[CloudSync] Failed to fetch projects:', e);
  }
  return [];
}

export async function saveCloudProject(token, id, name, files) {
  if (!token || !id) return;
  try {
    const url = `${getApiBase()}/cloud/projects`;
    fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: String(id),
        name: name || 'Untitled Project',
        files: typeof files === 'string' ? files : JSON.stringify(files)
      })
    }).catch(() => {});
  } catch (e) {}
}

export async function deleteCloudProject(token, id) {
  if (!token || !id) return;
  try {
    const url = `${getApiBase()}/cloud/projects/${encodeURIComponent(id)}`;
    fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
  } catch (e) {}
}

export async function fetchCloudArtifacts(token) {
  if (!token) return [];
  try {
    const url = `${getApiBase()}/cloud/artifacts`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('[CloudSync] Failed to fetch artifacts:', e);
  }
  return [];
}

export async function saveCloudArtifact(token, id, title, type, content) {
  if (!token || !id) return;
  try {
    const url = `${getApiBase()}/cloud/artifacts`;
    fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: String(id),
        title: title || 'Untitled Artifact',
        type: type || 'code',
        content: typeof content === 'string' ? content : JSON.stringify(content)
      })
    }).catch(() => {});
  } catch (e) {}
}

export async function deleteCloudArtifact(token, id) {
  if (!token || !id) return;
  try {
    const url = `${getApiBase()}/cloud/artifacts/${encodeURIComponent(id)}`;
    fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
  } catch (e) {}
}
